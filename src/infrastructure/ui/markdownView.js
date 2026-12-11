// Muestra documentos Markdown del repositorio (README, diagramas) dentro del sitio.
// - marked convierte el Markdown en HTML; los encabezados reciben un id para el índice.
// - Los bloques ```mermaid se dibujan con Mermaid, que se carga solo cuando hace falta
//   (es pesado) y se vuelve a dibujar al cambiar el tema.
// El contenido viene de archivos del propio repositorio, no de los usuarios.
import { Marked } from 'marked';
import { onThemeChange } from './theme.js';
import { t } from '../../i18n/index.js';

const slug = (text) => text
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // sin tildes
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const PUBLIC_BASE = import.meta.env?.BASE_URL ?? '/';

const escapeAttr = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/**
 * Convierte Markdown en HTML.
 * @param {string} markdown
 * @param {{ idPrefix?: string, headingOffset?: number, links?: Record<string, string> }} [options]
 *   headingOffset baja el nivel de los títulos (p. ej. # → ##) para encajarlos en la página.
 *   links reemplaza enlaces entre documentos del repositorio (p. ej. "DIAGRAMAS.md") por su
 *   destino dentro del sitio, porque en la página no existen como archivos sueltos.
 * @returns {{ html: string, headings: { id: string, text: string, depth: number }[] }}
 */
export const renderMarkdown = (markdown, { idPrefix = '', headingOffset = 0, links = {} } = {}) => {
    const headings = [];
    const marked = new Marked({
        gfm: true,
        renderer: {
            heading({ tokens, depth, text }) {
                const level = Math.min(6, depth + headingOffset);
                const id = `${idPrefix}${slug(text)}`;
                headings.push({ id, text, depth: level });
                return `<h${level} id="${id}">${this.parser.parseInline(tokens)}</h${level}>\n`;
            },
            code({ text, lang }) {
                if (lang === 'mermaid') {
                    return `<figure class="mermaid-diagram" data-source="${escapeAttr(text)}">
                        <p class="text-sm text-subtle">${t.docs.drawing}</p></figure>\n`;
                }
                return false; // el resto de bloques de código, como siempre
            },
            // Las capturas viven en public/capturas/. El README las enlaza como
            // "../public/capturas/x.jpg" desde docs/ o "../../public/capturas/es/x.jpg" desde
            // docs/es/ (rutas que entiende GitHub), y el sitio las sirve en BASE_URL + "capturas/...".
            image({ href, title, text }) {
                const local = href.match(/^(?:\.\.\/)+public\/(.*)$/);
                const src = local ? `${PUBLIC_BASE}${local[1]}` : href;
                return `<img src="${escapeAttr(src)}" alt="${escapeAttr(text)}"${title ? ` title="${escapeAttr(title)}"` : ''} loading="lazy">`;
            },
            link({ href: original, title, tokens }) {
                // Anclas internas: GitHub usa "#cómo-funciona"; en el sitio el título lleva el
                // prefijo del documento y un slug sin tildes ("#readme-como-funciona").
                const anchor = original.startsWith('#')
                    ? `#${idPrefix}${slug(decodeURIComponent(original.slice(1)).replaceAll('-', ' '))}`
                    : null;
                const href = links[original] ?? anchor ?? original;
                const external = /^https?:\/\//.test(href);
                const label = this.parser.parseInline(tokens);
                return `<a href="${escapeAttr(href)}"${title ? ` title="${escapeAttr(title)}"` : ''}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
            },
        },
    });
    return { html: marked.parse(markdown), headings };
};

let diagramCounter = 0;

/** Dibuja (o vuelve a dibujar) todos los diagramas Mermaid dentro de `root`, con el tema actual. */
const drawDiagrams = async (root, theme) => {
    const figures = [...root.querySelectorAll('.mermaid-diagram')];
    if (figures.length === 0) return;
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: theme === 'dark' ? 'dark' : 'default',
        fontFamily: '"Hanken Grotesk", system-ui, sans-serif',
        // Tamaño natural (con scroll horizontal si no cabe): achicarlos deja el texto ilegible
        flowchart: { useMaxWidth: false, wrappingWidth: 360 },
        sequence: { useMaxWidth: false, width: 130, actorMargin: 40 },
        class: { useMaxWidth: false },
    });
    for (const figure of figures) {
        try {
            const { svg } = await mermaid.render(`diagrama-${++diagramCounter}`, figure.dataset.source);
            figure.innerHTML = svg;
            figure.querySelector('svg')?.setAttribute('role', 'img');
        } catch (error) {
            figure.innerHTML = `<p class="text-sm text-traslador">${t.docs.failed}</p>`;
            console.error('Error en un diagrama Mermaid:', error);
        }
    }
};

/** Dibuja los diagramas de `root` y los vuelve a dibujar cuando cambia el tema. */
export const bindDiagrams = (root) => onThemeChange((theme) => { drawDiagrams(root, theme); });
