// Pasos de la historia del inicio. Cada paso tiene:
//  - title / body: el texto de la tarjeta (HTML).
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
const ROTOR = math('R = e<sup>−θ/2 L</sup>');

export const STORY_STEPS = [
    {
        id: 'punto',
        title: 'Todo empieza con un punto',
        body: `
            <p>En PGA un punto es un elemento del álgebra, no una lista de coordenadas. Este está en
            (2.4, 1.2, 0.6); el término e123 dice que es un punto y no una dirección.</p>
            <p>${math('P = x·e032 + y·e013 + z·e021 + e123')}</p>`,
        live: ['P'],
        scene: (t) => state({ pointScale: segment(t, 0, 0.6) }),
    },
    {
        id: 'recta',
        title: 'Una recta también',
        body: `
            <p>Las rectas son elementos del mismo álgebra. Esta recta vertical, que pasa por el origen, es
            ${math('L₀ = e31')}.</p>`,
        live: ['L'],
        scene: (t) => state({ showLine: true, lineDraw: t }),
    },
    {
        id: 'rotor',
        title: 'Girar es un rotor',
        body: `
            <p>El rotor se construye con la recta, que hace de eje: ${ROTOR}.</p>
            <p>Se aplica por los dos lados, ${math('X′ = R X R̃')}, y por eso lleva θ/2.</p>`,
        live: ['angle', 'R'],
        scene: (t) => state({ showModel: true, showLine: true, angleDeg: lerp(0, 90, t) }),
    },
    {
        id: 'traslador',
        title: 'Desplazar es un traslador',
        body: `
            <p>Un traslador mueve una distancia d en línea recta, aquí a lo largo de X:
            ${math('T = 1 − (d/2)·e01')}. Se aplica igual, por los dos lados.</p>`,
        live: ['distance', 'T'],
        scene: (t) => state({ showModel: true, showLine: true, showArrow: true, angleDeg: 90, distance: lerp(0, 2, t) }),
    },
    {
        id: 'motor',
        title: 'Juntos son un motor',
        body: `
            <p>Multiplicando sale el motor ${math('M = T·R')}: un solo objeto que gira y desplaza.</p>
            <p>Son <strong class="text-fg">8 números</strong>, lo único que la CPU envía a la GPU para mover el cubo entero.</p>`,
        live: ['motor8'],
        scene: (t) => state({ showModel: true, showLine: true, showArrow: true, angleDeg: 90, distance: 2, motorReveal: t }),
    },
    {
        id: 'mover-recta',
        title: 'El mismo sándwich mueve rectas',
        body: `
            <p>Lo que mueve puntos mueve rectas: ${math('L = T L₀ T̃')} lleva la recta vertical hasta x = 2.</p>`,
        live: ['L'],
        scene: (t) => state({ showPoint: false, showLine: true, pivot: { x: lerp(0, 2, t), y: 0, z: 0 } }),
    },
    {
        id: 'cualquier-recta',
        title: 'Girar alrededor de cualquier recta',
        body: `
            <p>Con matrices hacen falta tres pasos: ${math('T(p)·R·T(−p)')}. En PGA es el mismo rotor de siempre,
            ${ROTOR}, con la recta nueva.</p>`,
        live: ['angle', 'R'],
        scene: (t) => state({ showModel: true, showLine: true, angleDeg: lerp(0, 180, t), pivot: { x: 2, y: 0, z: 0 } }),
    },
    {
        id: 'tornillo',
        title: 'Todo movimiento es un tornillo',
        body: `
            <p>Girar alrededor de una recta mientras se avanza a lo largo de ella dibuja una hélice. Por el
            <strong class="text-fg">teorema de Chasles</strong>, todo movimiento rígido es así, y en PGA es un solo
            motor ${math('M')}.</p>`,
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
