// Pasos de la historia del inicio. Cada paso tiene:
//  - id: con él se busca su texto (título y cuerpo) en src/i18n/<idioma>.js → story.steps.
//  - live: qué valores se muestran en vivo en la tarjeta (P, L, R, T, M, angle, distance, motor8).
//  - trail: si P deja su rastro durante el paso.
//  - scene(t): el estado de la escena para un avance t entre 0 y 1 dentro del paso.
//
// Una idea por paso. Los estados se encadenan: el final de un paso es el inicio del siguiente, así
// la escena nunca retrocede (lo comprueba tests/story.test.js). Lo que cambia de un paso a otro
// solo aparece o desaparece. La recta de rotación siempre es vertical (Y).

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** Reparte el avance: devuelve 0..1 dentro del tramo [from, to] de t. */
const segment = (t, from, to) => clamp01((t - from) / (to - from));

/** Punto de ejemplo P, fuera del cubo (el cubo mide 3 de lado). */
export const STORY_POINT = Object.freeze({ x: 2.4, y: 1.2, z: 0.6 });

const state = (overrides) => ({
    showPoint: true,
    showModel: false,
    showLine: false,
    showArrow: false,
    angleDeg: 0,
    distance: 0,
    translationAxis: 'X',
    pivot: { x: 0, y: 0, z: 0 },
    pointScale: 1,
    lineDraw: 1, // cuánto de la recta está dibujado, de abajo arriba
    motorReveal: 1, // cuántos de los 8 números del motor están encendidos
    ...overrides,
});

const math = (text) => `<span class="tabular-nums text-fg">${text}</span>`;

/** Fórmulas de las tarjetas: son iguales en todos los idiomas y los textos las citan con {nombre}. */
export const STORY_MATH = Object.freeze({
    P: math('P = x·e032 + y·e013 + z·e021 + e123'),
    L0: math('L₀ = e31'),
    R: math('R = e<sup>−θ/2 L</sup>'),
    sandwich: math('X′ = R X R̃'),
    T: math('T = 1 − (d/2)·e01'),
    M: math('M = T·R'),
    moveLine: math('L = T L₀ T̃'),
    matrices: math('T(p)·R·T(−p)'),
    Mbare: math('M'),
});

export const STORY_STEPS = [
    {
        id: 'punto',
        live: ['P'],
        scene: (t) => state({ pointScale: segment(t, 0, 0.6) }),
    },
    {
        id: 'recta',
        live: ['L'],
        scene: (t) => state({ showLine: true, lineDraw: t }),
    },
    {
        id: 'rotor',
        live: ['angle', 'R'],
        scene: (t) => state({ showModel: true, showLine: true, angleDeg: lerp(0, 90, t) }),
    },
    {
        id: 'traslador',
        live: ['distance', 'T'],
        scene: (t) => state({ showModel: true, showLine: true, showArrow: true, angleDeg: 90, distance: lerp(0, 2, t) }),
    },
    {
        id: 'motor',
        live: ['motor8'],
        scene: (t) => state({ showModel: true, showLine: true, showArrow: true, angleDeg: 90, distance: 2, motorReveal: t }),
    },
    {
        id: 'mover-recta',
        live: ['L'],
        scene: (t) => state({ showPoint: false, showLine: true, pivot: { x: lerp(0, 2, t), y: 0, z: 0 } }),
    },
    {
        id: 'cualquier-recta',
        live: ['angle', 'R'],
        scene: (t) => state({ showModel: true, showLine: true, angleDeg: lerp(0, 180, t), pivot: { x: 2, y: 0, z: 0 } }),
    },
    {
        id: 'tornillo',
        live: ['M'],
        trail: true,
        scene: (t) => state({
            showModel: true,
            showLine: true,
            showArrow: true,
            translationAxis: 'Y',
            angleDeg: lerp(180, 540, t),
            distance: lerp(0, 2, t),
            pivot: { x: 2, y: 0, z: 0 },
        }),
    },
];

/**
 * Título y cuerpo de un paso en un idioma, con las fórmulas en su sitio.
 * @param {{ id: string }} step
 * @param {{ steps: Record<string, { title: string, body: string }> }} story Textos de la historia (t.story).
 */
export const storyText = (step, story) => {
    const { title, body } = story.steps[step.id];
    return { title, body: body.replace(/\{(\w+)\}/g, (match, key) => STORY_MATH[key] ?? match) };
};
