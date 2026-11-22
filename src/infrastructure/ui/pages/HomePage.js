// Página de inicio: portada, sobre el proyecto, la historia contada con scroll,
// tecnologías y desarrolladores.
import { LOGO } from '../SiteHeader.js';
import { FORMULAS } from './VisualizerPage.js';

const BASE = import.meta.env.BASE_URL;

const sectionTitle = (eyebrow, title, text = '') => `
  <div class="mx-auto max-w-3xl space-y-3 text-center">
    <p class="text-xs font-semibold uppercase tracking-[0.25em] text-rotor">${eyebrow}</p>
    <h2 class="text-3xl font-bold text-fg md:text-4xl">${title}</h2>
    ${text ? `<p class="text-lg text-muted">${text}</p>` : ''}
  </div>`;

// ---------- Portada ----------

const hero = `
  <section class="mx-auto flex min-h-[calc(100vh-var(--header-h))] w-full max-w-5xl flex-col items-center justify-center gap-8 px-4 py-16 text-center">
    <div class="[&>svg]:h-20 [&>svg]:w-20">${LOGO}</div>
    <div class="space-y-4">
      <p class="text-xs font-semibold uppercase tracking-[0.25em] text-rotor">Álgebra Geométrica Proyectiva · Cl(3,0,1)</p>
      <h1 class="text-4xl font-bold text-fg md:text-6xl">3D Geometric Visualizer</h1>
      <p class="mx-auto max-w-2xl text-lg text-muted">
        Rotación y traslación de figuras 3D con motores PGA: ocho números que la CPU calcula
        y la GPU aplica a cada vértice.
      </p>
    </div>
    <div class="flex justify-center">${FORMULAS}</div>
    <div class="flex flex-wrap justify-center gap-3">
      <a href="${BASE}visualizer.html"
        class="rounded-xl bg-rotor px-6 py-3 font-semibold text-page transition-opacity hover:opacity-90">Abrir el visualizador</a>
      <a href="#historia"
        class="rounded-xl border border-edge px-6 py-3 font-semibold text-fg transition-colors hover:bg-chip">Ver cómo funciona ↓</a>
    </div>
  </section>`;

// ---------- Sobre el proyecto ----------

const AUDIENCES = [
    { title: 'Ingeniería de sistemas', text: 'Arquitectura por capas y el reparto de trabajo entre CPU y GPU con shaders.' },
    { title: 'Matemáticas', text: 'El álgebra de Clifford Cl(3,0,1): puntos, rectas y planos como elementos de un mismo álgebra.' },
    { title: 'Física', text: 'Movimientos rígidos, rotores y el teorema de Chasles: todo desplazamiento es un tornillo.' },
];

const about = `
  <section id="sobre" class="mx-auto w-full max-w-5xl space-y-10 px-4 py-24">
    ${sectionTitle('Sobre el proyecto', 'Una sola fórmula para mover cualquier cosa',
        'Proyecto de la Facultad de Ingeniería de la Universidad de los Llanos. Muestra cómo la PGA describe rotaciones y traslaciones en 3D con un solo objeto, el motor, y cómo se aplica en la GPU.')}
    <ul class="grid gap-4 md:grid-cols-3">
      ${AUDIENCES.map(({ title, text }) => `
        <li class="rounded-2xl border border-edge bg-panel p-5">
          <h3 class="mb-2 font-semibold text-fg">${title}</h3>
          <p class="text-sm text-muted">${text}</p>
        </li>`).join('')}
    </ul>
  </section>`;

// ---------- Historia con scroll ----------

const LIVE_LABELS = {
    P: ['P', 'text-fg'],
    L: ['L', 'text-recta'],
    R: ['R', 'text-rotor'],
    T: ['T', 'text-traslador'],
    M: ['M', 'text-fg'],
    angle: ['θ', 'text-rotor'],
    distance: ['d', 'text-traslador'],
};

const MOTOR_BLADES = [
    ['s', 'text-rotor'], ['e12', 'text-rotor'], ['e13', 'text-rotor'], ['e23', 'text-rotor'],
    ['e01', 'text-traslador'], ['e02', 'text-traslador'], ['e03', 'text-traslador'], ['e0123', 'text-traslador'],
];

const liveReadout = (key) => {
    if (key === 'motor8') {
        return `
          <div class="grid grid-cols-4 gap-2 font-mono text-xs" aria-label="Los 8 coeficientes del motor">
            ${MOTOR_BLADES.map(([blade, color], i) => `
              <div class="rounded-lg border border-edge bg-chip p-2 text-center">
                <div class="${color}">${blade}</div>
                <div data-motor-index="${i}" class="text-fg">0.000</div>
              </div>`).join('')}
          </div>`;
    }
    const [label, color] = LIVE_LABELS[key];
    return `<p><span class="${color}">${label}</span> = <span data-live="${key}" class="break-words text-fg"></span></p>`;
};

