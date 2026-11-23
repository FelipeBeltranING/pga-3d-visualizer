import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PGA, createPoint, pointCoords, applyMotor } from '../src/core/PgaEngine.js';
import {
    createCylinder, upperBoneMotion, motorFromRotationTranslation, motorToRotationTranslation,
    blendMotors, skinWithMatrices, skinWithMotors, meshVolume, middleRingRadius, volumeCurve,
} from '../src/core/experiments/skinning.js';
import {
    createRounder, matrixDeformation, rotorDeformation, orthonormalize, normalizeRotor, simulateDrift,
} from '../src/core/experiments/drift.js';

const close = (a, b, eps, label) => assert.ok(Math.abs(a - b) < eps, `${label}: esperado ${b}, obtenido ${a}`);
const toGanja = (m) => PGA.Coeff(0, m[0], 8, m[1], 9, m[2], 10, m[3], 5, m[4], 6, m[5], 7, m[6], 15, m[7]);

// ---------- Experimento 1: torsión ----------

test('motorFromRotationTranslation mueve los puntos igual que la rotación + traslación', () => {
    const motion = upperBoneMotion(70, 35, 3);
    const M = toGanja(motorFromRotationTranslation(motion.q, motion.t));
    const out = new Float32Array(3);
    skinWithMatrices(out, { positions: new Float32Array([0.3, 2.5, -0.2]), weights: new Float32Array([1]) }, motion);
    const p = pointCoords(applyMotor(M, createPoint(0.3, 2.5, -0.2)));
    close(p.x, out[0], 1e-5, 'x');
    close(p.y, out[1], 1e-5, 'y');
    close(p.z, out[2], 1e-5, 'z');
});

test('motorToRotationTranslation deshace motorFromRotationTranslation (aunque el motor esté escalado)', () => {
    const motion = upperBoneMotion(120, -40, 3);
    const m = motorFromRotationTranslation(motion.q, motion.t).map((v) => v * 3.7);
    const { q, t } = motorToRotationTranslation(m);
    motion.q.forEach((v, i) => close(q[i], v, 1e-12, `q[${i}]`));
    motion.t.forEach((v, i) => close(t[i], v, 1e-12, `t[${i}]`));
});

test('blendMotors toma el camino corto (M y −M son el mismo movimiento)', () => {
    const m = motorFromRotationTranslation([0.6, 0, 0.8, 0], [1, 0, 0]);
    const neg = m.map((v) => -v);
    const a = blendMotors([1, 0, 0, 0, 0, 0, 0, 0], m, 0.5);
    const b = blendMotors([1, 0, 0, 0, 0, 0, 0, 0], neg, 0.5);
    a.forEach((v, i) => close(b[i], v, 1e-12, `componente ${i}`));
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

// ---------- Experimento 2: error acumulado ----------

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
