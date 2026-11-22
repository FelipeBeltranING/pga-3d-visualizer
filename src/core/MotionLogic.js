import {
    PGA,
    multivector,
    createRotor,
    createTranslator,
    composeMotors,
    applyMotor,
} from './PgaEngine.js';

/**
 * Ejes de rotación: rectas que pasan por el origen, representadas como bivectores.
 * El signo está elegido para que un ángulo positivo gire según la regla de la mano derecha
 * (X: y → z, Y: z → x, Z: x → y). ganja.js no tiene e31, por eso Y = -e13.
 */
export const AXES = Object.freeze({
    X: multivector({ e23: 1 }),
    Y: multivector({ e13: -1 }),
    Z: multivector({ e12: 1 }),
});

/** Direcciones de traslación: rectas ideales (en el infinito). */
export const DIRECTIONS = Object.freeze({
    X: multivector({ e01: 1 }),
    Y: multivector({ e02: 1 }),
    Z: multivector({ e03: 1 }),
});

/** Vector unitario de cada eje, para cuando se necesita la dirección como (x, y, z). */
export const AXIS_VECTORS = Object.freeze({
    X: Object.freeze({ x: 1, y: 0, z: 0 }),
    Y: Object.freeze({ x: 0, y: 1, z: 0 }),
    Z: Object.freeze({ x: 0, y: 0, z: 1 }),
});

export const ORIGIN = Object.freeze({ x: 0, y: 0, z: 0 });

/** a·A + b·B + c·C con multivectores. */
const combine = (a, A, b, B, c, C) => PGA.Add(PGA.Add(PGA.Mul(A, a), PGA.Mul(B, b)), PGA.Mul(C, c));

/** Acepta 'X' | 'Y' | 'Z' o un vector { x, y, z } y devuelve el vector. */
const resolveDirection = (axis) => {
    if (typeof axis === 'string') {
        if (!(axis in AXIS_VECTORS)) throw new Error(`Eje inválido: "${axis}". Usa "X", "Y" o "Z".`);
        return AXIS_VECTORS[axis];
    }
    const { x = 0, y = 0, z = 0 } = axis ?? {};
    if (Math.hypot(x, y, z) < 1e-9) throw new Error('Eje inválido: la dirección no puede ser (0, 0, 0).');
    return { x, y, z };
};

/** Traslador que desplaza según el vector (x, y, z): T = 1 - (x·e01 + y·e02 + z·e03)/2. */
export const createTranslatorFromVector = ({ x, y, z }) =>
    createTranslator(1, combine(x, DIRECTIONS.X, y, DIRECTIONS.Y, z, DIRECTIONS.Z));

/**
 * Recta que pasa por `point` con dirección `axis` ('X' | 'Y' | 'Z' o { x, y, z }).
 *
 * Aquí está la idea clave de PGA: la recta por el origen L₀ se construye con los
 * bivectores e23, e31, e12, y para llevarla a cualquier punto basta con aplicarle
 * un traslador con el mismo producto sándwich que se usa para mover puntos:
 * L = T L₀ T̃. No hace falta tratar rectas, puntos y planos por separado.
 */
export const createLine = (point = ORIGIN, axis = 'Z') => {
    const d = resolveDirection(axis);
    const throughOrigin = PGA.Normalize(combine(d.x, AXES.X, d.y, AXES.Y, d.z, AXES.Z));
    return applyMotor(createTranslatorFromVector(point), throughOrigin);
};

/**
 * Genera un motor completo M = T·R: primero rota y luego traslada.
 * @param {object} params
 * @param {'X'|'Y'|'Z'|{x:number,y:number,z:number}} params.axis Dirección de la recta de rotación.
 * @param {number} params.angle Ángulo en radianes.
 * @param {number} params.distance Distancia de traslación.
 * @param {'X'|'Y'|'Z'} [params.translationAxis] Eje de traslación (por defecto, el de rotación).
 * @param {{x:number,y:number,z:number}} [params.pivot] Punto por el que pasa la recta de rotación (por defecto, el origen).
 */
export const computeMotor = (params) => computeMotorParts(params).M;

/** Igual que computeMotor, pero devuelve también la recta L, el rotor R y el traslador T (útil para mostrarlos). */
export const computeMotorParts = ({ axis, angle = 0, distance = 0, translationAxis = axis, pivot = ORIGIN }) => {
    const L = createLine(pivot, axis);
    const R = createRotor(angle, L);
    const t = resolveDirection(translationAxis);
    const length = Math.hypot(t.x, t.y, t.z);
    const T = createTranslatorFromVector({
        x: (t.x / length) * distance,
        y: (t.y / length) * distance,
        z: (t.z / length) * distance,
    });
    return { L, R, T, M: PGA.Normalize(composeMotors(T, R)) };
};
