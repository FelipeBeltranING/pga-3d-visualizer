import { PGA, multivector, createRotor, createTranslator, composeMotors } from './PgaEngine.js';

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

const assertAxis = (axis) => {
    if (!(axis in AXES)) throw new Error(`Eje inválido: "${axis}". Usa "X", "Y" o "Z".`);
};

/**
 * Genera un motor completo M = T·R: primero rota y luego traslada.
 * @param {object} params
 * @param {'X'|'Y'|'Z'} params.axis Eje de rotación.
 * @param {number} params.angle Ángulo en radianes.
 * @param {number} params.distance Distancia de traslación.
 * @param {'X'|'Y'|'Z'} [params.translationAxis] Eje de traslación (por defecto, el mismo de rotación).
 */
export const computeMotor = (params) => computeMotorParts(params).M;

/** Igual que computeMotor, pero devuelve también el rotor R y el traslador T (útil para mostrarlos). */
export const computeMotorParts = ({ axis, angle = 0, distance = 0, translationAxis = axis }) => {
    assertAxis(axis);
    assertAxis(translationAxis);
    const R = createRotor(angle, AXES[axis]);
    const T = createTranslator(distance, DIRECTIONS[translationAxis]);
    return { R, T, M: PGA.Normalize(composeMotors(T, R)) };
};
