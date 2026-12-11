// Fórmulas cerradas de un movimiento rígido "girar θ alrededor del eje unitario a (por el origen)
// y luego trasladar t", escritas a mano y sin crear objetos, para usarlas millones de veces
// por frame en el laboratorio de rendimiento.
//
// Hay varias versiones del MISMO movimiento, para compararlas en igualdad de condiciones:
//  - writeMatrix: matriz 4×4 (lo habitual en gráficos, 16 números).
//  - writeMatrix3x4: la misma matriz sin la última fila (0, 0, 0, 1), que siempre es igual (12 números).
//  - writeMotor:  motor PGA M = T·R (8 números), con chasles.
// chasles, como estas matrices, usa fórmulas cerradas y no crea objetos en cada operación, así que
// la comparación es justa. Las pruebas comprueban que los tres hacen el mismo movimiento.

import { motor } from 'chasles';

/**
 * Escribe la matriz 4×4 (orden por columnas, como Three.js/WebGL) en out[o .. o+15].
 * Rotación con el cuaternión q = (a·sin(θ/2), cos(θ/2)), luego traslación t.
 */
export const writeMatrix = (out, o, ax, ay, az, angle, tx, ty, tz) => {
    const h = angle * 0.5;
    const s = Math.sin(h);
    const x = ax * s, y = ay * s, z = az * s, w = Math.cos(h);
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;

    out[o] = 1 - (yy + zz); out[o + 1] = xy + wz; out[o + 2] = xz - wy; out[o + 3] = 0;
    out[o + 4] = xy - wz; out[o + 5] = 1 - (xx + zz); out[o + 6] = yz + wx; out[o + 7] = 0;
    out[o + 8] = xz + wy; out[o + 9] = yz - wx; out[o + 10] = 1 - (xx + yy); out[o + 11] = 0;
    out[o + 12] = tx; out[o + 13] = ty; out[o + 14] = tz; out[o + 15] = 1;
};

/**
 * Escribe la matriz 3×4 (por filas) en out[o .. o+11]: las tres primeras filas de la matriz 4×4.
 * La cuarta fila de un movimiento rígido siempre es (0, 0, 0, 1), así que no hace falta enviarla.
 */
export const writeMatrix3x4 = (out, o, ax, ay, az, angle, tx, ty, tz) => {
    const h = angle * 0.5;
    const s = Math.sin(h);
    const x = ax * s, y = ay * s, z = az * s, w = Math.cos(h);
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;

    out[o] = 1 - (yy + zz); out[o + 1] = xy - wz; out[o + 2] = xz + wy; out[o + 3] = tx;
    out[o + 4] = xy + wz; out[o + 5] = 1 - (xx + zz); out[o + 6] = yz - wx; out[o + 7] = ty;
    out[o + 8] = xz - wy; out[o + 9] = yz + wx; out[o + 10] = 1 - (xx + yy); out[o + 11] = tz;
};

const tmpMotor = motor.create();
const tmpQuat = [0, 0, 0, 1];
const tmpTranslation = [0, 0, 0];

/**
 * Escribe el motor M = T·R en out[o .. o+7], en el orden de chasles, que es el que lee el shader:
 * (s, e23, e31, e12 | e01, e02, e03, e0123).
 *
 * Gira θ alrededor del eje unitario a (cuaternión (a·sin(θ/2), cos(θ/2))) y luego traslada t:
 * motor.fromRotationTranslation de chasles.
 */
export const writeMotor = (out, o, ax, ay, az, angle, tx, ty, tz) => {
    const h = angle * 0.5;
    const sn = Math.sin(h);
    tmpQuat[0] = ax * sn; tmpQuat[1] = ay * sn; tmpQuat[2] = az * sn; tmpQuat[3] = Math.cos(h);
    tmpTranslation[0] = tx; tmpTranslation[1] = ty; tmpTranslation[2] = tz;
    const m = motor.fromRotationTranslation(tmpMotor, tmpQuat, tmpTranslation);
    out[o] = m[0]; out[o + 1] = m[1]; out[o + 2] = m[2]; out[o + 3] = m[3];
    out[o + 4] = m[4]; out[o + 5] = m[5]; out[o + 6] = m[6]; out[o + 7] = m[7];
};

/** Cantidad de números por instancia que hay que enviar a la GPU en cada método. */
export const FLOATS_PER_INSTANCE = Object.freeze({ matrix: 16, matrix3x4: 12, motor: 8 });
