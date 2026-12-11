// Gráfica de líneas en SVG, sin dependencias.
// Sigue las reglas de la guía de visualización: un solo eje Y, líneas de 2 px, rejilla discreta,
// leyenda siempre visible y etiqueta directa al final de cada línea (el color nunca va solo),
// cruz con tooltip al pasar el ratón y tabla con los datos para lectores de pantalla.
// Los colores salen de variables CSS (--series-pga, --series-matrix), que cambian con el tema.
import { t } from '../../i18n/index.js';

const SVG = 'http://www.w3.org/2000/svg';
const HEIGHT = 260;
const MARGIN = { top: 16, right: 92, bottom: 44, left: 64 };

const el = (name, attrs = {}, parent) => {
    const node = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent?.appendChild(node);
    return node;
};

/** Marcas "bonitas" para un eje lineal. */
const linearTicks = (min, max, count = 5) => {
    const span = max - min || 1;
    const step0 = span / count;
    const mag = 10 ** Math.floor(Math.log10(step0));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0);
    const ticks = [];
    for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) ticks.push(+v.toPrecision(12));
    return ticks;
};

/** Marcas en potencias de 10 para un eje logarítmico. */
const logTicks = (min, max) => {
    const ticks = [];
    for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
        const v = 10 ** e;
        if (v >= min * 0.999 && v <= max * 1.001) ticks.push(v);
    }
    return ticks;
};

const scale = (domain, range, log) => {
    const [d0, d1] = log ? domain.map(Math.log10) : domain;
    return (v) => {
        const x = log ? Math.log10(v) : v;
        return range[0] + ((x - d0) / (d1 - d0 || 1)) * (range[1] - range[0]);
    };
};

/**
 * Crea una gráfica dentro de `container`. Devuelve { update(data) } para redibujarla.
 * @param {HTMLElement} container
 * @param {object} options
 * @param {string} options.title Título accesible.
 * @param {string} options.xLabel
 * @param {string} options.yLabel
 * @param {boolean} [options.xLog]
 * @param {boolean} [options.yLog]
 * @param {(v: number) => string} [options.xFormat]
 * @param {(v: number) => string} [options.yFormat]
 * @param {[number, number]} [options.yDomain] Dominio fijo del eje Y (si no, se calcula).
 */
