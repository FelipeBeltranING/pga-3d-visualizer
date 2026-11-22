// Página del laboratorio de rendimiento: matrices vs motores PGA.

const VIEWER_HEIGHT = 'lg:h-[calc(100vh-9.5rem)] lg:min-h-[560px]';

export const COUNTS = [1_000, 10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

/** Descripción de cada método para el panel y la tabla. */
export const METHOD_INFO = {
    matrix: {
        letter: 'A', name: 'Matrices (CPU)',
        detail: 'La CPU calcula una matriz 4×4 por figura en cada frame: 16 números por figura.',
    },
    'cpu-motor': {
        letter: 'B', name: 'Motores PGA (CPU)',
        detail: 'La CPU calcula un motor por figura en cada frame: 8 números por figura.',
    },
    'gpu-motor': {
        letter: 'C', name: 'Motores PGA (GPU)',
        detail: 'La GPU construye el motor de cada figura a partir del tiempo: la CPU solo envía 1 número.',
    },
    'gpu-matrix': {
        letter: 'D', name: 'Matrices (GPU)',
        detail: 'La GPU construye la matriz de cada figura a partir del tiempo. Es el control de C: mismo lugar, otra matemática.',
    },
};

const fieldTitle = (text) => `<legend class="mb-2 text-xs font-semibold uppercase tracking-wider text-rotor">${text}</legend>`;

const select = (name, label, options) => `
  <label class="block space-y-1 text-sm">
    <span>${label}</span>
    <select data-input="${name}"
      class="w-full cursor-pointer rounded-lg border border-edge bg-chip px-3 py-2 text-sm text-fg">
      ${options.map(({ value, text }) => `<option value="${value}" class="bg-page">${text}</option>`).join('')}
    </select>
  </label>`;

const stat = (key, label) => `
  <div class="rounded-lg border border-edge bg-chip p-2">
    <div class="text-[11px] uppercase tracking-wide text-subtle">${label}</div>
    <div data-stat="${key}" class="font-mono text-base text-fg">—</div>
  </div>`;

/** @param {{ id: string, name: string }[]} figures */
const panel = (figures) => `
  <h2 class="mb-4 text-lg font-bold text-fg">Laboratorio</h2>

  <fieldset class="mb-5">
    ${fieldTitle('Método')}
    <div class="space-y-2" role="radiogroup" aria-label="Método">
      ${Object.entries(METHOD_INFO).map(([id, { letter, name, detail }]) => `
        <label class="flex cursor-pointer gap-3 rounded-xl border border-edge p-3 transition-colors hover:bg-chip has-[:checked]:border-rotor has-[:checked]:bg-chip">
          <input type="radio" name="method" value="${id}" class="mt-1 accent-sky-500">
          <span>
            <span class="block font-semibold text-fg">${letter}. ${name}</span>
            <span class="block text-xs text-subtle">${detail}</span>
          </span>
        </label>`).join('')}
    </div>
  </fieldset>

  <fieldset class="mb-5 space-y-3">
    ${fieldTitle('Escena')}
    ${select('count', 'Cantidad de figuras', COUNTS.map((n) => ({ value: n, text: n.toLocaleString('es-CO') })))}
    ${select('figure', 'Figura', figures.map(({ id, name }) => ({ value: id, text: name })))}
  </fieldset>

  <fieldset class="mb-5">
    ${fieldTitle('En vivo')}
    <div class="grid grid-cols-2 gap-2">
      ${stat('fps', 'FPS')}
      ${stat('frameMs', 'ms por frame')}
      ${stat('cpuMs', 'ms de CPU (datos)')}
      ${stat('bytes', 'Datos a la GPU / frame')}
    </div>
    <p class="mt-2 text-xs text-subtle"><span data-stat="triangles">—</span> triángulos por frame</p>
  </fieldset>

  <fieldset class="mb-5 space-y-3">
    ${fieldTitle('Medición')}
    <button type="button" data-action="measure"
      class="w-full rounded-lg bg-rotor py-2.5 text-sm font-semibold text-page transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60">
      Medir los 4 métodos
    </button>
    <p data-status class="min-h-5 text-xs text-subtle" role="status" aria-live="polite"></p>
  </fieldset>

  <fieldset class="text-xs text-subtle">
    ${fieldTitle('Tu equipo')}
    <dl class="space-y-1">
      <div><dt class="inline text-muted">GPU:</dt> <dd data-device="gpu" class="inline break-words"></dd></div>
      <div><dt class="inline text-muted">Hilos de CPU:</dt> <dd data-device="cpu" class="inline"></dd></div>
      <div><dt class="inline text-muted">Resolución del visor:</dt> <dd data-device="resolution" class="inline"></dd></div>
    </dl>
  </fieldset>`;

const results = `
  <section aria-labelledby="results-title" class="mt-6 rounded-2xl border border-edge bg-panel p-5">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id="results-title" class="text-lg font-bold text-fg">Resultados</h2>
      <div class="flex flex-wrap gap-2 text-sm">
        <button type="button" data-action="copy" class="rounded-lg border border-edge px-3 py-1.5 font-semibold text-fg hover:bg-chip">Copiar CSV</button>
        <button type="button" data-action="download" class="rounded-lg border border-edge px-3 py-1.5 font-semibold text-fg hover:bg-chip">Descargar CSV</button>
        <button type="button" data-action="clear" class="rounded-lg border border-edge px-3 py-1.5 font-semibold text-muted hover:bg-chip">Borrar</button>
      </div>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[720px] text-left text-sm">
        <thead class="text-xs uppercase tracking-wide text-subtle">
          <tr class="border-b border-edge">
            <th class="py-2 pr-3 font-semibold">Método</th>
            <th class="py-2 pr-3 font-semibold">Figuras</th>
            <th class="py-2 pr-3 font-semibold">Triángulos</th>
            <th class="py-2 pr-3 text-right font-semibold">FPS</th>
            <th class="py-2 pr-3 text-right font-semibold">ms / frame</th>
            <th class="py-2 pr-3 text-right font-semibold">Peor frame (p95)</th>
            <th class="py-2 pr-3 text-right font-semibold">ms de CPU</th>
            <th class="py-2 text-right font-semibold">Datos / frame</th>
          </tr>
        </thead>
        <tbody data-results class="font-mono text-fg">
          <tr><td colspan="8" class="py-6 text-center font-sans text-subtle">Aún no hay mediciones. Pulsa "Medir los 4 métodos".</td></tr>
        </tbody>
      </table>
    </div>
  </section>`;

const explanation = `
  <section class="mt-6 grid gap-4 md:grid-cols-3">
    <article class="rounded-2xl border border-edge bg-panel p-5">
      <h3 class="mb-2 font-semibold text-fg">Qué se compara</h3>
      <p class="text-sm text-muted">Los cuatro métodos mueven las figuras exactamente igual (mismo eje, ángulo y
      oscilación) con el mismo material. Se comparan de a pares para cambiar una sola cosa a la vez:
      <strong class="text-fg">A contra B</strong> (matrices contra motores en la CPU) y
      <strong class="text-fg">D contra C</strong> (matrices contra motores en la GPU).</p>
    </article>
    <article class="rounded-2xl border border-edge bg-panel p-5">
      <h3 class="mb-2 font-semibold text-fg">Qué esperar</h3>
      <p class="text-sm text-muted">Con muchas figuras, C y D deberían superar con claridad a A y B: la CPU deja de
      calcular y casi no envía datos. Entre C y D la diferencia debería ser pequeña, porque en la GPU aplicar un motor
      o una matriz cuesta casi lo mismo. Así se separa cuánto aporta <em>usar la GPU</em> y cuánto aporta <em>PGA</em>.</p>
    </article>
    <article class="rounded-2xl border border-edge bg-panel p-5">
      <h3 class="mb-2 font-semibold text-fg">Cómo medir bien</h3>
      <p class="text-sm text-muted">Los FPS no pasan de la frecuencia de tu pantalla (60, 120, 144 Hz): si todos los
      métodos llegan al tope, sube la cantidad de figuras. Cierra otras pestañas, no muevas la cámara mientras
      mide, compara con el mismo tamaño de ventana y, en portátiles, mide con el cargador conectado.</p>
    </article>
  </section>`;

/** @param {{ id: string, name: string }[]} figures Figuras disponibles. */
export const labPage = (figures) => `
  <main id="main" class="mx-auto w-full max-w-[1600px] px-4 pb-12">
    <div class="py-4">
      <h1 class="text-2xl font-bold text-fg">Laboratorio de rendimiento</h1>
      <p class="text-sm text-subtle">Matrices contra motores PGA con miles de figuras moviéndose a la vez. Prueba hasta donde llega tu equipo.</p>
    </div>
    <section aria-label="Escena del laboratorio" class="flex flex-col gap-4 lg:flex-row">
      <div id="lab-canvas" class="relative min-w-0 flex-1 h-[60vh] min-h-[400px] ${VIEWER_HEIGHT} overflow-hidden rounded-2xl border border-edge bg-viewer">
        <div class="pointer-events-none absolute left-3 top-3 rounded-lg border border-edge bg-panel/80 px-3 py-2 font-mono text-xs text-fg backdrop-blur-sm">
          <span data-overlay="method"></span> · <span data-stat="fps">—</span> FPS
        </div>
      </div>
      <aside id="lab-panel" aria-label="Controles del laboratorio"
        class="shrink-0 overflow-y-auto rounded-2xl border border-edge bg-panel p-5 text-muted lg:w-96 ${VIEWER_HEIGHT}">
        ${panel(figures)}
      </aside>
    </section>
    ${results}
    ${explanation}
  </main>`;
