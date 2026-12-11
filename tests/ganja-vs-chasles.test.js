// Comprobación de la migración de ganja.js a chasles: cada fórmula nueva (chasles) debe dar el
// mismo resultado que la versión anterior hecha con ganja.js, en motores, rectas y puntos al azar.
//
// ganja.js usa la base 1, e0, e1, e2, e3, e01, e02, e03, e12, e13, e23, e012, e013, e023, e123, e0123
// y chasles usa e23, e31, e12 y e032, e013, e021. La traducción es la del apéndice A de la API de
// chasles (docs/API.md): e31 = −e13, e032 = −e023, e021 = −e012; el resto con el mismo signo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Algebra from 'ganja.js';
import { rotor } from 'chasles';

import {
    createPoint, createRotor, createTranslator, composeMotors, applyMotorToPoint, motor,
} from '../src/core/PgaEngine.js';
import { createLine, computeMotorParts } from '../src/core/MotionLogic.js';
import { writeMotor } from '../src/core/RigidMotionMath.js';
import { createCylinder, upperBoneMotion, skinWithMatrices, skinWithMotors, volumeCurve, middleRingRadius } from '../src/core/experiments/skinning.js';
import { rotorMul } from '../src/core/experiments/drift.js';

const PGA = Algebra(3, 0, 1);

// [índice en ganja, signo] de cada componente de chasles, en el orden de cada tipo
const LAYOUT = {
    motor: [[0, 1], [10, 1], [9, -1], [8, 1], [5, 1], [6, 1], [7, 1], [15, 1]],
    line: [[10, 1], [9, -1], [8, 1], [5, 1], [6, 1], [7, 1]],
    point: [[13, -1], [12, 1], [11, -1], [14, 1]],
};
const fromGanja = (layout, mv) => LAYOUT[layout].map(([i, sign]) => sign * mv[i]);
const toGanja = (layout, values) => PGA.Coeff(...LAYOUT[layout].flatMap(([i, sign], k) => [i, sign * values[k]]));

// ---------- La versión anterior, con ganja.js (copiada de src/core antes de la migración) ----------

const legacy = {
    point: (x, y, z) => PGA.Coeff(14, 1, 13, -x, 12, y, 11, -z),
    rotor: (angle, L) => PGA.exp(PGA.Mul(L, -angle / 2)),
    translator: ({ x, y, z }) => PGA.Add(1, PGA.Mul(PGA.Coeff(5, x, 6, y, 7, z), -1 / 2)),
    line: (p, d) => {
        const throughOrigin = PGA.Normalize(PGA.Coeff(10, d.x, 9, -d.y, 8, d.z));
        return PGA.sw(legacy.translator(p), throughOrigin);
    },
    motorParts: ({ axis, angle, distance, translationAxis, pivot }) => {
        const L = legacy.line(pivot, axis);
        const R = legacy.rotor(angle, L);
        const n = Math.hypot(translationAxis.x, translationAxis.y, translationAxis.z);
        const T = legacy.translator({
            x: (translationAxis.x / n) * distance,
            y: (translationAxis.y / n) * distance,
            z: (translationAxis.z / n) * distance,
        });
        return { L, R, T, M: PGA.Normalize(PGA.Mul(T, R)) };
    },
    // La fórmula del shader anterior (pgaMotorCore.glsl / motorToRigid), con el orden de ganja
    shaderApplyPoint: (M, p) => {
        const [s, a12, a13, a23] = [M[0], M[8], M[9], M[10]];
        const [d01, d02, d03, d0123] = [M[5], M[6], M[7], M[15]];
        const q = { x: -a23, y: a13, z: -a12, w: s };
        const cx = q.y * p.z - q.z * p.y, cy = q.z * p.x - q.x * p.z, cz = q.x * p.y - q.y * p.x;
        return {
            x: p.x + 2 * (q.w * cx + q.y * cz - q.z * cy) - 2 * (d01 * s + d02 * a12 + d03 * a13 + d0123 * a23),
            y: p.y + 2 * (q.w * cy + q.z * cx - q.x * cz) - 2 * (-d01 * a12 + d02 * s + d03 * a23 - d0123 * a13),
            z: p.z + 2 * (q.w * cz + q.x * cy - q.y * cx) - 2 * (-d01 * a13 - d02 * a23 + d03 * s + d0123 * a12),
        };
    },
    shaderApplyDirection: (M, v) => {
        const q = { x: -M[10], y: M[9], z: -M[8], w: M[0] };
        const cx = q.y * v.z - q.z * v.y, cy = q.z * v.x - q.x * v.z, cz = q.x * v.y - q.y * v.x;
        return {
            x: v.x + 2 * (q.w * cx + q.y * cz - q.z * cy),
            y: v.y + 2 * (q.w * cy + q.z * cx - q.x * cz),
            z: v.z + 2 * (q.w * cz + q.x * cy - q.y * cx),
        };
    },
    // writeMotor anterior: (s, e12, e13, e23, e01, e02, e03, e0123)
    writeMotor: (ax, ay, az, angle, tx, ty, tz) => {
        const h = angle * 0.5, sn = Math.sin(h), s = Math.cos(h);
        const r12 = -sn * az, r13 = sn * ay, r23 = -sn * ax;
        const d1 = -0.5 * tx, d2 = -0.5 * ty, d3 = -0.5 * tz;
        return PGA.Coeff(0, s, 8, r12, 9, r13, 10, r23,
            5, s * d1 - d2 * r12 - d3 * r13,
            6, s * d2 + d1 * r12 - d3 * r23,
            7, s * d3 + d1 * r13 + d2 * r23,
            15, d1 * r23 - d2 * r13 + d3 * r12);
    },
};

