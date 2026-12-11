// npm run capturas: toma las capturas del README desde el sitio publicado (o desde otra URL).
//
// Abre Chrome sin ventana y lo controla con el protocolo DevTools (WebSocket nativo de Node 22+,
// sin dependencias): fija el tema, prepara cada página (figura, ángulo, traslación...) y guarda
// la captura en public/capturas/. Así el README y la página de Documentación usan las mismas
// imágenes, y se pueden regenerar cuando cambie el sitio.
//
// Hay una serie por idioma, en la misma carpeta que sus páginas: public/capturas/ (inglés, la del
// README de docs/), public/capturas/es/ y public/capturas/pt/ (las de docs/es/ y docs/pt/).
//
//   npm run capturas                                   # desde el sitio en GitHub Pages
//   IDIOMAS=es,pt npm run capturas                     # solo esos idiomas
//   SITIO=http://localhost:4173/ npm run capturas      # desde `npm run preview`
//   CHROME="C:\ruta\a\chrome.exe" npm run capturas     # si Chrome no está en la ruta habitual
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGES } from '../src/i18n/languages.js';

const SITIO = process.env.SITIO
    ?? 'https://felipebeltraning.github.io/pga-3d-visualizer/';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'capturas');
const ANCHO = 1440;
const ALTO = 900;
const PUERTO = 9333;

const CHROMES = [
    process.env.CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
].filter(Boolean);

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Cliente mínimo del protocolo DevTools. */
async function conectar(urlWs) {
    const ws = new WebSocket(urlWs);
    await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
    let id = 0;
    const pendientes = new Map();
    const oyentes = new Map();
    ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id && pendientes.has(m.id)) {
            const { ok, mal } = pendientes.get(m.id);
            pendientes.delete(m.id);
            if (m.error) mal(new Error(m.error.message)); else ok(m.result);
        } else if (m.method && oyentes.has(m.method)) {
            oyentes.get(m.method).forEach((f) => f(m.params));
        }
    };
    const enviar = (method, params = {}) => new Promise((ok, mal) => {
        const n = ++id;
        pendientes.set(n, { ok, mal });
        ws.send(JSON.stringify({ id: n, method, params }));
    });
    const una = (method) => new Promise((ok) => {
        const lista = oyentes.get(method) ?? [];
        const f = (p) => { lista.splice(lista.indexOf(f), 1); ok(p); };
        lista.push(f);
        oyentes.set(method, lista);
    });
    return { enviar, una, cerrar: () => ws.close() };
}

