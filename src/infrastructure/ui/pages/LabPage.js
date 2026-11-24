// Página del laboratorio de rendimiento: matrices vs motores PGA.

const VIEWER_HEIGHT = 'lg:h-[calc(100vh-9.5rem)] lg:min-h-[560px]';

export const COUNTS = [1_000, 10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
export const ROUNDS = [1, 3, 5];

/** Descripción de cada método para el panel y la tabla (en el orden en que se muestran). */
export const METHOD_INFO = {
    matrix: {
        letter: 'A', name: 'Matriz 4×4 (CPU)', group: 'CPU',
        detail: 'La CPU calcula una matriz 4×4 por figura: 16 números (64 B) por figura.',
    },
    'matrix-3x4': {
        letter: 'E', name: 'Matriz 3×4 (CPU)', group: 'CPU',
        detail: 'La misma matriz sin la fila (0, 0, 0, 1), que nunca cambia: 12 números (48 B). La versión compacta habitual.',
    },
    'cpu-motor': {
        letter: 'B', name: 'Motor PGA (CPU)', group: 'CPU',
        detail: 'La CPU calcula un motor por figura: 8 números (32 B) por figura.',
    },
    'gpu-matrix': {
        letter: 'D', name: 'Matriz (GPU)', group: 'GPU',
        detail: 'La GPU construye la matriz de cada figura a partir del tiempo; la CPU solo envía 1 número.',
    },
    'gpu-motor': {
        letter: 'C', name: 'Motor PGA (GPU)', group: 'GPU',
        detail: 'La GPU construye el motor de cada figura a partir del tiempo; la CPU solo envía 1 número.',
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

const methodOption = ([id, { letter, name, detail }]) => `
  <label class="flex cursor-pointer gap-3 rounded-xl border border-edge p-3 transition-colors hover:bg-chip has-[:checked]:border-rotor has-[:checked]:bg-chip">
    <input type="radio" name="method" value="${id}" class="mt-1 accent-sky-500">
    <span>
      <span class="block font-semibold text-fg">${letter}. ${name}</span>
      <span class="block text-xs text-subtle">${detail}</span>
    </span>
  </label>`;

/** @param {{ id: string, name: string }[]} figures */
const panel = (figures) => {
    const entries = Object.entries(METHOD_INFO);
    const group = (g) => entries.filter(([, info]) => info.group === g).map(methodOption).join('');
    return `
  <h2 class="mb-4 text-lg font-bold text-fg">Laboratorio</h2>

  <fieldset class="mb-5 space-y-2">
    ${fieldTitle('Método')}
    <p class="text-xs font-semibold text-subtle">Calcula la CPU</p>
    <div class="space-y-2" role="radiogroup" aria-label="Métodos que calcula la CPU">${group('CPU')}</div>
    <p class="pt-2 text-xs font-semibold text-subtle">Calcula la GPU</p>
    <div class="space-y-2" role="radiogroup" aria-label="Métodos que calcula la GPU">${group('GPU')}</div>
  </fieldset>

  <fieldset class="mb-5 space-y-3">
    ${fieldTitle('Escena')}
    ${select('count', 'Cantidad de figuras', COUNTS.map((n) => ({ value: n, text: n.toLocaleString('es-CO') })))}
    ${select('figure', 'Figura', figures.map(({ id, name }) => ({ value: id, text: name })))}
    <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-edge p-3 hover:bg-chip">
      <input type="checkbox" data-input="recompute" class="mt-1 accent-sky-500" checked>
      <span>
        <span class="block text-sm font-semibold text-fg">Recalcular cada frame</span>
        <span class="block text-xs text-subtle">Apágalo para medir <strong>solo el envío de datos</strong>: las
        transformaciones se calculan una vez y se reenvían en cada frame, como si llegaran de un motor de física
        o de la red. Ahí se nota el tamaño de cada representación.</span>
      </span>
    </label>
  </fieldset>

  <fieldset class="mb-5">
    ${fieldTitle('En vivo')}
    <div class="grid grid-cols-2 gap-2">
      ${stat('fps', 'FPS')}
      ${stat('frameMs', 'ms por frame')}
      ${stat('cpuMs', 'ms de CPU (cálculo)')}
      ${stat('bytes', 'Datos a la GPU / frame')}
    </div>
    <p class="mt-2 text-xs text-subtle">
      <span data-stat="throughput">—</span> enviados a la GPU · <span data-stat="triangles">—</span> triángulos
    </p>
  </fieldset>

  <fieldset class="mb-5 space-y-3">
    ${fieldTitle('Medición')}
    ${select('rounds', 'Rondas (el orden de los métodos cambia en cada una)', ROUNDS.map((n) => ({ value: n, text: n === 1 ? '1 ronda' : `${n} rondas` })))}
    <button type="button" data-action="measure"
      class="w-full rounded-lg bg-rotor py-2.5 text-sm font-semibold text-page transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60">
      Medir todos los métodos
    </button>
    <p data-estimate class="text-xs text-subtle"></p>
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
};

export const EMPTY_RESULTS = '<tr><td colspan="9" class="py-6 text-center font-sans text-subtle">Aún no hay mediciones. Pulsa "Medir todos los métodos".</td></tr>';

const results = `
  <section aria-labelledby="results-title" class="mt-6 rounded-2xl border border-edge bg-panel p-5">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="results-title" class="text-lg font-bold text-fg">Resultados</h2>
        <p class="text-xs text-subtle">Con varias rondas se muestra el promedio ± la desviación estándar. En cada grupo se resalta el mejor.</p>
      </div>
      <div class="flex flex-wrap gap-2 text-sm">
        <button type="button" data-action="copy" class="rounded-lg border border-edge px-3 py-1.5 font-semibold text-fg hover:bg-chip">Copiar CSV</button>
        <button type="button" data-action="download" class="rounded-lg border border-edge px-3 py-1.5 font-semibold text-fg hover:bg-chip">Descargar CSV</button>
        <button type="button" data-action="clear" class="rounded-lg border border-edge px-3 py-1.5 font-semibold text-muted hover:bg-chip">Borrar</button>
      </div>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[900px] text-left text-sm">
        <thead class="text-xs uppercase tracking-wide text-subtle">
          <tr class="border-b border-edge">
            <th class="py-2 pr-3 font-semibold">Método</th>
            <th class="py-2 pr-3 font-semibold">Modo</th>
            <th class="py-2 pr-3 font-semibold">Escena</th>
            <th class="py-2 pr-3 text-right font-semibold">FPS <span class="font-normal text-subtle">(mediana)</span></th>
            <th class="py-2 pr-3 text-right font-semibold">ms / frame</th>
            <th class="py-2 pr-3 text-right font-semibold">Peor frame (p95)</th>
            <th class="py-2 pr-3 text-right font-semibold">ms de CPU</th>
            <th class="py-2 pr-3 text-right font-semibold">Datos / frame</th>
            <th class="py-2 text-right font-semibold">Envío a la GPU</th>
          </tr>
        </thead>
        <tbody data-results class="font-mono text-fg">${EMPTY_RESULTS}</tbody>
      </table>
    </div>
  </section>`;

const card = (title, body) => `
  <article class="rounded-2xl border border-edge bg-panel p-5">
    <h3 class="mb-2 font-semibold text-fg">${title}</h3>
    <p class="text-sm text-muted">${body}</p>
  </article>`;

const explanation = `
  <section class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
    ${card('Qué se compara', `Todos los métodos mueven las figuras exactamente igual, con el mismo material. Se comparan
      cambiando una sola cosa a la vez: <strong class="text-fg">en la CPU</strong> matriz 4×4 (A), matriz 3×4 (E) y motor (B);
      <strong class="text-fg">en la GPU</strong> matriz (D) y motor (C).`)}
    ${card('Qué esperar', `Calcular en la GPU es mucho más rápido que en la CPU, sea con matrices o con motores. En la GPU,
      motor y matriz cuestan casi lo mismo. La ventaja medible del motor es su <strong class="text-fg">tamaño</strong>: se
      nota cuando el cuello de botella es mover datos.`)}
    ${card('Solo transferencia', `Con "Recalcular cada frame" apagado, la CPU no calcula: solo reenvía los datos. Si mover
      datos es lo que limita, el orden esperado es B (32 B) más rápido que E (48 B), y E más rápido que A (64 B). C y D sirven
      de referencia: es lo que cuesta solo dibujar. Para que dibujar pese poco, usa icosaedros y muchas figuras.`)}
    ${card('Cómo medir bien', `Ventana visible y sin mover la cámara. Usa 3 o 5 rondas: el orden de los métodos cambia en
      cada una y se promedia, para que el calentamiento del equipo no favorezca a nadie. En portátiles, con el cargador
      conectado. Los FPS no pasan de la frecuencia de la pantalla: si todos llegan al tope, sube la cantidad.`)}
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
          <span data-overlay="method"></span> · <span data-overlay="mode"></span> · <span data-stat="fps">—</span> FPS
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
