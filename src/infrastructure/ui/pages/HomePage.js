// Página de inicio: portada, sobre el proyecto, la historia contada con scroll,
// tecnologías y desarrolladores.
import { LOGO } from '../SiteHeader.js';
import { FORMULAS } from './VisualizerPage.js';
import { BRAND_PATHS } from '../brandIcons.js';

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

const brandIcon = (name, size = 'h-6 w-6') => `
  <svg viewBox="0 0 24 24" class="${size}" fill="currentColor" aria-hidden="true"><path d="${BRAND_PATHS[name]}"/></svg>`;

// Ganja.js no tiene logo: se usa el símbolo del motor (gira y avanza a la vez)
const motorIcon = (size) => `
  <svg viewBox="0 0 24 24" class="${size}" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4.5 11a7.5 7.5 0 0 1 13.4-4.6"/><path d="M18.5 2.5v4h-4"/><path d="M6 17h13"/><path d="M16 14l3 3-3 3"/>
  </svg>`;

const externalIcon = '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';

// Color de marca para tema claro y oscuro (se usa con la clase .brand de style.css)
const brandStyle = (light, dark = light) => `style="--brand: ${light}; --brand-dark: ${dark}"`;

// El recorrido de una figura, del modelo a la pantalla
const PIPELINE = [
    {
        name: 'Blender', icon: brandIcon('blender', 'h-10 w-10'), colors: ['#d46f06', '#f5922f'],
        does: 'Modela las figuras', tag: 'script de Python → .glb', url: 'https://www.blender.org',
    },
    {
        name: 'Three.js', icon: brandIcon('three', 'h-10 w-10'), colors: ['var(--fg)'],
        does: 'Las carga, ilumina y dibuja', tag: 'escena · cámara · luces', url: 'https://threejs.org',
    },
    {
        name: 'Ganja.js', icon: motorIcon('h-10 w-10'), colors: ['var(--rotor)'],
        does: 'Calcula el motor M = T·R', tag: 'CPU · 8 números', url: 'https://github.com/enkimute/ganja.js',
    },
    {
        name: 'WebGL · GLSL', icon: brandIcon('webgl', 'h-10 w-10'), colors: ['#990000', '#ff6b6b'],
        does: 'Mueve cada vértice con el motor', tag: 'GPU · en paralelo', url: 'https://www.khronos.org/webgl/',
    },
];

const BEHIND = [
    { name: 'Vite', icon: 'vite', colors: ['#7c22ee', '#b07bff'], role: 'Servidor de desarrollo y build', url: 'https://vite.dev' },
    { name: 'Tailwind CSS', icon: 'tailwind', colors: ['#0e7490', '#22d3ee'], role: 'Estilos y tema claro/oscuro', url: 'https://tailwindcss.com' },
    { name: 'Node.js', icon: 'node', colors: ['#3f7f32', '#7cc36a'], role: 'Dependencias y pruebas automáticas', url: 'https://nodejs.org' },
    { name: 'GitHub Actions', icon: 'actions', colors: ['#0969da', '#58a6ff'], role: 'Prueba cada PR y publica el sitio', url: 'https://github.com/features/actions' },
    { name: 'Marked', icon: 'markdown', colors: ['var(--fg)'], role: 'Documentación en Markdown', url: 'https://marked.js.org' },
    { name: 'Mermaid', icon: 'mermaid', colors: ['#d6245a', '#ff6b93'], role: 'Diagramas de arquitectura', url: 'https://mermaid.js.org' },
];

const pipelineStep = (tool, i) => `
  <li class="group relative flex items-center gap-6 lg:flex-col lg:gap-5 lg:text-center">
    <a href="${tool.url}" target="_blank" rel="noopener noreferrer" aria-label="${tool.name} (sitio oficial)"
      class="brand brand-tile relative z-10 flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-edge transition-transform duration-300 group-hover:-translate-y-1.5"
      ${brandStyle(...tool.colors)}>${tool.icon}</a>
    <div class="space-y-1.5">
      <p class="font-mono text-xs text-subtle">0${i + 1}</p>
      <h3 class="text-2xl font-bold tracking-tight text-fg">${tool.name}</h3>
      <p class="text-muted">${tool.does}</p>
      <p class="font-mono text-xs text-subtle">${tool.tag}</p>
    </div>
  </li>`;

const behindItem = (tool) => `
  <li>
    <a href="${tool.url}" target="_blank" rel="noopener noreferrer" title="${tool.role}"
      class="group flex items-center gap-2.5 rounded-full border border-edge bg-panel py-2 pl-3 pr-4 text-sm font-semibold text-fg transition-colors hover:border-fg/30">
      <span class="brand" ${brandStyle(...tool.colors)}>${brandIcon(tool.icon, 'h-5 w-5')}</span>
      ${tool.name}
      <span class="text-subtle transition-colors group-hover:text-fg">${externalIcon}</span>
    </a>
  </li>`;

const tools = `
  <section id="tecnologias" class="mx-auto w-full max-w-6xl px-4 py-24">
    ${sectionTitle('Tecnologías', 'Del modelo a la pantalla',
        'Cuatro herramientas, cuatro pasos: así llega una figura a moverse en tu navegador.')}
    <ol class="relative mx-auto mt-16 grid max-w-md gap-12 lg:max-w-none lg:grid-cols-4 lg:gap-6">
      <!-- Riel que une los pasos; el pulso recorre el camino de la figura -->
      <li aria-hidden="true" class="pointer-events-none absolute bottom-10 left-10 top-10 w-px bg-edge lg:bottom-auto lg:left-[12.5%] lg:right-[12.5%] lg:h-px lg:w-auto">
        <span class="pipeline-pulse"></span>
      </li>
      ${PIPELINE.map(pipelineStep).join('')}
    </ol>
    <div class="mt-20 space-y-5 text-center">
      <p class="text-xs font-semibold uppercase tracking-[0.25em] text-subtle">Detrás de escena</p>
      <ul class="flex flex-wrap justify-center gap-3">${BEHIND.map(behindItem).join('')}</ul>
    </div>
  </section>`;

// ---------- Proyecto hermano: la librería chasles ----------

const library = `
  <section id="libreria" class="mx-auto w-full max-w-3xl px-4 pb-16">
    <div class="space-y-5 rounded-3xl border border-edge bg-panel px-8 py-10 text-center">
      <p class="text-xs font-semibold uppercase tracking-[0.25em] text-rotor">Proyecto hermano</p>
      <h2 class="text-3xl font-bold text-fg">Usa la PGA en tus proyectos: <span class="font-mono">chasles</span></h2>
      <p class="text-lg text-muted">
        La librería que nació de este visualizador. Motores, puntos, rectas y planos en TypeScript,
        shaders GLSL y WGSL y un adaptador para Three.js, sin dependencias.
      </p>
      <p class="font-mono text-sm text-subtle">npm install chasles</p>
      <div class="flex flex-wrap justify-center gap-3">
        <a href="https://github.com/FelipeBeltranING/chasles" target="_blank" rel="noopener noreferrer"
          class="inline-flex items-center gap-2 rounded-xl bg-rotor px-6 py-3 font-semibold text-page transition-opacity hover:opacity-90">Ver en GitHub ${externalIcon}</a>
        <a href="https://www.npmjs.com/package/chasles" target="_blank" rel="noopener noreferrer"
          class="inline-flex items-center gap-2 rounded-xl border border-edge px-6 py-3 font-semibold text-fg transition-colors hover:bg-chip">Ver en npm ${externalIcon}</a>
      </div>
    </div>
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
    ${library}
    ${developers}
  </main>`;