/** Evalúa JS en la página y devuelve el resultado (espera promesas). */
const evaluar = async (cdp, expr) => (await cdp.enviar('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;

async function ir(cdp, url, espera) {
    const cargada = cdp.una('Page.loadEventFired');
    await cdp.enviar('Page.navigate', { url });
    await cargada;
    await esperar(espera);
}

// Ajusta un control de la página como lo haría el usuario
const ajustar = (selector, valor, evento = 'input') => `(() => {
    const el = document.querySelector('${selector}');
    if (!el) return 'falta ${selector}';
    el.value = '${valor}';
    el.dispatchEvent(new Event('${evento}', { bubbles: true }));
    return 'ok';
})()`;
const clic = (selector) => `(() => { const el = document.querySelector('${selector}'); if (!el) return 'falta ${selector}'; el.click(); return 'ok'; })()`;

/** Cada captura: página, tema, preparación (JS) y espera adicional. */
const CAPTURAS = [
    { archivo: 'inicio.jpg', pagina: '', tema: 'dark', espera: 3500 },
    {
        archivo: 'historia.jpg', pagina: '', tema: 'dark', espera: 3500,
        // El paso del motor casi al final: la escena con M = T·R y sus 8 números encendidos
        preparar: [`(() => {
            const paso = document.querySelectorAll('.story-step')[4];
            const r = paso.getBoundingClientRect();
            window.scrollTo(0, window.scrollY + r.top - innerHeight * 0.6 + 0.9 * r.height);
            return 'ok';
        })()`],
        despues: 2500,
    },
    {
        archivo: 'visualizador.jpg', pagina: 'visualizer.html', tema: 'dark', espera: 3500,
        preparar: [
            ajustar('[data-input="figure"]', 'suzanne', 'change'),
            clic('[data-color="purple"]'),
            ajustar('[data-input="angle"]', '65'),
            ajustar('[data-input="pivotX"]', '1.2'),
            ajustar('[data-input="distance"]', '1.4'),
        ],
        despues: 2500,
    },
    {
        archivo: 'visualizador-claro.jpg', pagina: 'visualizer.html', tema: 'light', espera: 3500,
        preparar: [
            ajustar('[data-input="figure"]', 'torus-knot', 'change'),
            clic('[data-color="orange"]'),
            ajustar('[data-input="angle"]', '-110'),
        ],
        despues: 2500,
    },
    { archivo: 'laboratorio.jpg', pagina: 'laboratorio.html', tema: 'dark', espera: 5000 },
    { archivo: 'experimentos.jpg', pagina: 'experimentos.html', tema: 'dark', espera: 7000 },
    {
        archivo: 'documentacion.jpg', pagina: 'documentacion.html', tema: 'dark', espera: 7000,
        // El diagrama de flujo es vertical y cabe completo (el de módulos es más ancho que la pantalla)
        preparar: ["document.querySelectorAll('.mermaid-diagram')[2]?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150)"],
        despues: 1500,
    },
];

async function main() {
    const chrome = CHROMES.find((ruta) => existsSync(ruta));
    if (!chrome) throw new Error('No se encontró Chrome ni Edge. Indica su ruta con CHROME="..."');
    mkdirSync(OUT, { recursive: true });
    const perfil = mkdtempSync(join(tmpdir(), 'capturas-'));
    const proc = spawn(chrome, [
        '--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
        `--window-size=${ANCHO},${ALTO}`, '--hide-scrollbars', '--enable-unsafe-swiftshader',
        '--no-first-run', '--no-default-browser-check', 'about:blank',
    ], { stdio: 'ignore' });
    try {
        let version = null;
        for (let i = 0; i < 50 && !version; i++) {
            try { version = await (await fetch(`http://127.0.0.1:${PUERTO}/json/version`)).json(); } catch { await esperar(200); }
        }
        if (!version) throw new Error('Chrome no respondió en el puerto de depuración.');
        const pestana = await (await fetch(`http://127.0.0.1:${PUERTO}/json/new?about:blank`, { method: 'PUT' })).json();
        const cdp = await conectar(pestana.webSocketDebuggerUrl);
        await cdp.enviar('Page.enable');
        await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: ANCHO, height: ALTO, deviceScaleFactor: 1, mobile: false });
        console.log(`Chrome: ${version.Browser} · sitio: ${SITIO}`);

        // SOLO=visualizador.jpg,inicio.jpg repite solo esas capturas
        const solo = process.env.SOLO?.split(',');
        const idiomas = process.env.IDIOMAS?.split(',');
        for (const idioma of LANGUAGES.filter((l) => !idiomas || idiomas.includes(l.code))) {
            const carpeta = idioma.dir;
            mkdirSync(join(OUT, carpeta), { recursive: true });
            for (const c of CAPTURAS.filter((x) => !solo || solo.includes(x.archivo))) {
                // El tema se guarda en localStorage antes de abrir la página
                await ir(cdp, SITIO, 500);
                await evaluar(cdp, `localStorage.setItem('pga-theme', '${c.tema}')`);
                await ir(cdp, SITIO + idioma.dir + c.pagina, c.espera);
                for (const paso of c.preparar ?? []) {
                    const r = await evaluar(cdp, paso);
                    if (typeof r === 'string' && r.startsWith('falta')) console.warn(`  ${c.archivo}: ${r}`);
                    await esperar(150);
                }
                if (c.despues) await esperar(c.despues);
                const { data } = await cdp.enviar('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
                writeFileSync(join(OUT, carpeta, c.archivo), Buffer.from(data, 'base64'));
                console.log(`  public/capturas/${carpeta}${c.archivo}`);
            }
        }
        cdp.cerrar();
    } finally {
        proc.kill();
        await esperar(500);
        try { rmSync(perfil, { recursive: true, force: true }); } catch { /* Chrome puede tardar en soltar el perfil */ }
    }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
