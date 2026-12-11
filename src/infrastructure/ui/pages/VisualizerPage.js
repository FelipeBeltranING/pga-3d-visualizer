// Página del visualizador: el visor 3D a pantalla casi completa y el panel de controles.
import { t, fill } from '../../../i18n/index.js';

// En pantallas grandes el visor y el panel ocupan todo el alto disponible bajo el encabezado
const VIEWER_HEIGHT = 'lg:h-[calc(100vh-9.5rem)] lg:min-h-[560px]';

export const FORMULAS = `
  <div class="flex flex-wrap gap-2 tabular-nums text-sm" aria-label="${t.visualizer.formulas}">
    <span class="rounded-lg bg-chip px-3 py-1.5 text-fg">X′ = M X M̃</span>
    <span class="rounded-lg bg-chip px-3 py-1.5 text-fg">M = <span class="text-traslador">T</span> · <span class="text-rotor">R</span></span>
    <span class="rounded-lg bg-chip px-3 py-1.5 text-fg"><span class="text-rotor">R</span> = e<sup>−θ/2 <span class="text-recta">L</span></sup></span>
  </div>`;

const kbd = (key) => `<kbd class="rounded bg-chip px-1.5 tabular-nums text-xs text-fg">${key}</kbd>`;

// Ayuda sobre el visor; pointer-events-none para que no bloquee el ratón. Oculta en celulares (sin teclado)
const VIEWER_HELP = `
  <div class="pointer-events-none absolute bottom-3 left-3 right-3 hidden md:flex flex-wrap gap-x-4 gap-y-1 bg-page px-3 py-2 text-xs text-muted">
    <span>${t.visualizer.help.drag}</span>
    <span>${t.visualizer.help.wheel}</span>
    <span>${t.visualizer.help.rightClick}</span>
    <span>${fill(t.visualizer.help.move, { keys: kbd('W') + kbd('A') + kbd('S') + kbd('D') })}</span>
    <span>${fill(t.visualizer.help.upDown, { keys: kbd('Q') + kbd('E') })}</span>
    <span>${fill(t.visualizer.help.fast, { keys: kbd('Shift') })}</span>
    <span>${fill(t.visualizer.help.reset, { keys: kbd('R') })}</span>
  </div>`;

export const visualizerPage = () => `
  <main id="main" class="frame pb-8">
    <div class="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-3xl leading-tight text-fg md:text-4xl">${t.visualizer.title}</h1>
        <p class="text-sm text-subtle">${t.visualizer.intro}</p>
      </div>
      ${FORMULAS}
    </div>
    <section aria-label="${t.visualizer.section}" class="flex flex-col gap-4 lg:flex-row">
      <div id="canvas-container" class="relative min-w-0 flex-1 h-[65vh] min-h-[420px] ${VIEWER_HEIGHT} bg-viewer overflow-hidden focus-within:outline-3 focus-within:outline-fg">
        ${VIEWER_HELP}
      </div>
      <aside id="controls-container" aria-label="${t.visualizer.controls}"
        class="lg:w-96 shrink-0 ${VIEWER_HEIGHT} lg:overflow-y-auto rounded-2xl bg-panel p-5 text-muted"></aside>
    </section>
  </main>`;
