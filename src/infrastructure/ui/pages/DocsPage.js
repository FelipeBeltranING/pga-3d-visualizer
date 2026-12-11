// Página de documentación: los diagramas del proyecto y el README, con un índice lateral.
import { renderMarkdown } from '../markdownView.js';
import { t, fill } from '../../../i18n/index.js';

/**
 * @param {{ title: string, file: string, markdown: string, idPrefix: string }[]} documents
 *   Cada documento se muestra como una sección; su título # pasa a ser ## en la página.
 *   Los enlaces de un documento a otro (p. ej. "DIAGRAMAS.md") llevan a su sección.
 * @param {{ folder?: string }} [options] Carpeta de los documentos del idioma (p. ej. 'docs/es/').
 */
export const docsPage = (documents, { folder = 'docs/' } = {}) => {
    const options = (doc) => ({ idPrefix: doc.idPrefix, headingOffset: 1 });
    const links = Object.fromEntries(documents.map((doc) => {
        const first = renderMarkdown(doc.markdown, options(doc)).headings[0];
        return [doc.file, first ? `#${first.id}` : '#main'];
    }));
    const rendered = documents.map((doc) => ({
        ...doc,
        ...renderMarkdown(doc.markdown, { ...options(doc), links }),
    }));

    const toc = rendered.map(({ headings }) => `
      <ul class="space-y-1">
        ${headings.filter((h) => h.depth <= 3).map((h) => `
          <li class="${h.depth === 3 ? 'pl-3' : 'pt-2 font-medium text-fg'}">
            <a href="#${h.id}" class="block rounded px-2 py-1 hover:bg-chip ${h.depth === 3 ? 'text-muted' : ''}">${h.text}</a>
          </li>`).join('')}
      </ul>`).join('');

    return `
      <main id="main" class="frame pb-16 pt-10">
        <header class="mb-14 max-w-4xl">
          <h1 class="text-head text-fg">${t.docs.title}</h1>
          <p class="mt-6 max-w-[60ch] text-lg text-muted">${fill(t.docs.intro, {
              diagrams: `<code>${folder}DIAGRAMAS.md</code>`,
              readme: `<code>${folder}README.md</code>`,
          })}</p>
        </header>
        <div class="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="${t.docs.toc}"
            class="text-sm lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:max-h-[calc(100vh-var(--header-h)-2rem)] lg:self-start lg:overflow-y-auto">
            <p class="mb-2 text-sm text-subtle">${t.docs.contents}</p>
            ${toc}
          </nav>
          <div class="min-w-0 space-y-16">
            ${rendered.map(({ html }) => `<article class="doc-content">${html}</article>`).join('')}
          </div>
        </div>
      </main>`;
};
