import { motor, point, line } from 'chasles';

/**
 * Álgebra Geométrica Proyectiva 3D, Cl(3,0,1), con la librería chasles.
 *
 * chasles guarda cada objeto solo con los componentes que puede tener, en un Float32Array:
 *   Motor (8): s, e23, e31, e12 | e01, e02, e03, e0123   (dos vec4: la parte que rota y la ideal)
 *   Line  (6): e23, e31, e12 | e01, e02, e03              (dirección | momento: coordenadas de Plücker)
 *   Point (4): e032, e013, e021, e123                     (= x, y, z, w)
 * Convenciones (las de three.js): ángulo positivo = regla de la mano derecha, y
 * motor.mul(out, a, b) aplica primero b y luego a.
 */
export { motor, point, line };

/** Nombre de cada componente, en el orden en que chasles los guarda. */
export const BLADES = Object.freeze({
    motor: Object.freeze(['', 'e23', 'e31', 'e12', 'e01', 'e02', 'e03', 'e0123']),
    line: Object.freeze(['e23', 'e31', 'e12', 'e01', 'e02', 'e03']),
    point: Object.freeze(['e032', 'e013', 'e021', 'e123']),
});

/** Punto euclidiano (x, y, z): el trivector x·e032 + y·e013 + z·e021 + e123. */
export const createPoint = (x, y, z) => point.fromValues(x, y, z, 1);

/** Coordenadas cartesianas de un punto (lo divide por su peso w, el coeficiente de e123). */
export const pointCoords = (P) => {
    const w = P[3];
    if (Math.abs(w) < 1e-12) throw new Error('El punto es ideal (está en el infinito).');
    return { x: P[0] / w, y: P[1] / w, z: P[2] / w };
};

const scaledLine = line.create();

/**
 * Rotor R = exp(−θ/2 · L): rota un ángulo θ (radianes) alrededor de la recta L.
 * El sentido es el de la regla de la mano derecha respecto a la dirección de L.
 * Si L no pasa por el origen, R tiene parte ideal: sigue siendo "un rotor", alrededor de otra recta.
 */
export const createRotor = (angle, L) => motor.exp(motor.create(), line.scale(scaledLine, L, -angle / 2));

/**
 * Traslador T = 1 − (x·e01 + y·e02 + z·e03)/2 que desplaza según el vector (x, y, z).
 * Es la exponencial exacta de un bivector ideal, porque (e0i)² = 0.
 */
export const createTranslator = ({ x, y, z }) => motor.fromTranslation(motor.create(), [x, y, z]);

/** Composición de transformaciones: primero se aplica `b` y luego `a`. */
export const composeMotors = (a, b) => motor.mul(motor.create(), a, b);

/** Producto sándwich M P M̃: aplica el motor M al punto P. */
export const applyMotorToPoint = (M, P) => motor.sandwichPoint(point.create(), M, P);

/** Producto sándwich M L M̃: aplica el motor M (normalizado) a la recta L. */
export const applyMotorToLine = (M, L) => motor.sandwichLine(line.create(), M, L);

/**
 * Texto legible de un elemento de chasles, p. ej. "0.924 − 0.383e12 + 0.5e03". Omite términos ~0.
 * @param {ArrayLike<number>} element
 * @param {readonly string[]} blades Nombres de sus componentes (ver BLADES).
 */
export const formatMultivector = (element, blades, digits = 3) => {
    const terms = [];
    blades.forEach((blade, i) => {
        const value = element[i];
        if (Math.abs(value) < 10 ** -digits / 2) return;
        terms.push({ sign: value < 0 ? '-' : '+', text: `${Math.abs(value).toFixed(digits)}${blade}` });
    });
    if (terms.length === 0) return '0';
    return terms
        .map(({ sign, text }, i) => (i === 0 ? (sign === '-' ? `-${text}` : text) : ` ${sign} ${text}`))
        .join('');
};
