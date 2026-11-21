import Algebra from 'ganja.js';

/**
 * Álgebra Geométrica Proyectiva 3D: Cl(3,0,1).
 *
 * Se usa la API estática de ganja.js (PGA.Mul, PGA.sw, PGA.exp, ...) en lugar
 * de los operadores sobrecargados (`*`, `>>>`). Esos operadores solo funcionan
 * dentro de funciones traducidas con `PGA.inline`, y además se rompen al
 * minificar el código para producción. En JavaScript normal `a * b` entre
 * multivectores devuelve NaN.
 */
export const PGA = Algebra(3, 0, 1);

/**
 * Índice de cada elemento de la base dentro del multivector (Float32Array de 16).
 * Orden de ganja.js para Cl(3,0,1):
 * 1, e0, e1, e2, e3, e01, e02, e03, e12, e13, e23, e012, e013, e023, e123, e0123
 */
export const BASIS = Object.freeze({
    scalar: 0,
    e0: 1, e1: 2, e2: 3, e3: 4,
    e01: 5, e02: 6, e03: 7,
    e12: 8, e13: 9, e23: 10,
    e012: 11, e013: 12, e023: 13, e123: 14,
    e0123: 15,
});

/** Crea un multivector a partir de pares { elementoDeBase: coeficiente }. */
export const multivector = (coefficients) => {
    const args = Object.entries(coefficients).flatMap(([blade, value]) => {
        if (!(blade in BASIS)) throw new Error(`Elemento de base desconocido: ${blade}`);
        return [BASIS[blade], value];
    });
    return PGA.Coeff(...args);
};

/** Punto euclidiano (x, y, z) como trivector: e123 - x·e023 + y·e013 - z·e012. */
export const createPoint = (x, y, z) =>
    multivector({ e123: 1, e023: -x, e013: y, e012: -z });

/** Extrae las coordenadas cartesianas de un punto PGA (lo normaliza por e123). */
export const pointCoords = (P) => {
    const w = P[BASIS.e123];
    if (Math.abs(w) < 1e-12) throw new Error('El punto es ideal (está en el infinito).');
    return {
        x: -P[BASIS.e023] / w,
        y: P[BASIS.e013] / w,
        z: -P[BASIS.e012] / w,
    };
};

/**
 * Rotor R = exp(-θ/2 · L): rota un ángulo θ (radianes) alrededor de la recta L.
 * El sentido es el de la regla de la mano derecha respecto a la dirección de L.
 */
export const createRotor = (angle, line) =>
    PGA.exp(PGA.Mul(line, -angle / 2));

/**
 * Traslador T = 1 - d/2 · D, con D una dirección ideal (e01, e02, e03 o combinación).
 * Como D² = 0, la exponencial es exacta: exp(-d/2·D) = 1 - d/2·D.
 */
export const createTranslator = (distance, direction) =>
    PGA.Add(1, PGA.Mul(direction, -distance / 2));

/** Composición de transformaciones: primero se aplica `b` y luego `a`. */
export const composeMotors = (a, b) => PGA.Mul(a, b);

/** Producto sándwich M X M̃: aplica el motor M al elemento X (punto, recta o plano). */
export const applyMotor = (motor, element) => PGA.sw(motor, element);

/** Convierte un multivector en un Float32Array listo para enviarlo como uniform a WebGL/Three.js. */
export const serializeToUniforms = (element) => Float32Array.from(element);
