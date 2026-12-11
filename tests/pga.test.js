import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    motor,
    line,
    BLADES,
    createPoint,
    pointCoords,
    createRotor,
    createTranslator,
    applyMotorToPoint,
    composeMotors,
    formatMultivector,
} from '../src/core/PgaEngine.js';
import { computeMotor, computeMotorParts, createLine } from '../src/core/MotionLogic.js';

const EPS = 1e-5;
const X = line.axisX(line.create());
const Y = line.axisY(line.create());
const Z = line.axisZ(line.create());

const assertPoint = (P, expected) => {
    const actual = pointCoords(P);
    for (const k of ['x', 'y', 'z']) {
        assert.ok(
            Math.abs(actual[k] - expected[k]) < EPS,
            `${k}: esperado ${expected[k]}, obtenido ${actual[k]}`,
        );
    }
};
const move = (M, { x, y, z }) => applyMotorToPoint(M, createPoint(x, y, z));

test('createPoint / pointCoords ida y vuelta', () => {
    assertPoint(createPoint(1.5, -2, 3), { x: 1.5, y: -2, z: 3 });
});

test('rotaciones de 90° siguen la regla de la mano derecha', () => {
    const q = Math.PI / 2;
    assertPoint(move(createRotor(q, X), { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
    assertPoint(move(createRotor(q, Y), { x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 });
    assertPoint(move(createRotor(q, Z), { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });
});

test('traslaciones desplazan en el sentido positivo del eje', () => {
    const p = { x: 1, y: 1, z: 1 };
    assertPoint(move(createTranslator({ x: 2, y: 0, z: 0 }), p), { x: 3, y: 1, z: 1 });
    assertPoint(move(createTranslator({ x: 0, y: 2, z: 0 }), p), { x: 1, y: 3, z: 1 });
    assertPoint(move(createTranslator({ x: 0, y: 0, z: -2 }), p), { x: 1, y: 1, z: -1 });
});

test('computeMotor rota y luego traslada', () => {
    const M = computeMotor({ axis: 'Z', angle: Math.PI / 2, distance: 3 });
    // (1,0,0) --rot Z 90°--> (0,1,0) --tras Z +3--> (0,1,3)
    assertPoint(move(M, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 3 });
});

test('computeMotor admite un eje de traslación distinto', () => {
    const M = computeMotor({ axis: 'Z', angle: Math.PI / 2, distance: 3, translationAxis: 'X' });
    assertPoint(move(M, { x: 1, y: 0, z: 0 }), { x: 3, y: 1, z: 0 });
});

test('computeMotor rechaza ejes inválidos', () => {
    assert.throws(() => computeMotor({ axis: 'W', angle: 1, distance: 1 }), /Eje inválido/);
});

test('el motor son 8 números normalizados, listos para los dos vec4 del shader', () => {
    const M = computeMotor({ axis: 'X', angle: 1, distance: 1 });
    assert.ok(M instanceof Float32Array);
    assert.equal(M.length, 8);
    assert.ok(motor.isNormalized(M));
});

test('la fórmula del shader (motor.sandwichVec3) mueve igual que el producto sándwich', () => {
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
        const [x, y, z] = motor.sandwichVec3([0, 0, 0], M, [p.x, p.y, p.z]);
        assertPoint(move(M, p), { x, y, z });
    }
});

test('createLine: la recta trasladada contiene el punto por el que pasa', () => {
    const pivot = { x: 2, y: -1, z: 3 };
    const L = createLine(pivot, { x: 1, y: 1, z: 0 });
    assert.ok(line.distanceToPoint(L, createPoint(pivot.x, pivot.y, pivot.z)) < EPS);
    assert.ok(line.distanceToPoint(L, createPoint(0, 0, 0)) > EPS);
});

test('rotar alrededor de una recta que no pasa por el origen', () => {
    // Recta paralela a Z por (2, 0, 0): ese punto queda fijo y (3, 0, 0) gira a (2, 1, 0)
    const M = computeMotor({ axis: 'Z', angle: Math.PI / 2, pivot: { x: 2, y: 0, z: 0 } });
    assertPoint(move(M, { x: 2, y: 0, z: 0 }), { x: 2, y: 0, z: 0 });
    assertPoint(move(M, { x: 3, y: 0, z: 0 }), { x: 2, y: 1, z: 0 });
    // El origen describe un círculo alrededor de (2, 0, 0): termina en (2, -2, 0)
    assertPoint(move(M, { x: 0, y: 0, z: 0 }), { x: 2, y: -2, z: 0 });
});

test('rotar alrededor de una dirección arbitraria (diagonal)', () => {
    // 120° alrededor de (1, 1, 1) permuta los ejes: x → y → z → x
    const M = computeMotor({ axis: { x: 1, y: 1, z: 1 }, angle: (2 * Math.PI) / 3 });
    assertPoint(move(M, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });
    assertPoint(move(M, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
});

test('todos los puntos de la recta de rotación quedan fijos', () => {
    const pivot = { x: -1, y: 2, z: 0.5 };
    const M = computeMotor({ axis: { x: 0, y: 1, z: 1 }, angle: 2.3, pivot });
    for (const k of [-2, 0, 1.5]) {
        const p = { x: pivot.x, y: pivot.y + k, z: pivot.z + k };
        assertPoint(move(M, p), p);
    }
});

test('computeMotorParts devuelve L (recta, 6 números) y R, T, M (motores, 8)', () => {
    const parts = computeMotorParts({ axis: 'X', angle: 1, distance: 1, pivot: { x: 0, y: 1, z: 0 } });
    assert.equal(parts.L.length, 6);
    for (const key of ['R', 'T', 'M']) assert.equal(parts[key].length, 8);
});

test('una dirección nula es inválida', () => {
    assert.throws(() => computeMotor({ axis: { x: 0, y: 0, z: 0 }, angle: 1 }), /Eje inválido/);
});

test('formatMultivector escribe cada componente con su elemento de la base', () => {
    assert.equal(formatMultivector(createPoint(1, -2, 0), BLADES.point), '1.000e032 - 2.000e013 + 1.000e123');
    assert.equal(formatMultivector(createTranslator({ x: 2, y: 0, z: 0 }), BLADES.motor), '1.000 - 1.000e01');
    assert.equal(formatMultivector(motor.create().fill(0), BLADES.motor), '0');
});
