// Página del visualizador: el visor 3D a pantalla casi completa y el panel de controles.

// En pantallas grandes el visor y el panel ocupan todo el alto disponible bajo el encabezado
const VIEWER_HEIGHT = 'lg:h-[calc(100vh-9.5rem)] lg:min-h-[560px]';

export const FORMULAS = `
  <div class="flex flex-wrap gap-2 font-mono text-sm" aria-label="Fórmulas principales">
    <span class="rounded-lg border border-edge bg-chip px-3 py-1.5 text-fg">X′ = M X M̃</span>
    <span class="rounded-lg border border-edge bg-chip px-3 py-1.5 text-fg">M = <span class="text-traslador">T</span> · <span class="text-rotor">R</span></span>
    <span class="rounded-lg border border-edge bg-chip px-3 py-1.5 text-fg"><span class="text-rotor">R</span> = e<sup>−θ/2 <span class="text-recta">L</span></sup></span>
  </div>`;

const kbd = (key) => `<kbd class="rounded border border-edge bg-chip px-1.5 font-mono text-[11px] text-fg">${key}</kbd>`;

// Ayuda sobre el visor; pointer-events-none para que no bloquee el ratón. Oculta en celulares (sin teclado)
const VIEWER_HELP = `
  <div class="pointer-events-none absolute bottom-3 left-3 right-3 hidden md:flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-edge bg-panel/80 px-3 py-2 text-xs text-muted backdrop-blur-sm">
    <span>Arrastrar: girar</span>
    <span>Rueda: zoom</span>
    <span>Clic derecho: desplazar</span>
    <span>Clic en el visor y ${kbd('W')}${kbd('A')}${kbd('S')}${kbd('D')}: moverse</span>
    <span>${kbd('Q')}${kbd('E')}: bajar / subir</span>
    <span>${kbd('Shift')}: rápido</span>
    <span>${kbd('R')}: vista inicial</span>
  </div>`;

export const visualizerPage = () => `
  <main id="main" class="mx-auto w-full max-w-[1600px] px-4 pb-8">
    <div class="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-2xl font-bold text-fg">Visualizador</h1>
        <p class="text-sm text-subtle">Elige figura, color, recta de rotación y traslación: la CPU calcula el motor y la GPU lo aplica.</p>
      </div>
      ${FORMULAS}
    </div>
    <section aria-label="Visualizador 3D" class="flex flex-col gap-4 lg:flex-row">
      <div id="canvas-container" class="relative min-w-0 flex-1 h-[65vh] min-h-[420px] ${VIEWER_HEIGHT} rounded-2xl border border-edge bg-viewer overflow-hidden focus-within:border-rotor/60">
        ${VIEWER_HELP}
      </div>
      <aside id="controls-container" aria-label="Controles"
        class="lg:w-96 shrink-0 ${VIEWER_HEIGHT} lg:overflow-y-auto rounded-2xl border border-edge bg-panel p-5 text-muted"></aside>
    </section>
  </main>`;
