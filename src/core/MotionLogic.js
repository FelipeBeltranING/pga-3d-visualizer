import { PGA, createRotor, createTranslator } from './PgaEngine.js';

// Definición de ejes base como bivectores
export const AXES = {
    X: PGA.e23, // Eje X (Plano YZ)
    Y: PGA.e31, // Eje Y (Plano ZX)
    Z: PGA.e12  // Eje Z (Plano XY)
};

// Direcciones de traslación
export const DIRECTIONS = {
    X: PGA.e01,
    Y: PGA.e02,
    Z: PGA.e03
};

// Genera un Motor completo (Rotación + Traslación)
export const computeMotor = (params) => {
    const { axis, angle, distance } = params;
    const R = createRotor(angle, AXES[axis]);
    const T = createTranslator(distance, DIRECTIONS[axis]);
    const M = T * R;
    return M.Normalized;
};