const storyStep = (step, index, total) => `
  <!-- Cada paso es alto (su scroll es la animación) y su tarjeta queda fija mientras dura -->
  <li class="story-step min-h-[110vh] pb-[10vh]">
    <article data-card class="sticky top-[calc(var(--header-h)+45vh+0.75rem)] w-full space-y-4 rounded-2xl border border-edge bg-panel/90 p-6 backdrop-blur-sm lg:top-[calc(var(--header-h)+15vh)]">
      <p class="font-mono text-xs text-subtle">${index + 1} / ${total}</p>
      <h3 class="text-2xl font-bold text-fg">${step.title}</h3>
      <div class="space-y-3 text-muted">${step.body}</div>
      <div class="space-y-1 rounded-xl border border-edge bg-chip p-3 font-mono text-xs" aria-live="off">
        ${step.live.map(liveReadout).join('')}
      </div>
    </article>
  </li>`;

/** @param {{ title: string, body: string, live: string[] }[]} steps */
const story = (steps) => `
  <section id="historia" class="w-full py-16">
    ${sectionTitle('Paso a paso', 'Cómo se mueve una figura con PGA', 'Baja despacio: cada paso anima la escena.')}
    <div class="mx-auto mt-12 grid w-full max-w-[1500px] gap-x-10 px-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <!-- Escena fija mientras se recorren los pasos. En celular queda arriba y las tarjetas pasan por debajo -->
      <div class="sticky top-[var(--header-h)] z-10 h-[45vh] bg-page py-3 lg:z-0 lg:h-[calc(100vh-var(--header-h))] lg:bg-transparent lg:py-6">
        <div id="story-canvas" role="img" aria-label="Escena 3D que acompaña la explicación"
          class="relative h-full overflow-hidden rounded-2xl border border-edge bg-viewer"></div>
      </div>
      <ol class="relative">
        ${steps.map((step, i) => storyStep(step, i, steps.length)).join('')}
      </ol>
    </div>
  </section>`;

const callToAction = `
  <section class="mx-auto w-full max-w-3xl space-y-8 px-4 py-24 text-center">
    ${sectionTitle('Ahora tú', 'Mueve tus propias figuras',
        'Elige figura, color, recta de rotación y traslación, y mira los valores de R, T y M en vivo.')}
    <div class="flex flex-wrap justify-center gap-3">
      <a href="${BASE}visualizer.html"
        class="rounded-xl bg-rotor px-6 py-3 font-semibold text-page transition-opacity hover:opacity-90">Abrir el visualizador</a>
      <a href="${BASE}laboratorio.html"
        class="rounded-xl border border-edge px-6 py-3 font-semibold text-fg transition-colors hover:bg-chip">Medir el rendimiento</a>
    </div>
  </section>`;

// ---------- Tecnologías y desarrolladores ----------

const TOOLS = [
    { name: 'Ganja.js', role: 'Álgebra de Clifford' },
    { name: 'Three.js', role: 'Render 3D y modelos .glb' },
    { name: 'WebGL · GLSL', role: 'Shaders en la GPU' },
    { name: 'Blender', role: 'Modelado de figuras' },
    { name: 'Vite', role: 'Servidor y build' },
    { name: 'Tailwind CSS', role: 'Estilos' },
    { name: 'Node.js · npm', role: 'Dependencias y pruebas' },
    { name: 'GitHub', role: 'Control de versiones' },
];

const tools = `
  <section id="tecnologias" class="mx-auto w-full max-w-5xl space-y-14 px-4 py-24">
    ${sectionTitle('Herramientas', 'Tecnologías')}
    <ul class="flex flex-wrap items-center justify-center gap-10">
      ${TOOLS.map(({ name, role }) => `
        <li class="card flex-col gap-2 p-4 text-center">
          <span class="text-lg font-bold text-fg">${name}</span>
          <span class="text-sm text-subtle">${role}</span>
        </li>`).join('')}
    </ul>
  </section>`;

const DEVELOPERS = ['Martin Pineda', 'David Beltrán'];

const developers = `
  <section id="desarrolladores" class="mx-auto w-full max-w-3xl space-y-10 px-4 pb-24 pt-8">
    ${sectionTitle('Equipo', 'Desarrolladores')}
    <ul class="flex flex-wrap justify-center gap-4">
      ${DEVELOPERS.map((name) => `
        <li class="rounded-2xl border border-edge bg-panel px-8 py-5 text-center">
          <p class="font-semibold text-fg">${name}</p>
          <p class="text-sm text-subtle">Universidad de los Llanos</p>
        </li>`).join('')}
    </ul>
  </section>`;

/** @param {{ title: string, body: string, live: string[] }[]} steps Pasos de la historia. */
export const homePage = (steps) => `
  <main id="main">
    ${hero}
    ${about}
    ${story(steps)}
    ${callToAction}
    ${tools}
    ${developers}
  </main>`;
