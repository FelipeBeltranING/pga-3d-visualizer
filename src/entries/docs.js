// Entrada de la página de documentación (documentacion.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { docsPage } from '../infrastructure/ui/pages/DocsPage.js';
import { bindDiagrams } from '../infrastructure/ui/markdownView.js';
// ?raw: Vite incluye el texto del archivo tal cual; así la página siempre muestra la versión actual
import diagrams from '../../docs/DIAGRAMAS.md?raw';
import readme from '../../docs/README.md?raw';

document.querySelector('#app').innerHTML = siteHeader('docs') + docsPage([
    { title: 'Diagramas', file: 'DIAGRAMAS.md', markdown: diagrams, idPrefix: 'diagramas-' },
    { title: 'README', file: 'README.md', markdown: readme, idPrefix: 'readme-' },
]);
bindSiteHeader();
bindDiagrams(document.querySelector('#main'));

// Si se llega con un enlace a una sección (#...), ir a ella después de pintar
if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
