import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    createPoint,
    pointCoords,
    createRotor,
    createTranslator,
    applyMotor,
    serializeToUniforms,
} from '../src/core/PgaEngine.js';
import { AXES, DIRECTIONS, computeMotor } from '../src/core/MotionLogic.js';

const EPS = 1e-5;

const assertPoint = (P, expected) => {
    const actual = pointCoords(P);
    for (const k of ['x', 'y', 'z']) {
        assert.ok(
            Math.abs(actual[k] - expected[k]) < EPS,
            `${k}: esperado ${expected[k]}, obtenido ${actual[k]}`,
        );
    }
};

test('createPoint / pointCoords ida y vuelta', () => {
    assertPoint(createPoint(1.5, -2, 3), { x: 1.5, y: -2, z: 3 });
});

test('rotaciones de 90° siguen la regla de la mano derecha', () => {
    const q = Math.PI / 2;
    assertPoint(applyMotor(createRotor(q, AXES.X), createPoint(0, 1, 0)), { x: 0, y: 0, z: 1 });
    assertPoint(applyMotor(createRotor(q, AXES.Y), createPoint(0, 0, 1)), { x: 1, y: 0, z: 0 });
    assertPoint(applyMotor(createRotor(q, AXES.Z), createPoint(1, 0, 0)), { x: 0, y: 1, z: 0 });
});

test('traslaciones desplazan en el sentido positivo del eje', () => {
    const p = createPoint(1, 1, 1);
    assertPoint(applyMotor(createTranslator(2, DIRECTIONS.X), p), { x: 3, y: 1, z: 1 });
    assertPoint(applyMotor(createTranslator(2, DIRECTIONS.Y), p), { x: 1, y: 3, z: 1 });
    assertPoint(applyMotor(createTranslator(-2, DIRECTIONS.Z), p), { x: 1, y: 1, z: -1 });
});

test('computeMotor rota y luego traslada', () => {
    const M = computeMotor({ axis: 'Z', angle: Math.PI / 2, distance: 3 });
    // (1,0,0) --rot Z 90°--> (0,1,0) --tras Z +3--> (0,1,3)
    assertPoint(applyMotor(M, createPoint(1, 0, 0)), { x: 0, y: 1, z: 3 });
});

test('computeMotor admite un eje de traslación distinto', () => {
    const M = computeMotor({ axis: 'Z', angle: Math.PI / 2, distance: 3, translationAxis: 'X' });
    assertPoint(applyMotor(M, createPoint(1, 0, 0)), { x: 3, y: 1, z: 0 });
});

test('computeMotor rechaza ejes inválidos', () => {
    assert.throws(() => computeMotor({ axis: 'W', angle: 1, distance: 1 }), /Eje inválido/);
});

test('serializeToUniforms devuelve un Float32Array de 16 componentes', () => {
    const data = serializeToUniforms(computeMotor({ axis: 'X', angle: 1, distance: 1 }));
    assert.ok(data instanceof Float32Array);
    assert.equal(data.length, 16);
});
