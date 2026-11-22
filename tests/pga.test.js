import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    PGA,
    createPoint,
    pointCoords,
    createRotor,
    createTranslator,
    applyMotor,
    serializeToUniforms,
    composeMotors,
    motorToRigid,
    motorToUniforms,
    rotateByQuaternion,
} from '../src/core/PgaEngine.js';
import {
    AXES,
    DIRECTIONS,
    computeMotor,
    computeMotorParts,
    createLine,
    createTranslatorFromVector,
} from '../src/core/MotionLogic.js';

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

test('motorToRigid (la fórmula del shader) coincide con el sándwich de ganja.js', () => {
    // Motores compuestos con ejes y distancias variados, incluidos los dos ejes distintos
    const motors = [];
    for (const axis of ['X', 'Y', 'Z']) {
        for (const translationAxis of ['X', 'Y', 'Z']) {
            motors.push(computeMotor({ axis, angle: 0.7, distance: -1.3, translationAxis }));
        }
    }
    motors.push(computeMotor({ axis: { x: 1, y: -2, z: 0.5 }, angle: 1.1, distance: 0.8, pivot: { x: 2, y: -1, z: 3 } }));
    motors.push(composeMotors(
        computeMotor({ axis: 'X', angle: 2.1, distance: 0.5 }),
        computeMotor({ axis: 'Y', angle: -1.2, distance: 2, translationAxis: 'Z' }),
    ));

    const p = { x: 0.3, y: -1.7, z: 2.2 };
    for (const M of motors) {
        const { rotation, translation } = motorToRigid(M);
        const r = rotateByQuaternion(rotation, p);
        const gpu = { x: r.x + translation.x, y: r.y + translation.y, z: r.z + translation.z };
        assertPoint(applyMotor(M, createPoint(p.x, p.y, p.z)), gpu);
    }
});

test('motorToUniforms empaqueta el motor en dos vec4', () => {
    const { rotor, ideal } = motorToUniforms(computeMotor({ axis: 'Z', angle: Math.PI, distance: 2 }));
    assert.equal(rotor.length, 4);
    assert.equal(ideal.length, 4);
    assert.ok(Math.abs(rotor[0]) < EPS); // cos(90°) = 0
});

test('createTranslatorFromVector desplaza según el vector', () => {
    assertPoint(applyMotor(createTranslatorFromVector({ x: 1, y: -2, z: 0.5 }), createPoint(0, 0, 0)), { x: 1, y: -2, z: 0.5 });
});

test('createLine: la recta trasladada contiene el punto por el que pasa', () => {
    const pivot = { x: 2, y: -1, z: 3 };
    const L = createLine(pivot, { x: 1, y: 1, z: 0 });
    // Un punto pertenece a la recta si su join L ∨ P (el plano que los contiene) es nulo
    const join = PGA.Vee(L, createPoint(pivot.x, pivot.y, pivot.z));
    assert.ok([...join].every((v) => Math.abs(v) < EPS));
    const outside = PGA.Vee(L, createPoint(0, 0, 0));
    assert.ok([...outside].some((v) => Math.abs(v) > EPS));
});

test('rotar alrededor de una recta que no pasa por el origen', () => {
    // Recta paralela a Z por (2, 0, 0): ese punto queda fijo y (3, 0, 0) gira a (2, 1, 0)
    const M = computeMotor({ axis: 'Z', angle: Math.PI / 2, pivot: { x: 2, y: 0, z: 0 } });
    assertPoint(applyMotor(M, createPoint(2, 0, 0)), { x: 2, y: 0, z: 0 });
    assertPoint(applyMotor(M, createPoint(3, 0, 0)), { x: 2, y: 1, z: 0 });
    // El origen describe un círculo alrededor de (2, 0, 0): termina en (2, -2, 0)
    assertPoint(applyMotor(M, createPoint(0, 0, 0)), { x: 2, y: -2, z: 0 });
});

test('rotar alrededor de una dirección arbitraria (diagonal)', () => {
    // 120° alrededor de (1, 1, 1) permuta los ejes: x → y → z → x
    const M = computeMotor({ axis: { x: 1, y: 1, z: 1 }, angle: (2 * Math.PI) / 3 });
    assertPoint(applyMotor(M, createPoint(1, 0, 0)), { x: 0, y: 1, z: 0 });
    assertPoint(applyMotor(M, createPoint(0, 1, 0)), { x: 0, y: 0, z: 1 });
});

test('todos los puntos de la recta de rotación quedan fijos', () => {
    const pivot = { x: -1, y: 2, z: 0.5 };
    const M = computeMotor({ axis: { x: 0, y: 1, z: 1 }, angle: 2.3, pivot });
    for (const k of [-2, 0, 1.5]) {
        const p = { x: pivot.x, y: pivot.y + k, z: pivot.z + k };
        assertPoint(applyMotor(M, createPoint(p.x, p.y, p.z)), p);
    }
});

test('computeMotorParts devuelve L, R, T y M', () => {
    const parts = computeMotorParts({ axis: 'X', angle: 1, distance: 1, pivot: { x: 0, y: 1, z: 0 } });
    for (const key of ['L', 'R', 'T', 'M']) assert.equal(parts[key].length, 16);
});

test('una dirección nula es inválida', () => {
    assert.throws(() => computeMotor({ axis: { x: 0, y: 0, z: 0 }, angle: 1 }), /Eje inválido/);
});
