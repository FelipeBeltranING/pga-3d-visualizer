import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rotor } from 'chasles';

import { createPoint, pointCoords, applyMotorToPoint } from '../src/core/PgaEngine.js';
import {
    createCylinder, upperBoneMotion, upperBoneMotor,
    skinWithMatrices, skinWithMotors, meshVolume, middleRingRadius, volumeCurve,
} from '../src/core/experiments/skinning.js';
import {
    createRounder, matrixDeformation, rotorDeformation, orthonormalize, normalizeRotor, simulateDrift, rotorMul,
} from '../src/core/experiments/drift.js';

const close = (a, b, eps, label) => assert.ok(Math.abs(a - b) < eps, `${label}: esperado ${b}, obtenido ${a}`);


/** Compara listas de números con tolerancia relativa a su magnitud. */
const closeAll = (actual, expected, label, eps = 2e-5) => {
    assert.equal(actual.length, expected.length, `${label}: longitud`);
    const scale = Math.max(1, ...expected.map(Math.abs));
    expected.forEach((e, i) => assert.ok(Math.abs(actual[i] - e) <= eps * scale, `${label}[${i}]: esperado ${e}, obtenido ${actual[i]}`));
};

// ---------- Experimento 1: torsión ----------

test('el motor del hueso de arriba mueve los puntos igual que la rotación + traslación', () => {
    const motion = upperBoneMotion(70, 35, 3);
    const M = upperBoneMotor(motion);
    const out = new Float32Array(3);
    skinWithMatrices(out, { positions: new Float32Array([0.3, 2.5, -0.2]), weights: new Float32Array([1]) }, motion);
    const p = pointCoords(applyMotorToPoint(M, createPoint(0.3, 2.5, -0.2)));
    close(p.x, out[0], 1e-5, 'x');
    close(p.y, out[1], 1e-5, 'y');
    close(p.z, out[2], 1e-5, 'z');
});

test('el motor del hueso deja fija la articulación (0, h/2, 0)', () => {
    const M = upperBoneMotor(upperBoneMotion(120, -40, 3));
    const p = pointCoords(applyMotorToPoint(M, createPoint(0, 1.5, 0)));
    close(p.x, 0, 1e-5, 'x');
    close(p.y, 1.5, 1e-5, 'y');
    close(p.z, 0, 1e-5, 'z');
});

test('con peso 0 o 1 ambas técnicas coinciden con el movimiento de cada hueso', () => {
    const cyl = createCylinder({ segments: 16, rings: 8 });
    const motion = upperBoneMotion(150, 30, cyl.height);
    const a = skinWithMatrices(new Float32Array(cyl.positions.length), cyl, motion);
    const b = skinWithMotors(new Float32Array(cyl.positions.length), cyl, motion);
    cyl.weights.forEach((w, i) => {
        if (w === 0 || w === 1) for (let k = 0; k < 3; k++) close(a[i * 3 + k], b[i * 3 + k], 1e-5, `vértice ${i}`);
    });
});

test('torsión de 180°: las matrices colapsan el centro y los motores conservan el radio', () => {
    const cyl = createCylinder();
    const motion = upperBoneMotion(180, 0, cyl.height);
    const lbs = skinWithMatrices(new Float32Array(cyl.positions.length), cyl, motion);
    const pga = skinWithMotors(new Float32Array(cyl.positions.length), cyl, motion);
    close(middleRingRadius(lbs, cyl), 0, 1e-6, 'radio con matrices');
    close(middleRingRadius(pga, cyl), cyl.radius, 1e-5, 'radio con motores');
});

test('mezclar motores siempre da un movimiento rígido: conserva distancias dentro de cada anillo', () => {
    const cyl = createCylinder({ segments: 24, rings: 16 });
    const motion = upperBoneMotion(170, 60, cyl.height);
    const pga = skinWithMotors(new Float32Array(cyl.positions.length), cyl, motion);
    const d = (arr, i, j) => Math.hypot(arr[i * 3] - arr[j * 3], arr[i * 3 + 1] - arr[j * 3 + 1], arr[i * 3 + 2] - arr[j * 3 + 2]);
    for (let r = 0; r <= cyl.rings; r++) {
        const i = r * cyl.segments;
        close(d(pga, i, i + 7), d(cyl.positions, i, i + 7), 1e-5, `anillo ${r}`);
    }
});

test('volumen: sin deformar es π r² h; la torsión hace perder volumen solo a las matrices', () => {
    const cyl = createCylinder({ segments: 256, rings: 64 });
    close(meshVolume(cyl.positions, cyl.indices), Math.PI * cyl.radius ** 2 * cyl.height, 0.01, 'volumen inicial');
    const curve = volumeCurve(cyl, { step: 45 });
    const at180 = curve.find((c) => c.twist === 180);
    assert.ok(at180.matrices < 0.8, `matrices: ${at180.matrices}`);
    close(at180.motors, 1, 0.01, 'motores');
});

