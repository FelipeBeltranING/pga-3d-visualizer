// Página de experimentos: ventajas de PGA que se pueden ver y medir.
import { PRECISIONS } from '../../../core/experiments/drift.js';

export const DRIFT_STEPS = [1_000, 10_000, 100_000, 1_000_000];

const tile = (key, label, colorVar) => `
  <div class="rounded-xl border border-edge bg-chip p-3">
    <div class="flex items-center gap-2 text-[11px] uppercase tracking-wide text-subtle">
      <span class="inline-block h-2 w-2 rounded-full" style="background:var(${colorVar})" aria-hidden="true"></span>${label}
    </div>
    <div data-tile="${key}" class="mt-1 font-mono text-2xl text-fg">—</div>
  </div>`;

const slider = (name, label, min, max, value) => `
  <label class="block space-y-1 text-sm">
    <span class="flex justify-between"><span>${label}</span><output data-output="${name}" class="font-mono text-fg">${value}°</output></span>
    <input type="range" data-input="${name}" min="${min}" max="${max}" step="1" value="${value}" class="w-full cursor-pointer accent-sky-500">
  </label>`;

const select = (name, label, options) => `
  <label class="block space-y-1 text-sm">
    <span>${label}</span>
    <select data-input="${name}" class="w-full cursor-pointer rounded-lg border border-edge bg-chip px-3 py-2 text-sm text-fg">
      ${options.map(({ value, text, selected }) => `<option value="${value}" ${selected ? 'selected' : ''} class="bg-page">${text}</option>`).join('')}
    </select>
  </label>`;

const sceneLabels = (left, right) => `
  <div class="pointer-events-none absolute inset-x-3 top-3 flex justify-between gap-2 text-xs">
    <span class="flex items-center gap-2 rounded-lg border border-edge bg-panel/80 px-3 py-1.5 text-fg backdrop-blur-sm">
      <span class="inline-block h-2 w-2 rounded-full" style="background:var(--series-matrix)"></span>${left}</span>
    <span class="flex items-center gap-2 rounded-lg border border-edge bg-panel/80 px-3 py-1.5 text-fg backdrop-blur-sm">
      <span class="inline-block h-2 w-2 rounded-full" style="background:var(--series-pga)"></span>${right}</span>
  </div>`;

const note = (title, html) => `
  <div class="rounded-xl border border-edge bg-chip p-4 text-sm text-muted">
    <p class="mb-1 font-semibold text-fg">${title}</p>${html}
  </div>`;

const twistExperiment = `
  <section id="torsion" aria-labelledby="torsion-title" class="space-y-6">
    <header class="max-w-3xl space-y-2">
      <p class="text-xs font-semibold uppercase tracking-[0.2em] text-rotor">Experimento 1</p>
      <h2 id="torsion-title" class="text-2xl font-bold text-fg">Torsión al doblar: la malla no colapsa</h2>
      <p class="text-muted">Así se animan los personajes de un videojuego: cada vértice de un brazo mezcla el movimiento de
      dos huesos. Si se mezclan <strong class="text-fg">matrices</strong>, al torcer la muñeca la malla se aplasta como el
      envoltorio de un caramelo. Si se mezclan <strong class="text-fg">motores PGA</strong>, la mezcla sigue siendo un
      movimiento rígido y la malla conserva su grosor.</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div id="twist-canvas" class="relative h-[420px] overflow-hidden rounded-2xl border border-edge bg-viewer">
        ${sceneLabels('Matrices (mezcla lineal)', 'Motores PGA')}
      </div>
      <div class="space-y-4 rounded-2xl border border-edge bg-panel p-5">
        ${slider('twist', 'Torsión del hueso de arriba', 0, 180, 150)}
        ${slider('bend', 'Flexión del hueso de arriba', -90, 90, 0)}
        <label class="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" data-input="animate-twist" class="accent-sky-500"> Animar la torsión
        </label>
        <div class="grid grid-cols-2 gap-2">
          ${tile('volume-matrix', 'Volumen · matrices', '--series-matrix')}
          ${tile('volume-pga', 'Volumen · PGA', '--series-pga')}
          ${tile('radius-matrix', 'Grosor en el centro · matrices', '--series-matrix')}
          ${tile('radius-pga', 'Grosor en el centro · PGA', '--series-pga')}
        </div>
      </div>
    </div>

    <div class="rounded-2xl border border-edge bg-panel p-5">
      <h3 class="mb-3 font-semibold text-fg">Volumen conservado según la torsión</h3>
      <div data-chart="volume"></div>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      ${note('Por qué pasa', `<p>Promediar dos matrices de rotación no da una rotación. Con 180° de torsión, a media altura
        el promedio de la identidad y del giro es la matriz nula: todos los puntos del anillo caen al eje. Promediar
        motores y normalizar siempre da otro motor, es decir, un giro sin escala ni cizalla.</p>`)}
      ${note('Con honestidad', `<p>Es la misma idea que los <em>cuaterniones duales</em> que adoptó la industria de los
        videojuegos: el motor PGA es equivalente. Al doblar mucho, la mezcla de motores puede abultar un poco la
        articulación; mueve la flexión para verlo. Aun así, el volumen se mantiene cerca del 100 %.</p>`)}
    </div>
  </section>`;

