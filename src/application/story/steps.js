// Pasos de la historia del inicio. Cada paso tiene:
//  - title / body: el texto de la tarjeta (HTML).
//  - live: qué valores se muestran en vivo en la tarjeta (P, L, R, T, M, angle, distance, motor8).
//  - scene(t): el estado de la escena para un avance t entre 0 y 1 dentro del paso.
//
// Los estados están pensados para encadenarse: el final de un paso es el inicio del siguiente,
// así no hay saltos al pasar de una tarjeta a otra. La recta de rotación siempre es vertical (Y).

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
    ...overrides,
});

const math = (text) => `<span class="tabular-nums text-fg">${text}</span>`;

export const STORY_STEPS = [
    {
        id: 'punto',
        title: 'Todo empieza con un punto',
        body: `
            <p>En PGA un punto no es una lista de coordenadas: es un elemento del álgebra, un <em>trivector</em>.
            Este punto <strong class="text-fg">P</strong> está en (2.4, 1.2, 0.6).</p>
            <p>${math('P = x·e032 + y·e013 + z·e021 + e123')}</p>`,
        live: ['P'],
        scene: (t) => state({ pointScale: segment(t, 0, 0.6) }),
    },
    {
        id: 'recta',
        title: 'Una recta es un bivector',
        body: `
            <p>Las rectas también son elementos del álgebra. La recta vertical por el origen es
            ${math('L₀ = e31')}.</p>
            <p>Para moverla se usa el <strong class="text-fg">mismo producto sándwich</strong> que mueve puntos:
            ${math('L = T L₀ T̃')}. Al bajar, un traslador la lleva desde x = 2.5 hasta el origen.</p>`,
        live: ['L'],
        scene: (t) => state({ showLine: true, pivot: { x: lerp(2.5, 0, t), y: 0, z: 0 } }),
    },
    {
        id: 'rotor',
        title: 'El rotor R gira',
        body: `
            <p>El rotor se construye directamente con la recta: ${math('R = e<sup>−θ/2 L</sup>')}.
            No hace falta una matriz de rotación: <strong class="text-fg">la recta es el eje</strong>.</p>
            <p>Al bajar, θ va de 0° a 90°. El cubo lo gira la GPU y el punto P lo gira la CPU, con el mismo R.</p>`,
        live: ['angle', 'R'],
        scene: (t) => state({ showModel: true, showLine: true, angleDeg: lerp(0, 90, t) }),
    },
    {
        id: 'motor',
        title: 'El traslador T desplaza y M = T·R combina',
        body: `
            <p>Un traslador ${math('T = 1 − d/2 · e01')} desplaza una distancia d en X.
            Multiplicando se obtiene el <strong class="text-fg">motor</strong> ${math('M = T·R')}:
            un solo objeto que rota y traslada.</p>
            <p>Al bajar, d va de 0 a 2.</p>`,
        live: ['distance', 'T', 'M'],
        scene: (t) => state({ showModel: true, showLine: true, showArrow: true, angleDeg: 90, distance: lerp(0, 2, t) }),
    },
    {
        id: 'cualquier-recta',
        title: 'Girar alrededor de cualquier recta',
        body: `
            <p>Con matrices, girar alrededor de una recta que no pasa por el origen exige tres pasos:
            trasladar al origen, rotar y volver, ${math('T(p) · R · T(−p)')}.</p>
            <p>En PGA es <strong class="text-fg">el mismo rotor de siempre</strong> con otra recta:
            ${math('R = e<sup>−θ/2 L</sup>')}. Aquí L pasa por (2, 0, 0).</p>`,
        live: ['L', 'R'],
        scene: (t) => {
            // Primer tramo: deshacer el paso anterior y llevar la recta a x = 2. Segundo: una vuelta completa
            const back = segment(t, 0, 0.3);
            const spin = segment(t, 0.3, 1);
            return state({
                showModel: true,
                showLine: true,
                showArrow: back < 1,
                angleDeg: lerp(90, 0, back) + 360 * spin,
                distance: lerp(2, 0, back),
                pivot: { x: lerp(0, 2, back), y: 0, z: 0 },
            });
        },
    },
    {
        id: 'tornillo',
        title: 'Todo movimiento es un tornillo',
        body: `
            <p>Girar alrededor de una recta mientras se avanza a lo largo de ella es un movimiento helicoidal.
            Por el <strong class="text-fg">teorema de Chasles</strong>, todo movimiento rígido es de este tipo,
            y en PGA siempre es un solo motor.</p>
            <p>Para dibujarlo, la CPU envía a la GPU solo estos <strong class="text-fg">8 números</strong>,
            y el vertex shader aplica ${math('X′ = M X M̃')} a cada vértice:</p>`,
        live: ['motor8'],
        scene: (t) => state({
            showModel: true,
            showLine: true,
            showArrow: true,
            translationAxis: 'Y',
            angleDeg: 360 * t,
            distance: lerp(0, 2, t),
            pivot: { x: 2, y: 0, z: 0 },
        }),
    },
];
