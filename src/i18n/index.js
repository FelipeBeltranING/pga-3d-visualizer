// Idioma de la página actual y sus textos. El idioma sale de <html lang>, que fija cada archivo
// HTML (ver src/i18n/html.js); fuera del navegador (pruebas) se usa el inglés.
import en from './en.js';
import es from './es.js';
import pt from './pt.js';
import { LANGUAGES, PAGES, DEFAULT_LANGUAGE, languageOf } from './languages.js';

export const DICTIONARIES = Object.freeze({ en, es, pt });

const BASE = import.meta.env?.BASE_URL ?? '/';
const htmlLang = globalThis.document?.documentElement.lang;

export const lang = htmlLang in DICTIONARIES ? htmlLang : DEFAULT_LANGUAGE;
export const t = DICTIONARIES[lang];
export const locale = languageOf(lang).locale;

/** Rellena los {marcadores} de un texto: fill('Hola {name}', { name: 'Ana' }). */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);

/** Número con separador de miles del idioma (10,000 / 10.000). */
export const formatNumber = (n) => Math.round(n).toLocaleString(locale);

/** Enlace a una página del sitio, en el idioma actual o en otro. */
export const pageHref = (id, code = lang) => {
    const page = PAGES.find((p) => p.id === id);
    return `${BASE}${languageOf(code).dir}${page.file}`;
};

export { LANGUAGES };