test('skinning: la curva de volumen y el grosor son los mismos que con la versión anterior', () => {
    // Valores calculados con skinning.js antes de migrar a chasles (fórmulas a mano, float64)
    const before = {
        0: [[0, 1, 1], [15, 0.996398, 0.999902], [30, 0.986016, 0.999788], [45, 0.96956, 0.999656], [60, 0.948152, 0.999508], [75, 0.92325, 0.999341], [90, 0.896553, 0.999156], [105, 0.869879, 0.998951], [120, 0.845046, 0.998726], [135, 0.823746, 0.998477], [150, 0.807432, 0.998204], [165, 0.797214, 0.997902], [180, 0.793789, 0.997567]],
        35: [[0, 0.990633, 0.999932], [15, 0.987357, 0.999837], [30, 0.977913, 0.999725], [45, 0.962945, 0.999597], [60, 0.943473, 0.999452], [75, 0.920823, 0.999289], [90, 0.89654, 0.999108], [105, 0.872278, 0.998907], [120, 0.84969, 0.998687], [135, 0.830317, 0.998444], [150, 0.815477, 0.998177], [165, 0.806183, 0.997882], [180, 0.803068, 0.997555]],
        80: [[0, 0.957198, 0.999636], [15, 0.955084, 0.999554], [30, 0.948992, 0.999456], [45, 0.939335, 0.999343], [60, 0.926772, 0.999213], [75, 0.912159, 0.999068], [90, 0.896493, 0.998906], [105, 0.88084, 0.998727], [120, 0.866267, 0.99853], [135, 0.853768, 0.998314], [150, 0.844194, 0.998077], [165, 0.838198, 0.997818], [180, 0.836188, 0.997535]],
    };
    const cyl = createCylinder();
    for (const bend of [0, 35, 80]) {
        const now = volumeCurve(cyl, { bendDeg: bend, step: 15 }).map((c) => [c.twist, c.matrices, c.motors]);
        now.forEach((row, i) => closeAll(row, before[bend][i], `flexión ${bend}°, torsión ${row[0]}°`, 2e-6));
    }
    const tmp = new Float32Array(cyl.positions.length);
    for (const [twist, bend, lbs, pga] of [[0, 0, 0.45, 0.45], [90, 0, 0.318198, 0.45], [180, 0, 0, 0.45], [120, 45, 0.239914, 0.45]]) {
        const m = upperBoneMotion(twist, bend, cyl.height);
        closeAll([middleRingRadius(skinWithMatrices(tmp, cyl, m), cyl)], [lbs], 'radio con matrices', 2e-6);
        closeAll([middleRingRadius(skinWithMotors(tmp, cyl, m), cyl)], [pga], 'radio con motores', 2e-6);
    }
});

// ---------- Experimento 2: error acumulado ----------

test('drift.js: el producto de rotores es rotor.mul de chasles con q = (s, −e23, −e31, −e12)', () => {
    const toRotor = ([w, x, y, z]) => rotor.fromValues(w, -x, -y, -z);
    for (let k = 0; k < 50; k++) {
        const a = [Math.sin(k), Math.cos(3 * k), Math.sin(5 * k + 1), Math.cos(7 * k + 2)];
        const b = [Math.cos(2 * k + 3), Math.sin(4 * k), Math.cos(6 * k + 1), Math.sin(9 * k + 4)];
        const expected = rotor.mul(rotor.create(), toRotor(a), toRotor(b));
        closeAll([...toRotor(rotorMul(a, b))], [...expected], 'rotor');
    }
});


test('createRounder respeta la precisión pedida', () => {
    assert.equal(createRounder(52)(0.1), 0.1);
    assert.equal(createRounder(23)(0.1), Math.fround(0.1));
    const half = createRounder(10);
    assert.equal(half(1 + 2 ** -12), 1, 'float16 pierde lo que está por debajo de 2^-10');
    assert.equal(half(1 + 2 ** -10), 1 + 2 ** -10, 'y conserva 2^-10');
});

test('un rotor cualquiera nunca tiene cizalla, y orthonormalize/normalizeRotor corrigen', () => {
    assert.equal(rotorDeformation([1.3, -0.2, 0.7, 0.1]).shearDeg, 0);
    const sheared = [1, 0.1, 0, 0, 1, 0, 0, 0, 1.2];
    assert.ok(matrixDeformation(sheared).shearDeg > 1);
    const fixed = matrixDeformation(orthonormalize(sheared));
    close(fixed.scale, 0, 1e-12, 'escala tras ortonormalizar');
    close(fixed.shearDeg, 0, 1e-9, 'cizalla tras ortonormalizar');
    close(rotorDeformation(normalizeRotor([2, 1, 0, 3])).scale, 0, 1e-12, 'escala tras normalizar');
});

test('en float64 casi no hay deriva; en precisión baja la matriz se deforma mucho más que el rotor', () => {
    const exact = simulateDrift({ steps: 2000, bits: 52 }).series.at(-1);
    assert.ok(exact.matrixScale < 1e-10 && exact.rotorScale < 1e-10);

    const low = simulateDrift({ steps: 20_000, bits: 10 }).series.at(-1);
    assert.ok(low.matrixShearDeg > 0.1, `cizalla de la matriz: ${low.matrixShearDeg}`);
    assert.equal(low.rotorShearDeg, 0);
    assert.ok(low.matrixScale > low.rotorScale, `escala matriz ${low.matrixScale} vs rotor ${low.rotorScale}`);
});
