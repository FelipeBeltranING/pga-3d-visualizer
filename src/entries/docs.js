// Entrada de la página de documentación (documentacion.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { docsPage } from '../infrastructure/ui/pages/DocsPage.js';
import { bindDiagrams } from '../infrastructure/ui/markdownView.js';
import { t, lang, LANGUAGES } from '../i18n/index.js';

// Cada idioma tiene su README y sus diagramas en la misma carpeta que sus páginas: docs/ (inglés,
// el README que muestra GitHub), docs/es/ y docs/pt/. ?raw incluye
// el texto tal cual (así la página siempre muestra la versión actual) y solo se descarga el del
// idioma de la página.
const SOURCES = import.meta.glob('../../docs/**/*.md', { query: '?raw', import: 'default' });
const folder = `docs/${LANGUAGES.find((l) => l.code === lang).dir}`;
const load = (file) => SOURCES[`../../${folder}${file}`]();

// La línea con los enlaces a las otras traducciones sirve en GitHub; en el sitio ya está el selector
const withoutLanguageLinks = (markdown) => markdown.split('\n').filter((line) => !line.includes('<!-- idiomas -->')).join('\n');

const [diagrams, readme] = (await Promise.all([load('DIAGRAMAS.md'), load('README.md')])).map(withoutLanguageLinks);

document.querySelector('#app').innerHTML = siteHeader('docs') + docsPage([
    { title: t.docs.diagrams, file: 'DIAGRAMAS.md', markdown: diagrams, idPrefix: 'diagramas-' },
    { title: t.docs.readme, file: 'README.md', markdown: readme, idPrefix: 'readme-' },
], { folder });
bindSiteHeader();
bindDiagrams(document.querySelector('#main'));

// Si se llega con un enlace a una sección (#...), ir a ella después de pintar
if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