// ---------- Datos al azar (con semilla: los mismos en cada ejecución) ----------

const random = (() => {
    let seed = 20261211;
    return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
})();
const between = (a, b) => a + (b - a) * random();
const randomVector = (r = 5) => ({ x: between(-r, r), y: between(-r, r), z: between(-r, r) });
const randomDirection = () => {
    const z = between(-1, 1), phi = between(0, 2 * Math.PI), r = Math.sqrt(1 - z * z);
    return { x: r * Math.cos(phi), y: r * Math.sin(phi), z };
};
const randomParams = () => ({
    axis: random() < 0.5 ? randomDirection() : randomVector(2),
    angle: between(-2 * Math.PI, 2 * Math.PI),
    distance: between(-5, 5),
    translationAxis: randomDirection(),
    pivot: randomVector(),
});
const CASES = Array.from({ length: 200 }, randomParams);
// Los casos de la interfaz: ejes X, Y, Z
for (const [name, v] of [['X', { x: 1, y: 0, z: 0 }], ['Y', { x: 0, y: 1, z: 0 }], ['Z', { x: 0, y: 0, z: 1 }]]) {
    CASES.push({ axis: v, angle: 1.1, distance: -2.5, translationAxis: v, pivot: { x: 1, y: -2, z: 0.5 }, name });
}

// Float32 en las dos librerías: tolerancia relativa a la magnitud de los números
const assertClose = (actual, expected, label, eps = 2e-5) => {
    assert.equal(actual.length, expected.length, `${label}: longitud`);
    const scale = Math.max(1, ...expected.map(Math.abs));
    expected.forEach((e, i) => {
        assert.ok(Math.abs(actual[i] - e) <= eps * scale, `${label}[${i}]: esperado ${e}, obtenido ${actual[i]}`);
    });
};

// ---------- Comparaciones ----------

test('createPoint da el mismo punto que ganja', () => {
    for (let k = 0; k < 50; k++) {
        const { x, y, z } = randomVector(10);
        assertClose([...createPoint(x, y, z)], fromGanja('point', legacy.point(x, y, z)), 'punto');
    }
});

test('createLine da la misma recta que ganja (L = T L₀ T̃)', () => {
    for (const c of CASES) {
        const L = createLine(c.pivot, c.axis);
        assertClose([...L], fromGanja('line', legacy.line(c.pivot, c.axis)), 'recta');
    }
});

test('createRotor da el mismo rotor exp(−θ/2·L) que ganja, también con rectas fuera del origen', () => {
    for (const c of CASES) {
        const L = createLine(c.pivot, c.axis);
        const R = createRotor(c.angle, L);
        assertClose([...R], fromGanja('motor', legacy.rotor(c.angle, toGanja('line', L))), 'rotor');
    }
});

test('createTranslator da el mismo traslador que ganja', () => {
    for (let k = 0; k < 50; k++) {
        const v = randomVector();
        assertClose([...createTranslator(v)], fromGanja('motor', legacy.translator(v)), 'traslador');
    }
});

test('computeMotorParts da las mismas L, R, T y M que la versión con ganja', () => {
    for (const c of CASES) {
        const parts = computeMotorParts(c);
        const old = legacy.motorParts(c);
        assertClose([...parts.L], fromGanja('line', old.L), 'L');
        assertClose([...parts.R], fromGanja('motor', old.R), 'R');
        assertClose([...parts.T], fromGanja('motor', old.T), 'T');
        assertClose([...parts.M], fromGanja('motor', old.M), 'M');
    }
});

test('composeMotors (primero b, luego a) da el mismo producto que ganja', () => {
    for (let k = 0; k < CASES.length - 1; k++) {
        const a = computeMotorParts(CASES[k]).M;
        const b = computeMotorParts(CASES[k + 1]).M;
        const expected = fromGanja('motor', PGA.Mul(toGanja('motor', a), toGanja('motor', b)));
        assertClose([...composeMotors(a, b)], expected, 'a·b');
    }
});

