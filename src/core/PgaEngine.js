import Algebra from 'ganja.js';

export const PGA = Algebra(3, 0, 1); 

// Calculo del Rotor (R)
export const createRotor = (angle, line) => {
    return PGA.exp(line * (angle / 2));
};

// Genera del Traslador (T)
export const createTranslator = (dist, direction) => {
    return PGA.exp(direction * (dist / 2));
};

//Convierte un elemento de PGA (Multivector) en un formato compatible con los Uniforms de WebGL/Three.js
export const serializeToUniforms = (element) => {
    // Convierte el multivector en un Float32Array normal
    return new Float32Array(element);
};