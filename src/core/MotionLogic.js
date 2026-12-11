import { motor, line, createRotor, createTranslator, composeMotors, applyMotorToLine } from './PgaEngine.js';

/** Vector unitario de cada eje, para cuando se necesita la dirección como (x, y, z). */
export const AXIS_VECTORS = Object.freeze({
    X: Object.freeze({ x: 1, y: 0, z: 0 }),
    Y: Object.freeze({ x: 0, y: 1, z: 0 }),
    Z: Object.freeze({ x: 0, y: 0, z: 1 }),
});

export const ORIGIN = Object.freeze({ x: 0, y: 0, z: 0 });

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

/**
 * Recta que pasa por `point` con dirección `axis` ('X' | 'Y' | 'Z' o { x, y, z }).
 *
 * Aquí está la idea clave de PGA: la recta por el origen L₀ = dx·e23 + dy·e31 + dz·e12 se lleva
 * a cualquier punto con un traslador y el mismo producto sándwich que mueve los puntos:
 * L = T L₀ T̃. No hace falta tratar rectas, puntos y planos por separado.
 */
export const createLine = (point = ORIGIN, axis = 'Z') => {
    const d = resolveDirection(axis);
    const throughOrigin = line.normalize(line.create(), line.fromValues(d.x, d.y, d.z, 0, 0, 0));
    return applyMotorToLine(createTranslator(point), throughOrigin);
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
    const T = createTranslator({
        x: (t.x / length) * distance,
        y: (t.y / length) * distance,
        z: (t.z / length) * distance,
    });
    const M = composeMotors(T, R);
    return { L, R, T, M: motor.normalize(M, M) };
};
