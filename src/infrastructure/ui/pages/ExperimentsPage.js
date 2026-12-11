// Página de experimentos: ventajas de PGA que se pueden ver y medir.
import { PRECISIONS } from '../../../core/experiments/drift.js';
import { t, formatNumber } from '../../../i18n/index.js';

const T = t.experiments.twist;
const D = t.experiments.drift;

export const DRIFT_STEPS = [1_000, 10_000, 100_000, 1_000_000];

const tile = (key, label, colorVar) => `
  <div class="rounded-xl bg-chip p-3">
    <div class="flex items-center gap-2 text-xs text-subtle">
      <span class="inline-block h-2 w-2 rounded-full" style="background:var(${colorVar})" aria-hidden="true"></span>${label}
    </div>
    <div data-tile="${key}" class="mt-1 tabular-nums text-2xl text-fg">—</div>
  </div>`;

const slider = (name, label, min, max, value) => `
  <label class="block space-y-1 text-sm">
    <span class="flex justify-between"><span>${label}</span><output data-output="${name}" class="tabular-nums text-fg">${value}°</output></span>
    <input type="range" data-input="${name}" min="${min}" max="${max}" step="1" value="${value}" class="w-full cursor-pointer accent-[var(--fg)]">
  </label>`;

const select = (name, label, options) => `
  <label class="block space-y-1 text-sm">
    <span>${label}</span>
    <select data-input="${name}" class="w-full cursor-pointer rounded-lg bg-chip px-3 py-2 text-sm text-fg">
      ${options.map(({ value, text, selected }) => `<option value="${value}" ${selected ? 'selected' : ''} class="bg-page">${text}</option>`).join('')}
    </select>
  </label>`;

const sceneLabels = (left, right) => `
  <div class="pointer-events-none absolute inset-x-3 top-3 flex justify-between gap-2 text-xs">
    <span class="flex items-center gap-2 bg-page px-3 py-1.5 text-fg">
      <span class="inline-block h-2 w-2 rounded-full" style="background:var(--series-matrix)"></span>${left}</span>
    <span class="flex items-center gap-2 bg-page px-3 py-1.5 text-fg">
      <span class="inline-block h-2 w-2 rounded-full" style="background:var(--series-pga)"></span>${right}</span>
  </div>`;

const note = (title, html) => `
  <div class="bg-panel p-5 text-sm text-muted">
    <p class="mb-1 font-medium text-fg">${title}</p>${html}
  </div>`;

const twistExperiment = `
  <section id="torsion" aria-labelledby="torsion-title" class="space-y-6">
    <header class="max-w-3xl space-y-4">
      <h2 id="torsion-title" class="text-3xl leading-tight text-fg md:text-4xl">${T.title}</h2>
      <p class="max-w-[68ch] text-muted">${T.intro}</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div id="twist-canvas" class="relative h-[420px] overflow-hidden rounded-2xl bg-viewer">
        ${sceneLabels(T.matrices, T.motors)}
      </div>
      <div class="space-y-4 rounded-2xl bg-panel p-5">
        ${slider('twist', T.twistSlider, 0, 180, 150)}
        ${slider('bend', T.bendSlider, -90, 90, 0)}
        <label class="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" data-input="animate-twist" class="accent-[var(--fg)]"> ${T.animate}
        </label>
        <div class="grid grid-cols-2 gap-2">
          ${tile('volume-matrix', T.volumeMatrix, '--series-matrix')}
          ${tile('volume-pga', T.volumePga, '--series-pga')}
          ${tile('radius-matrix', T.radiusMatrix, '--series-matrix')}
          ${tile('radius-pga', T.radiusPga, '--series-pga')}
        </div>
      </div>
    </div>

    <div class="rounded-2xl bg-panel p-5">
      <h3 class="mb-3 font-medium text-fg">${T.chartTitle}</h3>
      <div data-chart="volume"></div>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      ${note(T.whyTitle, `<p>${T.why}</p>`)}
      ${note(T.honestTitle, `<p>${T.honest}</p>`)}
    </div>
  </section>`;

const driftExperiment = `
  <section id="error" aria-labelledby="error-title" class="space-y-6">
    <header class="max-w-3xl space-y-4">
      <h2 id="error-title" class="text-3xl leading-tight text-fg md:text-4xl">${D.title}</h2>
      <p class="max-w-[68ch] text-muted">${D.intro}</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div id="drift-canvas" class="relative h-[360px] overflow-hidden rounded-2xl bg-viewer">
        ${sceneLabels(D.matrix, D.rotor)}
        <p class="pointer-events-none absolute inset-x-3 bottom-3 text-center text-xs text-subtle">${D.sceneNote}</p>
      </div>
      <div class="space-y-4 rounded-2xl bg-panel p-5">
        ${select('precision', D.precision, PRECISIONS.map((p) => ({ value: p.bits, text: D.precisions[p.bits], selected: p.bits === 7 })))}
        ${select('steps', D.steps, DRIFT_STEPS.map((n) => ({ value: n, text: formatNumber(n), selected: n === 100_000 })))}
        <button type="button" data-action="simulate"
          class="button button-small w-full">${D.simulate}</button>
        <p data-drift-status class="min-h-5 text-xs text-subtle" role="status" aria-live="polite"></p>
        <div class="grid grid-cols-2 gap-2">
          ${tile('shear-matrix', D.shearMatrix, '--series-matrix')}
          ${tile('shear-pga', D.shearRotor, '--series-pga')}
          ${tile('scale-matrix', D.scaleMatrix, '--series-matrix')}
          ${tile('scale-pga', D.scaleRotor, '--series-pga')}
        </div>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <div class="rounded-2xl bg-panel p-5">
        <h3 class="mb-3 font-medium text-fg">${D.shearTitle}</h3>
        <div data-chart="shear"></div>
      </div>
      <div class="rounded-2xl bg-panel p-5">
        <h3 class="mb-3 font-medium text-fg">${D.orientationTitle}</h3>
        <div data-chart="orientation"></div>
      </div>
    </div>

    <div class="rounded-2xl bg-panel p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="font-medium text-fg">${D.costTitle}</h3>
          <p class="text-sm text-muted">${D.costText}</p>
        </div>
        <button type="button" data-action="cost"
          class="button button-quiet button-small">${D.costButton}</button>
      </div>
      <div class="mt-4 grid grid-cols-3 gap-2">
        ${tile('cost-matrix', D.costMatrix, '--series-matrix')}
        ${tile('cost-pga', D.costRotor, '--series-pga')}
        <div class="rounded-xl bg-chip p-3">
          <div class="text-xs text-subtle">${D.costRatio}</div>
          <div data-tile="cost-ratio" class="mt-1 tabular-nums text-2xl text-fg">—</div>
        </div>
      </div>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      ${note(D.showsTitle, `<p>${D.shows}</p>`)}
      ${note(D.notShowsTitle, `<p>${D.notShows}</p>`)}
    </div>
  </section>`;

export const experimentsPage = () => `
  <main id="main" class="frame space-y-24 pb-24">
    <div class="pt-10">
      <h1 class="max-w-[16ch] text-head text-fg">${t.experiments.title}</h1>
      <p class="mt-6 max-w-3xl text-lg text-muted">${t.experiments.intro}</p>
    </div>
    ${twistExperiment}
    ${driftExperiment}
  </main>`;
