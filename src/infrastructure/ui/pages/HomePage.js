// Página de inicio: portada, sobre el proyecto, la historia contada con scroll,
// tecnologías y desarrolladores.
import { LOGO } from '../SiteHeader.js';
import { FORMULAS } from './VisualizerPage.js';
import { BRAND_PATHS } from '../brandIcons.js';
import { t, fill, pageHref } from '../../../i18n/index.js';

const sectionTitle = (title, text = '') => `
  <div class="max-w-4xl space-y-6">
    <h2 class="text-head text-fg">${title}</h2>
    ${text ? `<p class="max-w-2xl text-lead text-muted">${text}</p>` : ''}
  </div>`;

// ---------- Portada ----------

const hero = `
  <section class="frame flex min-h-[calc(100svh-var(--header-h))] flex-col items-center justify-center gap-10 py-16 text-center">
    <div class="[&>svg]:h-20 [&>svg]:w-20">${LOGO}</div>
    <div class="space-y-8">
      <h1 class="mx-auto max-w-[12ch] text-display text-fg [text-wrap:balance]">3D Geometric Visualizer</h1>
      <p class="mx-auto max-w-2xl text-lg text-muted md:text-2xl md:leading-snug">${t.home.heroText}</p>
    </div>
    <div class="flex justify-center">${FORMULAS}</div>
    <div class="flex flex-wrap justify-center gap-3">
      <a href="${pageHref('visualizer')}" class="button">${t.home.openVisualizer}</a>
      <a href="#historia" class="button button-quiet">${t.home.howItWorks}</a>
    </div>
  </section>`;

// ---------- Sobre el proyecto ----------

const AUDIENCES = t.home.audiences;

const about = `
  <section id="sobre" class="frame space-y-14 py-24 md:py-40">
    ${sectionTitle(t.home.aboutTitle, t.home.aboutText)}
    <ul class="grid gap-10 md:grid-cols-3 md:gap-6">
      ${AUDIENCES.map(({ title, text }) => `
        <li class="space-y-3">
          <h3 class="text-2xl text-fg">${title}</h3>
          <p class="max-w-[38ch] text-muted">${text}</p>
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
    ['s', 'text-rotor'], ['e23', 'text-rotor'], ['e31', 'text-rotor'], ['e12', 'text-rotor'],
    ['e01', 'text-traslador'], ['e02', 'text-traslador'], ['e03', 'text-traslador'], ['e0123', 'text-traslador'],
];

const liveReadout = (key) => {
    if (key === 'motor8') {
        return `
          <div class="grid grid-cols-4 gap-1 tabular-nums text-xs" aria-label="${t.story.motorCells}">
            ${MOTOR_BLADES.map(([blade, color], i) => `
              <div class="bg-page p-2 text-center transition-opacity duration-300">
                <div class="${color}">${blade}</div>
                <div data-motor-index="${i}" class="text-fg">0.000</div>
              </div>`).join('')}
          </div>`;
    }
    const [label, color] = LIVE_LABELS[key];
    return `<p><span class="${color}">${label}</span> = <span data-live="${key}" class="break-words text-fg"></span></p>`;
};

const storyStep = (step) => `
  <!-- Cada paso es alto (su scroll es la animación) y su tarjeta queda fija mientras dura -->
  <li class="story-step min-h-[110vh] lg:pb-[10vh]">
    <!-- En celular la tarjeta va por encima de la escena: ningún texto queda tapado -->
    <article data-card class="sticky top-[calc(var(--header-h)+45vh+0.75rem)] z-20 w-full space-y-4 bg-panel p-6 md:p-8 lg:top-[calc(var(--header-h)+15vh)] lg:z-auto">
      <h3 class="text-3xl leading-tight text-fg">${step.title}</h3>
      <div class="space-y-3 text-muted">${step.body}</div>
      <div class="space-y-1 bg-chip p-3 tabular-nums text-sm" aria-live="off">
        ${step.live.map(liveReadout).join('')}
      </div>
    </article>
  </li>`;

/** @param {{ title: string, body: string, live: string[] }[]} steps */
const story = (steps) => `
  <section id="historia" class="w-full py-16">
    <div class="frame">${sectionTitle(t.story.title, t.story.hint)}</div>
    <div class="frame mt-12 grid gap-x-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <!-- Escena fija mientras se recorren los pasos. En celular queda arriba y las tarjetas pasan por debajo -->
      <div class="sticky top-[var(--header-h)] z-10 h-[45vh] bg-page py-3 lg:z-0 lg:h-[calc(100vh-var(--header-h))] lg:bg-transparent lg:py-6">
        <div id="story-canvas" role="img" aria-label="${t.story.canvas}"
          class="relative h-full overflow-hidden bg-stage">
          <!-- Avance de la historia: se llena con el scroll -->
          <div aria-hidden="true" class="absolute inset-x-0 top-0 z-10 h-1.5">
            <div data-story-progress class="h-full origin-left bg-fg dark:bg-accent" style="transform: scaleX(0)"></div>
          </div>
        </div>
      </div>
      <!-- El espacio de abajo deja la escena fija hasta que termina el último paso -->
      <ol class="relative pb-[40vh]">
        ${steps.map(storyStep).join('')}
      </ol>
    </div>
  </section>`;

const callToAction = `
  <section class="frame grid items-end gap-10 py-24 md:py-40 lg:grid-cols-[minmax(0,1fr)_auto]">
    ${sectionTitle(t.home.ctaTitle, t.home.ctaText)}
    <div class="flex flex-wrap gap-3">
      <a href="${pageHref('visualizer')}" class="button">${t.home.openVisualizer}</a>
      <a href="${pageHref('lab')}" class="button button-quiet">${t.home.measure}</a>
    </div>
  </section>`;

