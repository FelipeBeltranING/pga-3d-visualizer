// Idiomas y páginas del sitio. Sin dependencias del navegador: lo usan también el build
// (vite.config.js), el generador de páginas (scripts/paginas.mjs) y las pruebas.
//
// El inglés va en la raíz y los demás en su carpeta (/es/, /pt/), como en la web de chasles. Los
// nombres de archivo no cambian entre idiomas: así los enlaces que ya se compartieron siguen vivos.

export const SITE_URL = 'https://felipebeltraning.github.io/pga-3d-visualizer/';

export const LANGUAGES = Object.freeze([
    { code: 'en', dir: '', name: 'English', locale: 'en-US', ogLocale: 'en_US' },
    { code: 'es', dir: 'es/', name: 'Español', locale: 'es-CO', ogLocale: 'es_CO' },
    { code: 'pt', dir: 'pt/', name: 'Português', locale: 'pt-BR', ogLocale: 'pt_BR' },
]);

export const DEFAULT_LANGUAGE = 'en';

/** file: ruta pública ('' es la portada); html: archivo fuente; entry: script de src/entries/. */
export const PAGES = Object.freeze([
    { id: 'home', file: '', html: 'index.html', entry: 'home' },
    { id: 'visualizer', file: 'visualizer.html', html: 'visualizer.html', entry: 'visualizer' },
    { id: 'lab', file: 'laboratorio.html', html: 'laboratorio.html', entry: 'lab' },
    { id: 'experiments', file: 'experimentos.html', html: 'experimentos.html', entry: 'experiments' },
    { id: 'docs', file: 'documentacion.html', html: 'documentacion.html', entry: 'docs' },
]);

export const languageOf = (code) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
