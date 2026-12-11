// Plantilla de los archivos HTML: una página por idioma con su <html lang>, título, descripción,
// enlaces hreflang entre versiones y la vista previa para redes (Open Graph). scripts/paginas.mjs
// escribe los archivos y tests/i18n.test.js comprueba que estén al día.
import { LANGUAGES, PAGES, SITE_URL, DEFAULT_LANGUAGE, languageOf } from './languages.js';
import en from './en.js';
import es from './es.js';
import pt from './pt.js';

const DICTIONARIES = { en, es, pt };

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const url = (code, page) => `${SITE_URL}${languageOf(code).dir}${page.file}`;

/** Ruta del archivo fuente de una página en un idioma (p. ej. 'es/laboratorio.html'). */
export const htmlPath = (code, page) => `${languageOf(code).dir}${page.html}`;

/** Todas las páginas de todos los idiomas: [{ code, page, path }]. */
export const allPages = () => LANGUAGES.flatMap(({ code }) => PAGES.map((page) => ({ code, page, path: htmlPath(code, page) })));

/** HTML completo de `page` en el idioma `code`. */
export const renderHtml = (code, page) => {
    const t = DICTIONARIES[code];
    const meta = t.meta[page.id];
    const language = languageOf(code);
    const image = `${SITE_URL}capturas/${code === 'es' ? '' : `${code}/`}historia.jpg`;
    const alternates = LANGUAGES.map((l) => `  <link rel="alternate" hreflang="${l.code}" href="${url(l.code, page)}" />`).join('\n');
    return `<!doctype html>
<html lang="${code}">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escape(meta.title)}</title>
  <meta name="description" content="${escape(meta.description)}" />
  <link rel="canonical" href="${url(code, page)}" />
${alternates}
  <link rel="alternate" hreflang="x-default" href="${url(DEFAULT_LANGUAGE, page)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="3D Geometric Visualizer" />
  <meta property="og:title" content="${escape(meta.title)}" />
  <meta property="og:description" content="${escape(meta.description)}" />
  <meta property="og:url" content="${url(code, page)}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:alt" content="${escape(t.meta.imageAlt)}" />
  <meta property="og:locale" content="${language.ogLocale}" />
${LANGUAGES.filter((l) => l.code !== code).map((l) => `  <meta property="og:locale:alternate" content="${l.ogLocale}" />`).join('\n')}
  <meta name="twitter:card" content="summary_large_image" />
  <!-- Aplica el tema guardado (o el del sistema) antes de pintar, para evitar un parpadeo -->
  <script>
    try {
      const saved = localStorage.getItem('pga-theme');
      const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.toggle('dark', dark);
    } catch { document.documentElement.classList.add('dark'); }
  </script>
</head>

<body>
  <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-panel focus:px-4 focus:py-2 focus:text-fg">${t.common.skip}</a>
  <div id="app"></div>
  <script type="module" src="/src/entries/${page.entry}.js"></script>
</body>

</html>
`;
};