// ---------- Tecnologías y desarrolladores ----------

const brandIcon = (name, size = 'h-6 w-6') => `
  <svg viewBox="0 0 24 24" class="${size}" fill="currentColor" aria-hidden="true"><path d="${BRAND_PATHS[name]}"/></svg>`;

// chasles no tiene logo: se usa el símbolo del motor (gira y avanza a la vez)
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
        ...t.home.pipeline.blender, url: 'https://www.blender.org',
    },
    {
        name: 'Three.js', icon: brandIcon('three', 'h-10 w-10'), colors: ['var(--fg)'],
        ...t.home.pipeline.three, url: 'https://threejs.org',
    },
    {
        name: 'chasles', icon: motorIcon('h-10 w-10'), colors: ['var(--rotor)'],
        ...t.home.pipeline.chasles, url: 'https://felipebeltraning.github.io/chasles/',
    },
    {
        name: 'WebGL · GLSL', icon: brandIcon('webgl', 'h-10 w-10'), colors: ['#990000', '#ff6b6b'],
        ...t.home.pipeline.webgl, url: 'https://www.khronos.org/webgl/',
    },
];

const BEHIND = [
    { name: 'Vite', icon: 'vite', colors: ['#7c22ee', '#b07bff'], role: t.home.behind.vite, url: 'https://vite.dev' },
    { name: 'Tailwind CSS', icon: 'tailwind', colors: ['#0e7490', '#22d3ee'], role: t.home.behind.tailwind, url: 'https://tailwindcss.com' },
    { name: 'Node.js', icon: 'node', colors: ['#3f7f32', '#7cc36a'], role: t.home.behind.node, url: 'https://nodejs.org' },
    { name: 'GitHub Actions', icon: 'actions', colors: ['#0969da', '#58a6ff'], role: t.home.behind.actions, url: 'https://github.com/features/actions' },
    { name: 'Marked', icon: 'markdown', colors: ['var(--fg)'], role: t.home.behind.marked, url: 'https://marked.js.org' },
    { name: 'Mermaid', icon: 'mermaid', colors: ['#d6245a', '#ff6b93'], role: t.home.behind.mermaid, url: 'https://mermaid.js.org' },
];

const pipelineStep = (tool) => `
  <li class="group relative flex items-center gap-6 sm:flex-col sm:items-start sm:gap-5">
    <a href="${tool.url}" target="_blank" rel="noopener noreferrer" aria-label="${fill(t.home.officialSite, { name: tool.name })}"
      class="brand brand-tile relative z-10 flex h-20 w-20 shrink-0 items-center justify-center group-hover:-translate-y-1.5"
      ${brandStyle(...tool.colors)}>${tool.icon}</a>
    <div class="space-y-1.5">
      <h3 class="text-2xl text-fg">${tool.name}</h3>
      <p class="text-muted">${tool.does}</p>
      <p class="text-sm text-subtle">${tool.tag}</p>
    </div>
  </li>`;

const behindItem = (tool) => `
  <li>
    <a href="${tool.url}" target="_blank" rel="noopener noreferrer" title="${tool.role}"
      class="group flex items-center gap-2.5 bg-panel py-2.5 pl-3 pr-4 text-sm font-medium text-fg transition-colors hover:bg-chip">
      <span class="brand" ${brandStyle(...tool.colors)}>${brandIcon(tool.icon, 'h-5 w-5')}</span>
      ${tool.name}
      <span class="text-subtle transition-colors group-hover:text-fg">${externalIcon}</span>
    </a>
  </li>`;

const tools = `
  <section id="tecnologias" class="frame py-24 md:py-40">
    ${sectionTitle(t.home.toolsTitle, t.home.toolsText)}
    <ol class="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
      ${PIPELINE.map(pipelineStep).join('')}
    </ol>
    <div class="mt-24 space-y-6">
      <h3 class="text-2xl text-fg">${t.home.behindTitle}</h3>
      <ul class="flex flex-wrap gap-3">${BEHIND.map(behindItem).join('')}</ul>
    </div>
  </section>`;

// ---------- Proyecto hermano: la librería chasles ----------

const library = `
  <section id="libreria" class="frame pb-24 md:pb-40">
    <!-- Un campo del acento de chasles: el proyecto hermano con su propio color -->
    <div class="grid gap-10 bg-accent px-6 py-14 text-accent-ink md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-end md:px-14 md:py-20">
      <div class="space-y-6">
        <h2 class="text-head">${t.home.libraryTitle}</h2>
        <p class="max-w-[46ch] text-lg">${t.home.libraryText}</p>
      </div>
      <div class="space-y-6">
        <pre class="overflow-x-auto bg-[#232323] px-5 py-4 text-[#f3f3f3]"><code>npm install chasles</code></pre>
        <div class="flex flex-wrap gap-3">
          <a href="https://github.com/FelipeBeltranING/chasles" target="_blank" rel="noopener noreferrer"
            class="button bg-[#232323] text-[#f3f3f3]">${t.home.onGithub} ${externalIcon}</a>
          <a href="https://www.npmjs.com/package/chasles" target="_blank" rel="noopener noreferrer"
            class="button bg-[#ffffff] text-[#232323]">${t.home.onNpm} ${externalIcon}</a>
        </div>
      </div>
    </div>
  </section>`;

const DEVELOPERS = ['Martin Pineda', 'David Beltrán'];

const developers = `
  <section id="desarrolladores" class="frame pb-24 md:pb-32">
    <h2 class="text-head text-fg">${t.home.developers}</h2>
    <ul class="mt-10 grid gap-x-6 gap-y-2 md:grid-cols-2">
      ${DEVELOPERS.map((name) => `<li class="text-lead text-fg">${name}</li>`).join('')}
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
