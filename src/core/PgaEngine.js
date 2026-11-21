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

const BLADE_NAMES = Object.keys(BASIS);

/** Texto legible de un multivector, p. ej. "0.924 - 0.383e12 + 0.5e03". Omite términos ~0. */
export const formatMultivector = (element, digits = 3) => {
    const terms = [];
    element.forEach((value, i) => {
        if (Math.abs(value) < 10 ** -digits / 2) return;
        const magnitude = Math.abs(value).toFixed(digits);
        const blade = i === BASIS.scalar ? '' : BLADE_NAMES[i];
        terms.push({ sign: value < 0 ? '-' : '+', text: `${magnitude}${blade}` });
    });
    if (terms.length === 0) return '0';
    return terms
        .map(({ sign, text }, i) => (i === 0 ? (sign === '-' ? `-${text}` : text) : ` ${sign} ${text}`))
        .join('');
};

/** Convierte un multivector en un Float32Array listo para enviarlo como uniform a WebGL/Three.js. */
export const serializeToUniforms = (element) => Float32Array.from(element);

/**
 * Empaqueta un motor (subálgebra par, 8 componentes) en los dos vec4 que recibe el shader:
 *   rotor = (s, e12, e13, e23)   → parte que rota
 *   ideal = (e01, e02, e03, e0123) → parte que traslada
 */
export const motorToUniforms = (M) => ({
    rotor: [M[BASIS.scalar], M[BASIS.e12], M[BASIS.e13], M[BASIS.e23]],
    ideal: [M[BASIS.e01], M[BASIS.e02], M[BASIS.e03], M[BASIS.e0123]],
});

/**
 * Descompone un motor normalizado M = T·R en un cuaternión (rotación) y un vector de traslación.
 * Es exactamente el mismo cálculo que hace `pgaMotor.glsl` en la GPU; esta versión en JS
 * existe para poder probarlo contra el producto sándwich de ganja.js.
 *
 * - Rotación: R = s + a12·e12 + a13·e13 + a23·e23  →  q = (-a23, a13, -a12, s).
 * - Traslación: como T = M·R̃ = 1 - t/2 (parte ideal), t = -2 · ideal(D·R̃), con D la parte ideal de M.
 */
export const motorToRigid = (M) => {
    const { rotor: [s, a12, a13, a23], ideal: [d01, d02, d03, d0123] } = motorToUniforms(M);
    return {
        rotation: { x: -a23, y: a13, z: -a12, w: s },
        translation: {
            x: -2 * (d01 * s + d02 * a12 + d03 * a13 + d0123 * a23),
            y: -2 * (-d01 * a12 + d02 * s + d03 * a23 - d0123 * a13),
            z: -2 * (-d01 * a13 - d02 * a23 + d03 * s + d0123 * a12),
        },
    };
};

/** Rota el vector v con el cuaternión unitario q: v' = v + 2w(q×v) + 2 q×(q×v). */
export const rotateByQuaternion = (q, v) => {
    const cx = q.y * v.z - q.z * v.y;
    const cy = q.z * v.x - q.x * v.z;
    const cz = q.x * v.y - q.y * v.x;
    return {
        x: v.x + 2 * (q.w * cx + q.y * cz - q.z * cy),
        y: v.y + 2 * (q.w * cy + q.z * cx - q.x * cz),
        z: v.z + 2 * (q.w * cz + q.x * cy - q.y * cx),
    };
};