export const createLineChart = (container, options) => {
    const {
        title, xLabel, yLabel, xLog = false, yLog = false,
        xFormat = (v) => String(v), yFormat = (v) => String(v), yDomain,
    } = options;

    container.classList.add('relative');
    container.innerHTML = `
      <div data-legend class="mb-2 flex flex-wrap gap-4 text-xs text-muted"></div>
      <div data-plot class="relative"></div>
      <details class="mt-2 text-xs text-subtle">
        <summary class="cursor-pointer select-none">${t.chart.table}</summary>
        <div data-table class="mt-2 max-h-48 overflow-auto"></div>
      </details>`;
    const legend = container.querySelector('[data-legend]');
    const plot = container.querySelector('[data-plot]');
    const table = container.querySelector('[data-table]');
    const tooltip = document.createElement('div');
    tooltip.className = 'pointer-events-none absolute z-10 hidden bg-fg px-3 py-2 text-xs text-page shadow-lg';

    let data = null;
    let marker = null;

    const render = () => {
        if (!data) return;
        const width = Math.max(320, plot.clientWidth);
        const { series } = data;
        const xs = series[0].values.map((p) => p.x);
        const allY = series.flatMap((s) => s.values.map((p) => p.y)).filter((y) => Number.isFinite(y) && (!yLog || y > 0));

        const xDomain = [Math.min(...xs), Math.max(...xs)];
        let yDom = yDomain ?? [yLog ? Math.min(...allY) : Math.min(0, ...allY), Math.max(...allY)];
        if (yLog) yDom = [10 ** Math.floor(Math.log10(yDom[0])), 10 ** Math.ceil(Math.log10(yDom[1]))];
        else if (!yDomain) yDom = [yDom[0], linearTicks(yDom[0], yDom[1]).at(-1) ?? yDom[1]];

        const x = scale(xDomain, [MARGIN.left, width - MARGIN.right], xLog);
        const y = scale(yDom, [HEIGHT - MARGIN.bottom, MARGIN.top], yLog);
        const clampY = (v) => (yLog ? Math.max(v, yDom[0]) : v);

        plot.innerHTML = '';
        const svg = el('svg', { width, height: HEIGHT, viewBox: `0 0 ${width} ${HEIGHT}`, role: 'img', 'aria-label': title }, plot);
        el('title', {}, svg).textContent = title;

        // Rejilla y ejes (discretos)
        const yTicks = yLog ? logTicks(...yDom) : linearTicks(...yDom);
        for (const t of yTicks) {
            el('line', { x1: MARGIN.left, x2: width - MARGIN.right, y1: y(t), y2: y(t), stroke: 'var(--edge)', 'stroke-width': 1 }, svg);
            el('text', { x: MARGIN.left - 8, y: y(t), 'text-anchor': 'end', 'dominant-baseline': 'middle', fill: 'var(--subtle)', 'font-size': 13 }, svg).textContent = yFormat(t);
        }
        const xTicks = xLog ? logTicks(...xDomain) : linearTicks(...xDomain, 6);
        for (const t of xTicks) {
            el('text', { x: x(t), y: HEIGHT - MARGIN.bottom + 18, 'text-anchor': 'middle', fill: 'var(--subtle)', 'font-size': 13 }, svg).textContent = xFormat(t);
        }
        el('line', { x1: MARGIN.left, x2: width - MARGIN.right, y1: HEIGHT - MARGIN.bottom, y2: HEIGHT - MARGIN.bottom, stroke: 'var(--subtle)', 'stroke-width': 1 }, svg);
        el('text', { x: (MARGIN.left + width - MARGIN.right) / 2, y: HEIGHT - 6, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 13 }, svg).textContent = xLabel;
        el('text', { x: 14, y: (MARGIN.top + HEIGHT - MARGIN.bottom) / 2, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 13, transform: `rotate(-90 14 ${(MARGIN.top + HEIGHT - MARGIN.bottom) / 2})` }, svg).textContent = yLabel;

        // Marcador vertical (p. ej. el ángulo actual)
        if (marker != null) {
            el('line', { x1: x(marker), x2: x(marker), y1: MARGIN.top, y2: HEIGHT - MARGIN.bottom, stroke: 'var(--muted)', 'stroke-width': 1, 'stroke-dasharray': '4 3' }, svg);
        }

        // Líneas, con etiqueta directa al final (el nombre en color de texto, junto a un punto de color)
        for (const s of series) {
            const pts = s.values.filter((p) => Number.isFinite(p.y));
            const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.x).toFixed(1)},${y(clampY(p.y)).toFixed(1)}`).join('');
            el('path', { d, fill: 'none', stroke: `var(${s.colorVar})`, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
            const last = pts.at(-1);
            if (last) {
                const ly = y(clampY(last.y));
                el('circle', { cx: x(last.x), cy: ly, r: 4, fill: `var(${s.colorVar})`, stroke: 'var(--panel-solid)', 'stroke-width': 2 }, svg);
                el('text', { x: x(last.x) + 8, y: ly + (s.labelOffset ?? 0), 'dominant-baseline': 'middle', fill: 'var(--fg)', 'font-size': 13 }, svg).textContent = s.short ?? s.label;
            }
        }

        // Cruz + tooltip al pasar el ratón (zona de detección más grande que las marcas)
        const cross = el('line', { y1: MARGIN.top, y2: HEIGHT - MARGIN.bottom, stroke: 'var(--subtle)', 'stroke-width': 1, visibility: 'hidden' }, svg);
        const dots = series.map((s) => el('circle', { r: 4, fill: `var(${s.colorVar})`, stroke: 'var(--panel-solid)', 'stroke-width': 2, visibility: 'hidden' }, svg));
        const hit = el('rect', { x: MARGIN.left, y: MARGIN.top, width: width - MARGIN.left - MARGIN.right, height: HEIGHT - MARGIN.top - MARGIN.bottom, fill: 'transparent' }, svg);
        plot.appendChild(tooltip);

        const show = (event) => {
            const rect = svg.getBoundingClientRect();
            const px = event.clientX - rect.left;
            let best = 0;
            xs.forEach((v, i) => { if (Math.abs(x(v) - px) < Math.abs(x(xs[best]) - px)) best = i; });
            const cx = x(xs[best]);
            cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
            series.forEach((s, i) => {
                const v = s.values[best]?.y;
                const ok = Number.isFinite(v);
                dots[i].setAttribute('visibility', ok ? 'visible' : 'hidden');
                if (ok) { dots[i].setAttribute('cx', cx); dots[i].setAttribute('cy', y(clampY(v))); }
            });
            tooltip.innerHTML = `<div class="mb-1 font-medium">${xLabel}: ${xFormat(xs[best])}</div>` + series.map((s) => `
              <div class="flex items-center gap-2"><span class="inline-block h-2 w-2 rounded-full" style="background:var(${s.colorVar})"></span>
              ${s.label}: <span class="tabular-nums">${Number.isFinite(s.values[best]?.y) ? yFormat(s.values[best].y) : '—'}</span></div>`).join('');
            tooltip.classList.remove('hidden');
            const left = Math.min(cx + 12, width - tooltip.offsetWidth - 4);
            tooltip.style.left = `${left}px`;
            tooltip.style.top = `${MARGIN.top}px`;
        };
        const hide = () => {
            cross.setAttribute('visibility', 'hidden');
            dots.forEach((d) => d.setAttribute('visibility', 'hidden'));
            tooltip.classList.add('hidden');
        };
        hit.addEventListener('pointermove', show);
        hit.addEventListener('pointerleave', hide);

        // Leyenda (siempre presente con 2 o más series)
        legend.innerHTML = series.length < 2 ? '' : series.map((s) => `
          <span class="flex items-center gap-2"><span class="inline-block h-0.5 w-5 rounded" style="background:var(${s.colorVar})"></span>${s.label}</span>`).join('');

        // Tabla accesible
        table.innerHTML = `
          <table class="w-full text-left tabular-nums">
            <thead><tr><th class="pr-3 font-sans">${xLabel}</th>${series.map((s) => `<th class="pr-3 font-sans">${s.label}</th>`).join('')}</tr></thead>
            <tbody>${xs.map((v, i) => `<tr><td class="pr-3">${xFormat(v)}</td>${series.map((s) => `<td class="pr-3">${Number.isFinite(s.values[i]?.y) ? yFormat(s.values[i].y) : '—'}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>`;
    };

    new ResizeObserver(() => render()).observe(plot);

    return {
        /** @param {{ series: { label: string, short?: string, colorVar: string, values: {x:number,y:number}[] }[] }} next */
        update(next) { data = next; render(); },
        /** Línea vertical punteada en x (o null para quitarla). */
        setMarker(value) { marker = value; render(); },
    };
};
