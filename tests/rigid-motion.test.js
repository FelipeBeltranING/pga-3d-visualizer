import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PGA, createPoint, pointCoords, applyMotor, createRotor, composeMotors, motorToRigid, rotateByQuaternion } from '../src/core/PgaEngine.js';
import { createLine, createTranslatorFromVector } from '../src/core/MotionLogic.js';
import { writeMatrix, writeMatrix3x4, writeMotor } from '../src/core/RigidMotionMath.js';

const EPS = 1e-5;

// Casos variados: ejes no alineados, ángulos grandes y negativos, traslaciones en 3D
const CASES = [
    { axis: [0, 1, 0], angle: 0.7, t: [1, 2, 3] },
    { axis: [1, 0, 0], angle: -2.4, t: [-0.5, 0, 4] },
    { axis: [0.6, 0, 0.8], angle: 3.9, t: [10, -7, 0.25] },
    { axis: [1 / Math.sqrt(3), -1 / Math.sqrt(3), 1 / Math.sqrt(3)], angle: 1.234, t: [0, 0, 0] },
];
const POINTS = [[0.3, -1.7, 2.2], [1, 0, 0], [-4, 5, 0.5]];

/** El mismo movimiento hecho con ganja.js: M = T·R con R alrededor de la recta por el origen. */
const ganjaMotor = ({ axis: [x, y, z], angle, t: [tx, ty, tz] }) => {
    const R = createRotor(angle, createLine({ x: 0, y: 0, z: 0 }, { x, y, z }));
    const T = createTranslatorFromVector({ x: tx, y: ty, z: tz });
    return composeMotors(T, R);
};

const close = (a, b, label) => assert.ok(Math.abs(a - b) < EPS, `${label}: esperado ${b}, obtenido ${a}`);

test('writeMotor produce el mismo motor que ganja.js', () => {
    const out = new Float32Array(8);
    for (const c of CASES) {
        writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
        const M = ganjaMotor(c);
        const expected = [M[0], M[8], M[9], M[10], M[5], M[6], M[7], M[15]];
        expected.forEach((v, i) => close(out[i], v, `componente ${i}`));
    }
});

test('writeMotor mueve los puntos igual que el sándwich de ganja.js', () => {
    const out = new Float32Array(8);
    for (const c of CASES) {
        writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
        const M = PGA.Coeff(0, out[0], 8, out[1], 9, out[2], 10, out[3], 5, out[4], 6, out[5], 7, out[6], 15, out[7]);
        for (const [x, y, z] of POINTS) {
            const expected = pointCoords(applyMotor(ganjaMotor(c), createPoint(x, y, z)));
            const actual = pointCoords(applyMotor(M, createPoint(x, y, z)));
            for (const k of ['x', 'y', 'z']) close(actual[k], expected[k], k);
        }
    }
});

test('writeMatrix hace el mismo movimiento que el motor PGA', () => {
    const m = new Float32Array(16);
    for (const c of CASES) {
        writeMatrix(m, 0, ...c.axis, c.angle, ...c.t);
        for (const [x, y, z] of POINTS) {
            // Matriz por columnas: p' = M · (x, y, z, 1)
            const px = m[0] * x + m[4] * y + m[8] * z + m[12];
            const py = m[1] * x + m[5] * y + m[9] * z + m[13];
            const pz = m[2] * x + m[6] * y + m[10] * z + m[14];
            const expected = pointCoords(applyMotor(ganjaMotor(c), createPoint(x, y, z)));
            close(px, expected.x, 'x');
            close(py, expected.y, 'y');
            close(pz, expected.z, 'z');
        }
    }
});

test('writeMatrix3x4 son las tres primeras filas de writeMatrix', () => {
    const m = new Float32Array(16);
    const r = new Float32Array(12);
    for (const c of CASES) {
        writeMatrix(m, 0, ...c.axis, c.angle, ...c.t);
        writeMatrix3x4(r, 0, ...c.axis, c.angle, ...c.t);
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 4; col++) {
                close(r[row * 4 + col], m[col * 4 + row], `fila ${row}, columna ${col}`);
            }
        }
    }
});

test('el motor de writeMotor sirve tal cual para la fórmula del shader', () => {
    const out = new Float32Array(8);
    const c = CASES[2];
    writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
    const M = PGA.Coeff(0, out[0], 8, out[1], 9, out[2], 10, out[3], 5, out[4], 6, out[5], 7, out[6], 15, out[7]);
    const { rotation, translation } = motorToRigid(M);
    const r = rotateByQuaternion(rotation, { x: 1, y: 2, z: 3 });
    const expected = pointCoords(applyMotor(M, createPoint(1, 2, 3)));
    close(r.x + translation.x, expected.x, 'x');
    close(r.y + translation.y, expected.y, 'y');
    close(r.z + translation.z, expected.z, 'z');
});

test('writeMatrix y writeMotor escriben en la posición indicada del arreglo', () => {
    const big = new Float32Array(40).fill(7);
    writeMotor(big, 16, 0, 0, 1, 0, 0, 0, 0);
    assert.equal(big[15], 7);
    assert.equal(big[16], 1); // motor identidad: s = 1
    assert.equal(big[24], 7);
});
