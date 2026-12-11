// Página del laboratorio de rendimiento: matrices vs motores PGA.
import { t, fill, formatNumber } from '../../../i18n/index.js';

const VIEWER_HEIGHT = 'lg:h-[calc(100vh-9.5rem)] lg:min-h-[560px]';

export const COUNTS = [1_000, 10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
export const ROUNDS = [1, 3, 5];

/** Descripción de cada método para el panel y la tabla (en el orden en que se muestran). */
export const METHOD_INFO = Object.fromEntries(Object.entries({
    matrix: { letter: 'A', group: 'CPU' },
    'matrix-3x4': { letter: 'E', group: 'CPU' },
    'cpu-motor': { letter: 'B', group: 'CPU' },
    'gpu-matrix': { letter: 'D', group: 'GPU' },
    'gpu-motor': { letter: 'C', group: 'GPU' },
}).map(([id, info]) => [id, { ...info, ...t.lab.methods[id] }]));

const fieldTitle = (text) => `<legend class="mb-2 text-sm font-medium text-rotor">${text}</legend>`;

const select = (name, label, options) => `
  <label class="block space-y-1 text-sm">
    <span>${label}</span>
    <select data-input="${name}"
      class="w-full cursor-pointer rounded-lg bg-chip px-3 py-2 text-sm text-fg">
      ${options.map(({ value, text }) => `<option value="${value}" class="bg-page">${text}</option>`).join('')}
    </select>
  </label>`;

const stat = (key, label) => `
  <div class="rounded-lg bg-chip p-2">
    <div class="text-xs text-subtle">${label}</div>
    <div data-stat="${key}" class="tabular-nums text-base text-fg">—</div>
  </div>`;

const methodOption = ([id, { letter, name, detail }]) => `
  <label class="flex cursor-pointer gap-3 border-l-4 border-transparent bg-chip p-3 transition-colors has-[:checked]:border-fg">
    <input type="radio" name="method" value="${id}" class="mt-1 accent-[var(--fg)]">
    <span>
      <span class="block font-medium text-fg">${letter}. ${name}</span>
      <span class="block text-xs text-subtle">${detail}</span>
    </span>
  </label>`;

/** @param {{ id: string, name: string }[]} figures */
const panel = (figures) => {
    const entries = Object.entries(METHOD_INFO);
    const group = (g) => entries.filter(([, info]) => info.group === g).map(methodOption).join('');
    return `
  <h2 class="mb-4 text-lg font-medium text-fg">${t.lab.panelTitle}</h2>

  <fieldset class="mb-5 space-y-2">
    ${fieldTitle(t.lab.method)}
    <p class="text-xs font-medium text-subtle">${t.lab.cpuGroup}</p>
    <div class="space-y-2" role="radiogroup" aria-label="${t.lab.cpuGroupLabel}">${group('CPU')}</div>
    <p class="pt-2 text-xs font-medium text-subtle">${t.lab.gpuGroup}</p>
    <div class="space-y-2" role="radiogroup" aria-label="${t.lab.gpuGroupLabel}">${group('GPU')}</div>
  </fieldset>

  <fieldset class="mb-5 space-y-3">
    ${fieldTitle(t.lab.sceneTitle)}
    ${select('count', t.lab.count, COUNTS.map((n) => ({ value: n, text: formatNumber(n) })))}
    ${select('figure', t.lab.figure, figures.map(({ id, name }) => ({ value: id, text: name })))}
    <label class="flex cursor-pointer items-start gap-3 bg-chip p-3">
      <input type="checkbox" data-input="recompute" class="mt-1 accent-[var(--fg)]" checked>
      <span>
        <span class="block text-sm font-medium text-fg">${t.lab.recompute}</span>
        <span class="block text-xs text-subtle">${t.lab.recomputeHelp}</span>
      </span>
    </label>
  </fieldset>

  <fieldset class="mb-5">
    ${fieldTitle(t.lab.live)}
    <div class="grid grid-cols-2 gap-2">
      ${stat('fps', t.lab.fps)}
      ${stat('frameMs', t.lab.frameMs)}
      ${stat('cpuMs', t.lab.cpuMs)}
      ${stat('bytes', t.lab.bytes)}
    </div>
    <p class="mt-2 text-xs text-subtle">
      ${fill(t.lab.throughput, { throughput: '<span data-stat="throughput">—</span>', triangles: '<span data-stat="triangles">—</span>' })}
    </p>
  </fieldset>

  <fieldset class="mb-5 space-y-3">
    ${fieldTitle(t.lab.measurement)}
    ${select('rounds', t.lab.rounds, ROUNDS.map((n) => ({ value: n, text: n === 1 ? t.lab.oneRound : fill(t.lab.manyRounds, { n }) })))}
    <button type="button" data-action="measure"
      class="button button-small w-full">${t.lab.measureAll}</button>
    <p data-estimate class="text-xs text-subtle"></p>
    <p data-status class="min-h-5 text-xs text-subtle" role="status" aria-live="polite"></p>
  </fieldset>

  <fieldset class="text-xs text-subtle">
    ${fieldTitle(t.lab.device)}
    <dl class="space-y-1">
      <div><dt class="inline text-muted">${t.lab.gpu}</dt> <dd data-device="gpu" class="inline break-words"></dd></div>
      <div><dt class="inline text-muted">${t.lab.cpuThreads}</dt> <dd data-device="cpu" class="inline"></dd></div>
      <div><dt class="inline text-muted">${t.lab.resolution}</dt> <dd data-device="resolution" class="inline"></dd></div>
    </dl>
  </fieldset>`;
};

export const EMPTY_RESULTS = '<tr><td colspan="9" class="py-6 text-center font-sans text-subtle">${t.lab.empty}</td></tr>';

const results = `
  <section aria-labelledby="results-title" class="mt-6 rounded-2xl bg-panel p-5">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="results-title" class="text-lg font-medium text-fg">${t.lab.results}</h2>
        <p class="text-xs text-subtle">${t.lab.resultsHelp}</p>
      </div>
      <div class="flex flex-wrap gap-2 text-sm">
        <button type="button" data-action="copy" class="button button-quiet button-small">${t.lab.copy}</button>
        <button type="button" data-action="download" class="button button-quiet button-small">${t.lab.download}</button>
        <button type="button" data-action="clear" class="button button-quiet button-small">${t.lab.clear}</button>
      </div>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[900px] text-left text-sm">
        <thead class="text-xs text-subtle">
          <tr class="border-b border-edge">
            <th class="py-2 pr-3 font-medium">${t.lab.columns.method}</th>
            <th class="py-2 pr-3 font-medium">${t.lab.columns.mode}</th>
            <th class="py-2 pr-3 font-medium">${t.lab.columns.scene}</th>
            <th class="py-2 pr-3 text-right font-medium">${t.lab.columns.fps} <span class="font-normal text-subtle">${t.lab.columns.median}</span></th>
            <th class="py-2 pr-3 text-right font-medium">${t.lab.columns.frameMs}</th>
            <th class="py-2 pr-3 text-right font-medium">${t.lab.columns.p95}</th>
            <th class="py-2 pr-3 text-right font-medium">${t.lab.columns.cpuMs}</th>
            <th class="py-2 pr-3 text-right font-medium">${t.lab.columns.bytes}</th>
            <th class="py-2 text-right font-medium">${t.lab.columns.throughput}</th>
          </tr>
        </thead>
        <tbody data-results class="tabular-nums text-fg">${EMPTY_RESULTS}</tbody>
      </table>
    </div>
  </section>`;

const card = (title, body) => `
  <article class="rounded-2xl bg-panel p-5">
    <h3 class="mb-2 font-medium text-fg">${title}</h3>
    <p class="text-sm text-muted">${body}</p>
  </article>`;

const explanation = `
  <section class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
    ${t.lab.cards.map(({ title, body }) => card(title, body)).join('')}
  </section>`;

/** @param {{ id: string, name: string }[]} figures Figuras disponibles. */
export const labPage = (figures) => `
  <main id="main" class="frame pb-12">
    <div class="py-4">
      <h1 class="text-3xl leading-tight text-fg md:text-4xl">${t.lab.title}</h1>
      <p class="text-sm text-subtle">${t.lab.intro}</p>
    </div>
    <section aria-label="${t.lab.scene}" class="flex flex-col gap-4 lg:flex-row">
      <div id="lab-canvas" class="relative min-w-0 flex-1 h-[60vh] min-h-[400px] ${VIEWER_HEIGHT} overflow-hidden rounded-2xl bg-viewer">
        <div class="pointer-events-none absolute left-3 top-3 bg-page px-3 py-2 tabular-nums text-xs text-fg">
          <span data-overlay="method"></span> · <span data-overlay="mode"></span> · <span data-stat="fps">—</span> FPS
        </div>
      </div>
      <aside id="lab-panel" aria-label="${t.lab.panel}"
        class="shrink-0 overflow-y-auto rounded-2xl bg-panel p-5 text-muted lg:w-96 ${VIEWER_HEIGHT}">
        ${panel(figures)}
      </aside>
    </section>
    ${results}
    ${explanation}
  </main>`;
