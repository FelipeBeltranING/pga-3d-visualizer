// Fórmulas cerradas de un movimiento rígido "girar θ alrededor del eje unitario a (por el origen)
// y luego trasladar t", escritas a mano y sin crear objetos, para usarlas millones de veces
// por frame en el laboratorio de rendimiento.
//
// Hay varias versiones del MISMO movimiento, para compararlas en igualdad de condiciones:
//  - writeMatrix: matriz 4×4 (lo habitual en gráficos, 16 números).
//  - writeMatrix3x4: la misma matriz sin la última fila (0, 0, 0, 1), que siempre es igual (12 números).
//  - writeMotor:  motor PGA M = T·R (8 números).
// ganja.js no se usa aquí porque crea objetos en cada operación (sería injusto para PGA);
// las pruebas comparan estas fórmulas con ganja.js para asegurar que son correctas.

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

/**
 * Escribe el motor M = T·R en out[o .. o+7] con el orden que usa el shader:
 * (s, e12, e13, e23, e01, e02, e03, e0123).
 *
 * R = exp(−θ/2 · L) con L = ax·e23 − ay·e13 + az·e12 (la recta del eje, regla de la mano derecha):
 *   R = cos(θ/2) − sin(θ/2)·L
 * T = 1 + D con D = −(tx·e01 + ty·e02 + tz·e03)/2. Como D² = 0:
 *   M = T·R = R + D·R, y D·R solo tiene parte ideal (e01, e02, e03, e0123).
 */
export const writeMotor = (out, o, ax, ay, az, angle, tx, ty, tz) => {
    const h = angle * 0.5;
    const sn = Math.sin(h);
    const s = Math.cos(h);
    const r12 = -sn * az;
    const r13 = sn * ay;
    const r23 = -sn * ax;
    const d1 = -0.5 * tx, d2 = -0.5 * ty, d3 = -0.5 * tz;

    out[o] = s;
    out[o + 1] = r12;
    out[o + 2] = r13;
    out[o + 3] = r23;
    out[o + 4] = s * d1 - d2 * r12 - d3 * r13;
    out[o + 5] = s * d2 + d1 * r12 - d3 * r23;
    out[o + 6] = s * d3 + d1 * r13 + d2 * r23;
    out[o + 7] = d1 * r23 - d2 * r13 + d3 * r12;
};

/** Cantidad de números por instancia que hay que enviar a la GPU en cada método. */
export const FLOATS_PER_INSTANCE = Object.freeze({ matrix: 16, matrix3x4: 12, motor: 8 });
