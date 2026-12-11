import { test } from 'node:test';
import assert from 'node:assert/strict';

import { motor, createPoint, pointCoords, applyMotorToPoint, createRotor, createTranslator, composeMotors } from '../src/core/PgaEngine.js';
import { createLine } from '../src/core/MotionLogic.js';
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

/** El mismo movimiento construido con la geometría: M = T·R con R = exp(−θ/2·L), L la recta del eje. */
const pgaMotor = ({ axis: [x, y, z], angle, t: [tx, ty, tz] }) => {
    const R = createRotor(angle, createLine({ x: 0, y: 0, z: 0 }, { x, y, z }));
    const T = createTranslator({ x: tx, y: ty, z: tz });
    return composeMotors(T, R);
};
const movePoint = (M, x, y, z) => pointCoords(applyMotorToPoint(M, createPoint(x, y, z)));

const close = (a, b, label) => assert.ok(Math.abs(a - b) < EPS, `${label}: esperado ${b}, obtenido ${a}`);

test('writeMotor produce el mismo motor que T·R construido con la recta del eje', () => {
    const out = new Float32Array(8);
    for (const c of CASES) {
        writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
        const M = pgaMotor(c);
        M.forEach((v, i) => close(out[i], v, `componente ${i}`));
    }
});

test('writeMotor mueve los puntos igual que el producto sándwich', () => {
    const out = new Float32Array(8);
    for (const c of CASES) {
        writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
        for (const [x, y, z] of POINTS) {
            const expected = movePoint(pgaMotor(c), x, y, z);
            const actual = movePoint(out, x, y, z);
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
            const expected = movePoint(pgaMotor(c), x, y, z);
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

test('el motor de writeMotor sirve tal cual para la fórmula del shader (chs_applyPoint)', () => {
    const out = new Float32Array(8);
    const c = CASES[2];
    writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
    const [x, y, z] = motor.sandwichVec3([0, 0, 0], out, [1, 2, 3]);
    const expected = movePoint(out, 1, 2, 3);
    close(x, expected.x, 'x');
    close(y, expected.y, 'y');
    close(z, expected.z, 'z');
});

test('writeMatrix y writeMotor escriben en la posición indicada del arreglo', () => {
    const big = new Float32Array(40).fill(7);
    writeMotor(big, 16, 0, 0, 1, 0, 0, 0, 0);
    assert.equal(big[15], 7);
    assert.equal(big[16], 1); // motor identidad: s = 1
    assert.equal(big[24], 7);
});

test('la fórmula del shader del método C (pgaSpinMotor, en vectores) es la de writeMotor', () => {
    // Copia en JS de benchmarkMotion.glsl: R = (w, −q), D = (w·t' + t' × q, −t'·q), t' = −t/2
    const out = new Float32Array(8);
    for (const c of CASES) {
        const h = 0.5 * c.angle;
        const q = c.axis.map((v) => v * Math.sin(h));
        const w = Math.cos(h);
        const t = c.t.map((v) => -0.5 * v);
        const cross = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]];
        const gpu = [w, -q[0], -q[1], -q[2], ...t.map((v, i) => w * v + cross[i]), -(t[0] * q[0] + t[1] * q[1] + t[2] * q[2])];
        writeMotor(out, 0, ...c.axis, c.angle, ...c.t);
        gpu.forEach((v, i) => close(out[i], v, `componente ${i}`));
    }
});