test('applyMotorToPoint (sándwich M P M̃) mueve los puntos igual que ganja', () => {
    for (const c of CASES) {
        const M = computeMotorParts(c).M;
        const { x, y, z } = randomVector(10);
        const expected = fromGanja('point', PGA.sw(toGanja('motor', M), legacy.point(x, y, z)));
        assertClose([...applyMotorToPoint(M, createPoint(x, y, z))], expected, 'M P M̃');
    }
});

test('el shader nuevo (chs_applyPoint = motor.sandwichVec3) mueve los puntos igual que el anterior', () => {
    const out = [0, 0, 0];
    for (const c of CASES) {
        const M = computeMotorParts(c).M;
        const p = randomVector(10);
        const old = legacy.shaderApplyPoint(toGanja('motor', M), p);
        motor.sandwichVec3(out, M, [p.x, p.y, p.z]);
        assertClose(out, [old.x, old.y, old.z], 'punto en la GPU');
        // Las normales (pgaApplyDirectionM, ahora chs_applyDirection): solo rotan
        motor.sandwichDirection(out, M, [p.x, p.y, p.z]);
        const d = legacy.shaderApplyDirection(toGanja('motor', M), p);
        assertClose(out, [d.x, d.y, d.z], 'normal en la GPU');
    }
});

test('writeMotor (laboratorio) escribe el mismo motor que la fórmula anterior', () => {
    const out = new Float32Array(8);
    for (const c of CASES) {
        const a = randomDirection();
        const t = randomVector();
        writeMotor(out, 0, a.x, a.y, a.z, c.angle, t.x, t.y, t.z);
        assertClose([...out], fromGanja('motor', legacy.writeMotor(a.x, a.y, a.z, c.angle, t.x, t.y, t.z)), 'motor');
    }
});

test('drift.js: el producto de rotores es rotor.mul de chasles con q = (s, −e23, −e31, −e12)', () => {
    const toRotor = ([w, x, y, z]) => rotor.fromValues(w, -x, -y, -z);
    for (let k = 0; k < 50; k++) {
        const a = [between(-1, 1), between(-1, 1), between(-1, 1), between(-1, 1)];
        const b = [between(-1, 1), between(-1, 1), between(-1, 1), between(-1, 1)];
        const expected = rotor.mul(rotor.create(), toRotor(a), toRotor(b));
        assertClose([...toRotor(rotorMul(a, b))], [...expected], 'rotor');
    }
});

test('skinning: la curva de volumen y el grosor son los mismos que con la versión anterior', () => {
    // Valores calculados con skinning.js antes de la migración (fórmulas a mano, float64)
    const before = {
        0: [[0, 1, 1], [15, 0.996398, 0.999902], [30, 0.986016, 0.999788], [45, 0.96956, 0.999656], [60, 0.948152, 0.999508], [75, 0.92325, 0.999341], [90, 0.896553, 0.999156], [105, 0.869879, 0.998951], [120, 0.845046, 0.998726], [135, 0.823746, 0.998477], [150, 0.807432, 0.998204], [165, 0.797214, 0.997902], [180, 0.793789, 0.997567]],
        35: [[0, 0.990633, 0.999932], [15, 0.987357, 0.999837], [30, 0.977913, 0.999725], [45, 0.962945, 0.999597], [60, 0.943473, 0.999452], [75, 0.920823, 0.999289], [90, 0.89654, 0.999108], [105, 0.872278, 0.998907], [120, 0.84969, 0.998687], [135, 0.830317, 0.998444], [150, 0.815477, 0.998177], [165, 0.806183, 0.997882], [180, 0.803068, 0.997555]],
        80: [[0, 0.957198, 0.999636], [15, 0.955084, 0.999554], [30, 0.948992, 0.999456], [45, 0.939335, 0.999343], [60, 0.926772, 0.999213], [75, 0.912159, 0.999068], [90, 0.896493, 0.998906], [105, 0.88084, 0.998727], [120, 0.866267, 0.99853], [135, 0.853768, 0.998314], [150, 0.844194, 0.998077], [165, 0.838198, 0.997818], [180, 0.836188, 0.997535]],
    };
    const cyl = createCylinder();
    for (const bend of [0, 35, 80]) {
        const now = volumeCurve(cyl, { bendDeg: bend, step: 15 }).map((c) => [c.twist, c.matrices, c.motors]);
        now.forEach((row, i) => assertClose(row, before[bend][i], `flexión ${bend}°, torsión ${row[0]}°`, 2e-6));
    }
    const tmp = new Float32Array(cyl.positions.length);
    for (const [twist, bend, lbs, pga] of [[0, 0, 0.45, 0.45], [90, 0, 0.318198, 0.45], [180, 0, 0, 0.45], [120, 45, 0.239914, 0.45]]) {
        const m = upperBoneMotion(twist, bend, cyl.height);
        assertClose([middleRingRadius(skinWithMatrices(tmp, cyl, m), cyl)], [lbs], 'radio con matrices', 2e-6);
        assertClose([middleRingRadius(skinWithMotors(tmp, cyl, m), cyl)], [pga], 'radio con motores', 2e-6);
    }
});
