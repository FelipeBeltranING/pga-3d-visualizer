// npm run paginas: escribe los archivos HTML de cada página en cada idioma (index.html,
// es/index.html, pt/index.html...) a partir de src/i18n/html.js. Después de cambiar un título o
// una descripción en src/i18n/*.js, vuelve a ejecutarlo; las pruebas avisan si se olvida.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPages, renderHtml } from '../src/i18n/html.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const { code, page, path } of allPages()) {
    const file = join(ROOT, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderHtml(code, page));
    console.log(`  ${path}`);
}
