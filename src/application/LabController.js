import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { BenchmarkScene, METHODS, FIGURES } from '../infrastructure/render/BenchmarkScene.js';
import { onThemeChange } from '../infrastructure/ui/theme.js';
import { METHOD_INFO } from '../infrastructure/ui/pages/LabPage.js';

const WARMUP_SECONDS = 1; // se descarta: compilación de shaders, reserva de memoria...
const MEASURE_SECONDS = 4;
const LIVE_WINDOW_SECONDS = 0.5;
const METHOD_ORDER = [METHODS.matrix, METHODS.cpuMotor, METHODS.gpuMotor, METHODS.gpuMatrix];

const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};
const formatInt = (n) => Math.round(n).toLocaleString('es-CO');

const percentile = (values, p) => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
};

/** Nombre de la GPU, si el navegador lo expone. */
const gpuName = (renderer) => {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return (info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || 'No disponible';
};

/**
 * Laboratorio de rendimiento: anima N figuras con el método elegido, muestra estadísticas
 * en vivo y mide los cuatro métodos en las mismas condiciones.
 */
export class LabController {
    /** @param {HTMLElement} root Elemento que contiene la página del laboratorio. */
    constructor(root) {
        this.root = root;
        this.$ = (selector) => root.querySelector(selector);
        this.$$ = (selector) => [...root.querySelectorAll(selector)];
        this.state = { method: METHODS.matrix, count: 10_000, figure: 'icosahedron' };
        this.results = [];
        this.live = { time: 0, frames: 0, cpu: 0 };
        this.collector = null;
    }

    init() {
        this.sceneManager = new SceneManager(this.$('#lab-canvas'), { showAxes: false });
        this.bench = new BenchmarkScene(this.sceneManager.scene);
        onThemeChange((theme) => this.sceneManager.setTheme(theme));

        this.#bindControls();
        this.#applyConfig({ reframe: true });
        this.#showDevice();
        this.sceneManager.onUpdate((delta, elapsed) => this.#frame(delta, elapsed));
    }

    // ---------- Configuración ----------

    #bindControls() {
        this.$$('input[name="method"]').forEach((input) => {
            input.checked = input.value === this.state.method;
            input.addEventListener('change', () => {
                this.state.method = input.value;
                this.#applyConfig();
            });
        });

        const count = this.$('[data-input="count"]');
        count.value = String(this.state.count);
        count.addEventListener('change', () => {
            this.state.count = Number(count.value);
            this.#applyConfig({ reframe: true });
        });

        const figure = this.$('[data-input="figure"]');
        figure.value = this.state.figure;
        figure.addEventListener('change', () => {
            this.state.figure = figure.value;
            this.#applyConfig();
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

        const { triangles, bytesPerFrame } = this.bench.stats;
        this.#setStat('triangles', formatInt(triangles));
        this.#setStat('bytes', formatBytes(bytesPerFrame));
        const info = METHOD_INFO[this.state.method];
        this.$('[data-overlay="method"]').textContent = `${info.letter}. ${info.name}`;
        this.$$('input[name="method"]').forEach((input) => { input.checked = input.value === this.state.method; });
    }

    #setControlsDisabled(disabled) {
        this.$$('input[name="method"], [data-input], [data-action="measure"]').forEach((el) => { el.disabled = disabled; });
    }

    // ---------- Cada frame ----------

    #frame(delta, elapsed) {
        const cpuMs = this.bench.update(elapsed);

        // Estadísticas en vivo (ventana corta)
        this.live.time += delta;
        this.live.frames += 1;
        this.live.cpu += cpuMs;
        if (this.live.time >= LIVE_WINDOW_SECONDS) {
            const { time, frames, cpu } = this.live;
            this.#setStat('fps', (frames / time).toFixed(0));
            this.#setStat('frameMs', ((time * 1000) / frames).toFixed(1));
            this.#setStat('cpuMs', (cpu / frames).toFixed(2));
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
        const originalMethod = this.state.method;
        this.#setControlsDisabled(true);

        for (const method of METHOD_ORDER) {
            const info = METHOD_INFO[method];
            this.state.method = method;
            this.#applyConfig();

            status.textContent = `${info.letter}. ${info.name}: preparando…`;
            await this.#collect(WARMUP_SECONDS);
            status.textContent = `${info.letter}. ${info.name}: midiendo ${MEASURE_SECONDS} s…`;
            const sample = await this.#collect(MEASURE_SECONDS);

            const frames = sample.frameMs.length;
            this.results.push({
                method,
                count: this.state.count,
                figure: FIGURES[this.state.figure].name,
                triangles: this.bench.stats.triangles,
                fps: frames / sample.time,
                frameMs: (sample.time * 1000) / frames,
                p95: percentile(sample.frameMs, 0.95),
                cpuMs: sample.cpu / frames,
                bytes: this.bench.stats.bytesPerFrame,
            });
            this.#renderResults();
        }

        this.state.method = originalMethod;
        this.#applyConfig();
        this.#setControlsDisabled(false);
        status.textContent = 'Listo. Los resultados están en la tabla de abajo.';
    }

    // ---------- Resultados ----------

    #renderResults() {
        const body = this.$('[data-results]');
        if (this.results.length === 0) {
            body.innerHTML = '<tr><td colspan="8" class="py-6 text-center font-sans text-subtle">Aún no hay mediciones. Pulsa "Medir los 4 métodos".</td></tr>';
            return;
        }
        // Mejor FPS de cada grupo (misma cantidad y figura) para resaltarlo
        const best = new Map();
        for (const r of this.results) {
            const key = `${r.count}|${r.figure}`;
            best.set(key, Math.max(best.get(key) ?? 0, r.fps));
        }
        body.innerHTML = this.results.map((r) => {
            const info = METHOD_INFO[r.method];
            const isBest = r.fps === best.get(`${r.count}|${r.figure}`);
            return `
              <tr class="border-b border-edge last:border-0">
                <td class="py-2 pr-3 font-sans">${info.letter}. ${info.name}</td>
                <td class="py-2 pr-3">${formatInt(r.count)} ${r.figure.toLowerCase()}s</td>
                <td class="py-2 pr-3">${formatInt(r.triangles)}</td>
                <td class="py-2 pr-3 text-right ${isBest ? 'font-bold text-rotor' : ''}">${r.fps.toFixed(1)}</td>
                <td class="py-2 pr-3 text-right">${r.frameMs.toFixed(2)}</td>
                <td class="py-2 pr-3 text-right">${r.p95.toFixed(2)}</td>
                <td class="py-2 pr-3 text-right">${r.cpuMs.toFixed(2)}</td>
                <td class="py-2 text-right">${formatBytes(r.bytes)}</td>
              </tr>`;
        }).join('');
    }

    #csv() {
        const header = ['metodo', 'figuras', 'figura', 'triangulos', 'fps', 'ms_frame', 'p95_ms', 'ms_cpu', 'bytes_frame', 'gpu'];
        const gpu = `"${this.device.gpu.replaceAll('"', "'")}"`;
        const rows = this.results.map((r) => [
            `${METHOD_INFO[r.method].letter}. ${METHOD_INFO[r.method].name}`, r.count, r.figure, r.triangles,
            r.fps.toFixed(2), r.frameMs.toFixed(3), r.p95.toFixed(3), r.cpuMs.toFixed(3), r.bytes, gpu,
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
        this.root.querySelector('[data-device="gpu"]').textContent = this.device.gpu;
        this.root.querySelector('[data-device="cpu"]').textContent = navigator.hardwareConcurrency ?? 'No disponible';
        // Píxeles reales que dibuja la GPU (incluye la densidad de pantalla)
        const update = () => {
            this.root.querySelector('[data-device="resolution"]').textContent =
                `${renderer.domElement.width} × ${renderer.domElement.height} px`;
        };
        update();
        new ResizeObserver(update).observe(renderer.domElement);
    }
}
