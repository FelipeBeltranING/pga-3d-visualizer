import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { BenchmarkScene, FIGURES } from '../infrastructure/render/BenchmarkScene.js';
import { onThemeChange } from '../infrastructure/ui/theme.js';
import { METHOD_INFO, EMPTY_RESULTS } from '../infrastructure/ui/pages/LabPage.js';

const WARMUP_SECONDS = 1; // se descarta: compilación de shaders, reserva de memoria...
const MEASURE_SECONDS = 4;
const LIVE_WINDOW_SECONDS = 0.5;
const METHOD_ORDER = Object.keys(METHOD_INFO);

const MODE_LABEL = { true: 'Recalcula', false: 'Solo transferencia' };

// ---------- Utilidades de formato y estadística ----------

const formatBytes = (bytes) => {
    if (bytes < 1024) return `${Math.round(bytes)} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
};
const formatRate = (bytesPerSecond) => `${formatBytes(bytesPerSecond)}/s`;
const formatInt = (n) => Math.round(n).toLocaleString('es-CO');

const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
/** Desviación estándar muestral (0 si hay un solo valor). */
const stdDev = (values) => {
    if (values.length < 2) return 0;
    const m = mean(values);
    return Math.sqrt(values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1));
};
const percentile = (values, p) => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
};
/** Rota la lista: en la ronda r empieza por el elemento r. */
const rotate = (list, r) => list.slice(r % list.length).concat(list.slice(0, r % list.length));

/** Nombre de la GPU, si el navegador lo expone. */
const gpuName = (renderer) => {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return (info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || 'No disponible';
};

/**
 * Laboratorio de rendimiento: anima N figuras con el método elegido, muestra estadísticas
 * en vivo y mide todos los métodos en las mismas condiciones, en varias rondas.
 */
export class LabController {
    /** @param {HTMLElement} root Elemento que contiene la página del laboratorio. */
    constructor(root) {
        this.root = root;
        this.$ = (selector) => root.querySelector(selector);
        this.$$ = (selector) => [...root.querySelectorAll(selector)];
        this.state = { method: 'matrix', count: 10_000, figure: 'icosahedron', recompute: true, rounds: 1 };
        this.results = [];
        this.live = { time: 0, frames: 0, cpu: 0 };
        this.collector = null;
        this.elapsed = 0;
    }

    init() {
        this.sceneManager = new SceneManager(this.$('#lab-canvas'), { showAxes: false });
        this.bench = new BenchmarkScene(this.sceneManager.scene);
        onThemeChange((theme) => this.sceneManager.setTheme(theme));

        this.#bindControls();
        this.#applyConfig({ reframe: true });
        this.#showDevice();
        this.#showEstimate();
        this.sceneManager.onUpdate((delta, elapsed) => this.#frame(delta, elapsed));
    }

    // ---------- Configuración ----------

    #bindControls() {
        this.$$('input[name="method"]').forEach((input) => {
            input.addEventListener('change', () => {
                this.state.method = input.value;
                this.#applyConfig();
            });
        });

        const bindSelect = (name, apply) => {
            const el = this.$(`[data-input="${name}"]`);
            el.value = String(this.state[name]);
            el.addEventListener('change', () => apply(el.value));
        };
        bindSelect('count', (v) => { this.state.count = Number(v); this.#applyConfig({ reframe: true }); });
        bindSelect('figure', (v) => { this.state.figure = v; this.#applyConfig(); });
        bindSelect('rounds', (v) => { this.state.rounds = Number(v); this.#showEstimate(); });

        const recompute = this.$('[data-input="recompute"]');
        recompute.checked = this.state.recompute;
        recompute.addEventListener('change', () => {
            this.state.recompute = recompute.checked;
            this.bench.setRecompute(this.state.recompute, this.elapsed);
            this.#updateLabels();
        });

        this.$('[data-action="measure"]').addEventListener('click', () => this.#measureAll());
        this.$('[data-action="copy"]').addEventListener('click', () => this.#copyCsv());
        this.$('[data-action="download"]').addEventListener('click', () => this.#downloadCsv());
        this.$('[data-action="clear"]').addEventListener('click', () => {
            this.results = [];
            this.#renderResults();
        });
    }

    #applyConfig({ reframe = false } = {}) {
        const { radius } = this.bench.configure(this.state);
        if (reframe) this.sceneManager.frameSphere(radius);
        this.live = { time: 0, frames: 0, cpu: 0 };
        this.#updateLabels();
    }

    #updateLabels() {
        const { triangles, bytesPerFrame } = this.bench.stats;
        this.#setStat('triangles', formatInt(triangles));
        this.#setStat('bytes', formatBytes(bytesPerFrame));
        const info = METHOD_INFO[this.state.method];
        this.$('[data-overlay="method"]').textContent = `${info.letter}. ${info.name}`;
        this.$('[data-overlay="mode"]').textContent = MODE_LABEL[this.state.recompute];
        this.$$('input[name="method"]').forEach((input) => { input.checked = input.value === this.state.method; });
    }

    #showEstimate() {
        const seconds = this.state.rounds * METHOD_ORDER.length * (WARMUP_SECONDS + MEASURE_SECONDS);
        this.$('[data-estimate]').textContent =
            `${METHOD_ORDER.length} métodos × ${this.state.rounds} ${this.state.rounds === 1 ? 'ronda' : 'rondas'}: unos ${seconds} s.`;
    }

    #setControlsDisabled(disabled) {
        this.$$('input[name="method"], [data-input], [data-action="measure"]').forEach((el) => { el.disabled = disabled; });
    }

    // ---------- Cada frame ----------

    #frame(delta, elapsed) {
        this.elapsed = elapsed;
        const cpuMs = this.bench.update(elapsed);

        // Estadísticas en vivo (ventana corta)
        this.live.time += delta;
        this.live.frames += 1;
        this.live.cpu += cpuMs;
        if (this.live.time >= LIVE_WINDOW_SECONDS) {
            const { time, frames, cpu } = this.live;
            const fps = frames / time;
            this.#setStat('fps', fps.toFixed(0));
            this.#setStat('frameMs', ((time * 1000) / frames).toFixed(1));
            this.#setStat('cpuMs', (cpu / frames).toFixed(2));
            this.#setStat('throughput', formatRate(this.bench.stats.bytesPerFrame * fps));
            this.live = { time: 0, frames: 0, cpu: 0 };
        }

        // Medición en curso
        const c = this.collector;
        if (c) {
            c.time += delta;
            c.frameMs.push(delta * 1000);
            c.cpu += cpuMs;
            if (c.time >= c.duration) {
                this.collector = null;
                c.resolve(c);
            }
        }
    }

    #setStat(key, value) {
        this.$$(`[data-stat="${key}"]`).forEach((el) => { el.textContent = value; });
    }

    // ---------- Medición ----------

    #collect(seconds) {
        return new Promise((resolve) => {
            this.collector = { duration: seconds, time: 0, frameMs: [], cpu: 0, resolve };
        });
    }

    async #measureAll() {
        const status = this.$('[data-status]');
        const { rounds, recompute, count, figure } = this.state;
        const originalMethod = this.state.method;
        const samples = new Map(METHOD_ORDER.map((m) => [m, []]));
        this.#setControlsDisabled(true);

        // En cada ronda el orden empieza por un método distinto, para que el calentamiento del
        // equipo o lo que deja el método anterior no favorezca siempre al mismo
        for (let r = 0; r < rounds; r++) {
            for (const method of rotate(METHOD_ORDER, r)) {
                const info = METHOD_INFO[method];
                const prefix = rounds > 1 ? `Ronda ${r + 1}/${rounds} · ` : '';
                this.state.method = method;
                this.#applyConfig();

                status.textContent = `${prefix}${info.letter}. ${info.name}: preparando…`;
                await this.#collect(WARMUP_SECONDS);
                status.textContent = `${prefix}${info.letter}. ${info.name}: midiendo ${MEASURE_SECONDS} s…`;
                const sample = await this.#collect(MEASURE_SECONDS);

                const frames = sample.frameMs.length;
                samples.get(method).push({
                    fps: frames / sample.time,
                    frameMs: (sample.time * 1000) / frames,
                    p95: percentile(sample.frameMs, 0.95),
                    cpuMs: sample.cpu / frames,
                    bytes: this.bench.stats.bytesPerFrame,
                    triangles: this.bench.stats.triangles,
                });
            }
        }

        for (const method of METHOD_ORDER) {
            const s = samples.get(method);
            const fps = s.map((x) => x.fps);
            const frameMs = s.map((x) => x.frameMs);
            this.results.push({
                method,
                mode: MODE_LABEL[recompute],
                count,
                figure: FIGURES[figure].name,
                triangles: s[0].triangles,
                rounds,
                fps: mean(fps),
                fpsSd: stdDev(fps),
                frameMs: mean(frameMs),
                frameMsSd: stdDev(frameMs),
                p95: mean(s.map((x) => x.p95)),
                cpuMs: mean(s.map((x) => x.cpuMs)),
                bytes: s[0].bytes,
                bytesPerSecond: s[0].bytes * mean(fps),
            });
        }
        this.#renderResults();

        this.state.method = originalMethod;
        this.#applyConfig();
        this.#setControlsDisabled(false);
        status.textContent = 'Listo. Los resultados están en la tabla de abajo.';
    }

    // ---------- Resultados ----------

    #renderResults() {
        const body = this.$('[data-results]');
        if (this.results.length === 0) {
            body.innerHTML = EMPTY_RESULTS;
            return;
        }
        // Mejor FPS de cada grupo (misma escena y modo) para resaltarlo
        const groupKey = (r) => `${r.count}|${r.figure}|${r.mode}`;
        const best = new Map();
        for (const r of this.results) best.set(groupKey(r), Math.max(best.get(groupKey(r)) ?? 0, r.fps));

        const withSd = (value, sd, digits) => (sd > 0 ? `${value.toFixed(digits)} <span class="text-subtle">± ${sd.toFixed(digits)}</span>` : value.toFixed(digits));

        body.innerHTML = this.results.map((r) => {
            const info = METHOD_INFO[r.method];
            const isBest = r.fps === best.get(groupKey(r));
            return `
              <tr class="border-b border-edge last:border-0">
                <td class="py-2 pr-3 font-sans">${info.letter}. ${info.name}</td>
                <td class="py-2 pr-3 font-sans text-muted">${r.mode}</td>
                <td class="py-2 pr-3">${formatInt(r.count)} ${r.figure.toLowerCase()}s${r.rounds > 1 ? ` · ${r.rounds} rondas` : ''}</td>
                <td class="py-2 pr-3 text-right ${isBest ? 'font-bold text-rotor' : ''}">${withSd(r.fps, r.fpsSd, 1)}</td>
                <td class="py-2 pr-3 text-right">${withSd(r.frameMs, r.frameMsSd, 2)}</td>
                <td class="py-2 pr-3 text-right">${r.p95.toFixed(2)}</td>
                <td class="py-2 pr-3 text-right">${r.cpuMs.toFixed(2)}</td>
                <td class="py-2 pr-3 text-right">${formatBytes(r.bytes)}</td>
                <td class="py-2 text-right">${formatRate(r.bytesPerSecond)}</td>
              </tr>`;
        }).join('');
    }

    #csv() {
        const header = ['metodo', 'modo', 'figuras', 'figura', 'triangulos', 'rondas', 'fps_media', 'fps_desv',
            'ms_frame_media', 'ms_frame_desv', 'p95_ms', 'ms_cpu', 'bytes_frame', 'bytes_por_segundo', 'gpu'];
        const gpu = `"${this.device.gpu.replaceAll('"', "'")}"`;
        const rows = this.results.map((r) => [
            `${METHOD_INFO[r.method].letter}. ${METHOD_INFO[r.method].name}`, r.mode, r.count, r.figure, r.triangles, r.rounds,
            r.fps.toFixed(2), r.fpsSd.toFixed(2), r.frameMs.toFixed(3), r.frameMsSd.toFixed(3),
            r.p95.toFixed(3), r.cpuMs.toFixed(3), r.bytes, Math.round(r.bytesPerSecond), gpu,
        ].join(','));
        return [header.join(','), ...rows].join('\n');
    }

    async #copyCsv() {
        const status = this.$('[data-status]');
        if (this.results.length === 0) { status.textContent = 'No hay resultados para copiar.'; return; }
        try {
            await navigator.clipboard.writeText(this.#csv());
            status.textContent = 'Resultados copiados (CSV).';
        } catch {
            status.textContent = 'El navegador no permitió copiar; usa "Descargar CSV".';
        }
    }

    #downloadCsv() {
        if (this.results.length === 0) { this.$('[data-status]').textContent = 'No hay resultados para descargar.'; return; }
        const url = URL.createObjectURL(new Blob([this.#csv()], { type: 'text/csv;charset=utf-8' }));
        const link = Object.assign(document.createElement('a'), { href: url, download: 'laboratorio-pga.csv' });
        link.click();
        URL.revokeObjectURL(url);
    }

    #showDevice() {
        const { renderer } = this.sceneManager;
        this.device = { gpu: gpuName(renderer) };
        this.$('[data-device="gpu"]').textContent = this.device.gpu;
        this.$('[data-device="cpu"]').textContent = navigator.hardwareConcurrency ?? 'No disponible';
        // Píxeles reales que dibuja la GPU (incluye la densidad de pantalla)
        const update = () => {
            this.$('[data-device="resolution"]').textContent = `${renderer.domElement.width} × ${renderer.domElement.height} px`;
        };
        update();
        new ResizeObserver(update).observe(renderer.domElement);
    }
}
