// Encabezado común a todas las páginas: logo, navegación, idioma y tema.
import { getTheme, toggleTheme, onThemeChange } from './theme.js';
import { t, lang, pageHref, LANGUAGES } from '../../i18n/index.js';
import { PAGES as SITE_PAGES } from '../../i18n/languages.js';

/** Páginas del sitio. `ready: false` se muestra como "Próximamente" y no es un enlace. */
const PAGES = SITE_PAGES.map(({ id }) => ({ id, label: t.header.nav[id], href: pageHref(id) }));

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
        return `<span class="flex items-center gap-1.5 rounded-lg px-3 py-2 text-subtle" title="${t.header.soon}">
            ${label}<span class="bg-chip px-1.5 py-0.5 text-xs">${t.header.soonBadge}</span></span>`;
    }
    const current = id === active;
    return `<a href="${href}" ${current ? 'aria-current="page"' : ''}
        class="nav-link ${current ? 'font-medium' : 'text-subtle hover:text-fg'}">${label}</a>`;
};

// Selector de idioma: la misma página en cada idioma, con el código corto visible y el nombre
// completo para lectores de pantalla y al pasar el ratón
const languageSwitch = (active) => `
  <nav aria-label="${t.header.language}" class="flex items-center bg-panel p-1 text-sm">
    ${LANGUAGES.map((l) => (l.code === lang
        ? `<span aria-current="true" class="bg-fg px-2 py-1 font-medium uppercase text-page" lang="${l.code}" title="${l.name}"><span class="sr-only">${l.name}</span><span aria-hidden="true">${l.code}</span></span>`
        : `<a href="${pageHref(active, l.code)}" hreflang="${l.code}" lang="${l.code}" title="${l.name}"
            class="px-2 py-1 uppercase text-subtle transition-colors hover:bg-chip hover:text-fg"><span class="sr-only">${l.name}</span><span aria-hidden="true">${l.code}</span></a>`)).join('')}
  </nav>`;

/**
 * Devuelve el HTML del encabezado.
 * @param {'home' | 'visualizer' | 'lab' | 'experiments' | 'docs'} active Página actual.
 */
export const siteHeader = (active) => `
  <header class="sticky top-0 z-40 bg-page">
    <!-- La rosca de chasles, en movimiento, como banda de arriba -->
    <div class="thread" aria-hidden="true"><div class="thread-bars">${'<span></span>'.repeat(90)}</div></div>
    <!-- Celular: logo y tema arriba; idioma y navegación (deslizable) abajo. Escritorio: todo en una fila -->
    <div class="frame flex flex-wrap items-center gap-x-4 gap-y-2 py-3 md:gap-x-6">
      <a href="${pageHref('home')}" class="mr-auto flex items-center gap-3 md:order-1" aria-label="${t.header.homeLink}">
        ${LOGO}
        <span class="text-xl font-medium leading-none tracking-[-0.04em] text-fg">3D Geometric Visualizer</span>
      </a>
      <button type="button" data-theme-toggle
        class="bg-panel p-2 text-fg transition-colors hover:bg-chip md:order-4"></button>
      <div class="basis-full md:hidden" aria-hidden="true"></div>
      <div class="shrink-0 md:order-3">${languageSwitch(active)}</div>
      <nav aria-label="${t.header.mainNav}"
        class="flex min-w-0 flex-1 flex-nowrap items-center gap-6 overflow-x-auto whitespace-nowrap md:order-2 md:flex-none">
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
        button.setAttribute('aria-label', dark ? t.header.toLight : t.header.toDark);
        button.title = button.getAttribute('aria-label');
    });
    return getTheme();
};