const driftExperiment = `
  <section id="error" aria-labelledby="error-title" class="space-y-6">
    <header class="max-w-3xl space-y-2">
      <p class="text-xs font-semibold uppercase tracking-[0.2em] text-rotor">Experimento 2</p>
      <h2 id="error-title" class="text-2xl font-bold text-fg">Error acumulado: el rotor no se deforma</h2>
      <p class="text-muted">Una animación o una simulación física compone pequeñas rotaciones miles de veces, y cada
      operación se redondea. Una <strong class="text-fg">matriz</strong> (9 números) acumula error de dos tipos:
      escala y <strong class="text-fg">cizalla</strong>, que deforma la figura. Un <strong class="text-fg">rotor
      PGA</strong> (4 números) solo puede acumular escala uniforme: la cizalla es cero por construcción.</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div id="drift-canvas" class="relative h-[360px] overflow-hidden rounded-2xl border border-edge bg-viewer">
        ${sceneLabels('Matriz acumulada', 'Rotor acumulado')}
        <p class="pointer-events-none absolute inset-x-3 bottom-3 text-center text-xs text-subtle">Se quita la escala uniforme de ambos para comparar solo la forma.</p>
      </div>
      <div class="space-y-4 rounded-2xl border border-edge bg-panel p-5">
        ${select('precision', 'Precisión de los números', PRECISIONS.map((p) => ({ value: p.bits, text: p.name, selected: p.bits === 7 })))}
        ${select('steps', 'Rotaciones compuestas (de 0.5° cada una)', DRIFT_STEPS.map((n) => ({ value: n, text: n.toLocaleString('es-CO'), selected: n === 100_000 })))}
        <button type="button" data-action="simulate"
          class="w-full rounded-lg bg-rotor py-2.5 text-sm font-semibold text-page transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60">Simular</button>
        <p data-drift-status class="min-h-5 text-xs text-subtle" role="status" aria-live="polite"></p>
        <div class="grid grid-cols-2 gap-2">
          ${tile('shear-matrix', 'Cizalla · matriz', '--series-matrix')}
          ${tile('shear-pga', 'Cizalla · rotor', '--series-pga')}
          ${tile('scale-matrix', 'Error de escala · matriz', '--series-matrix')}
          ${tile('scale-pga', 'Error de escala · rotor', '--series-pga')}
        </div>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <div class="rounded-2xl border border-edge bg-panel p-5">
        <h3 class="mb-3 font-semibold text-fg">Cizalla acumulada (cuánto se deforma la figura)</h3>
        <div data-chart="shear"></div>
      </div>
      <div class="rounded-2xl border border-edge bg-panel p-5">
        <h3 class="mb-3 font-semibold text-fg">Error de orientación (comparado con el cálculo exacto)</h3>
        <div data-chart="orientation"></div>
      </div>
    </div>

    <div class="rounded-2xl border border-edge bg-panel p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="font-semibold text-fg">Costo de corregir el error</h3>
          <p class="text-sm text-muted">Ortonormalizar una matriz (Gram-Schmidt) contra normalizar un rotor, un millón de veces,
          ambos escritos sin crear objetos.</p>
        </div>
        <button type="button" data-action="cost"
          class="rounded-lg border border-edge px-4 py-2 text-sm font-semibold text-fg hover:bg-chip disabled:cursor-wait disabled:opacity-60">Medir en mi equipo</button>
      </div>
      <div class="mt-4 grid grid-cols-3 gap-2">
        ${tile('cost-matrix', 'Matriz (ms)', '--series-matrix')}
        ${tile('cost-pga', 'Rotor (ms)', '--series-pga')}
        <div class="rounded-xl border border-edge bg-chip p-3">
          <div class="text-[11px] uppercase tracking-wide text-subtle">El rotor es</div>
          <div data-tile="cost-ratio" class="mt-1 font-mono text-2xl text-fg">—</div>
        </div>
      </div>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      ${note('Lo que sí demuestra', `<p>Con cualquier precisión, la matriz acumula cizalla y el rotor no (cero exacto). El
        error del rotor es siempre una escala uniforme: inofensiva para la forma y se corrige con una sola raíz cuadrada.
        Corregirlo es algo más barato que ortonormalizar una matriz (entre 1.2 y 1.8 veces en nuestras pruebas; mídelo en
        tu equipo) y ocupa 4 números en vez de 9.</p>`)}
      ${note('Lo que no demuestra', `<p>El rotor <strong class="text-fg">no</strong> es más preciso en todo: su error de escala y
        de orientación puede ser igual o mayor que el de la matriz (mira las gráficas en float32). La ventaja no es tener
        menos error, sino que el error sea de un solo tipo, fácil de detectar y barato de corregir.</p>`)}
    </div>
  </section>`;

export const experimentsPage = () => `
  <main id="main" class="mx-auto w-full max-w-[1400px] space-y-16 px-4 pb-16">
    <div class="pt-6">
      <h1 class="text-3xl font-bold text-fg">Experimentos: ventajas de PGA</h1>
      <p class="mt-2 max-w-3xl text-muted">En velocidad pura, PGA y las matrices empatan (lo muestra el laboratorio). Estas
      son ventajas de otro tipo, que se pueden ver y medir: lo que pasa con la forma de los objetos.</p>
    </div>
    ${twistExperiment}
    ${driftExperiment}
  </main>`;
