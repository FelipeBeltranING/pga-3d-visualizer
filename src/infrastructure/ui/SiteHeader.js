// Encabezado común a todas las páginas: logo, navegación y selector de tema.
import { getTheme, toggleTheme, onThemeChange } from './theme.js';

const BASE = import.meta.env.BASE_URL;

/** Páginas del sitio. `ready: false` se muestra como "Próximamente" y no es un enlace. */
const PAGES = [
    { id: 'home', label: 'Inicio', href: `${BASE}` },
    { id: 'visualizer', label: 'Visualizador', href: `${BASE}visualizer.html` },
    { id: 'lab', label: 'Laboratorio', href: `${BASE}laboratorio.html` },
    { id: 'experiments', label: 'Experimentos', href: `${BASE}experimentos.html` },
    { id: 'docs', label: 'Documentación', href: `${BASE}documentacion.html` },
];

// Logo: un cubo, la recta de rotación L (discontinua) y el giro del rotor R
export const LOGO = `
  <svg viewBox="0 0 64 64" class="h-10 w-10 shrink-0" aria-hidden="true">
    <g fill="none" stroke-linejoin="round" stroke-width="2.5">
      <path d="M32 12 50 22v20L32 52 14 42V22Z" stroke="var(--rotor)"/>
      <path d="M14 22l18 10 18-10M32 32v20" stroke="var(--rotor)" opacity=".55"/>
      <path d="M32 2v60" stroke="var(--recta)" stroke-dasharray="4 3"/>
      <path d="M20 8a16 6 0 1 1 3 9" stroke="var(--traslador)"/>
      <path d="m18 13 5 4 1-6" stroke="var(--traslador)"/>
    </g>
  </svg>`;

const SUN = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
const MOON = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`;

const navItem = ({ id, label, href, ready = true }, active) => {
    if (!ready) {
        return `<span class="flex items-center gap-1.5 rounded-lg px-3 py-2 text-subtle" title="Próximamente">
            ${label}<span class="rounded bg-chip px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Pronto</span></span>`;
    }
    const current = id === active;
    return `<a href="${href}" ${current ? 'aria-current="page"' : ''}
        class="rounded-lg px-3 py-2 transition-colors ${current ? 'bg-chip font-semibold text-fg' : 'text-muted hover:bg-chip hover:text-fg'}">${label}</a>`;
};

/**
 * Devuelve el HTML del encabezado.
 * @param {'home' | 'visualizer' | 'lab' | 'experiments' | 'docs'} active Página actual.
 */
export const siteHeader = (active) => `
  <header class="sticky top-0 z-40 border-b border-edge bg-page/80 backdrop-blur-md">
    <!-- Celular: logo y tema arriba, navegación abajo en una fila deslizable. Escritorio: todo en una fila -->
    <div class="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
      <a href="${BASE}" class="flex items-center gap-3" aria-label="Inicio: 3D Geometric Visualizer">
        ${LOGO}
        <span class="leading-tight">
          <span class="block text-[11px] font-semibold uppercase tracking-[0.2em] text-rotor">PGA · Cl(3,0,1)</span>
          <span class="block text-lg font-bold text-fg">3D Geometric Visualizer</span>
        </span>
      </a>
      <button type="button" data-theme-toggle
        class="rounded-lg border border-edge p-2 text-fg transition-colors hover:bg-chip md:order-last"></button>
      <nav aria-label="Principal"
        class="order-last -mx-1 flex w-full flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap text-sm md:order-none md:mx-0 md:ml-auto md:w-auto">
        ${PAGES.map((p) => navItem(p, active)).join('')}
      </nav>
    </div>
  </header>`;

/** Conecta el botón de tema del encabezado. Llamar después de insertar el HTML. */
export const bindSiteHeader = (root = document) => {
    // Publica la altura real del encabezado (cambia en celular) para que los elementos
    // fijos de la página (p. ej. la escena de la historia) se acomoden debajo
    const header = root.querySelector('header');
    if (header) {
        new ResizeObserver(() => {
            document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
        }).observe(header);
    }

    const button = root.querySelector('[data-theme-toggle]');
    if (!button) return;
    button.addEventListener('click', toggleTheme);
    onThemeChange((theme) => {
        const dark = theme === 'dark';
        // El icono muestra el tema al que se va a cambiar
        button.innerHTML = dark ? SUN : MOON;
        button.setAttribute('aria-label', dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
        button.title = button.getAttribute('aria-label');
    });
    return getTheme();
};
