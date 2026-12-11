import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';
import { allPages } from './src/i18n/html.js';

// Sitio de varias páginas: cada .html es una entrada independiente, una por página y por idioma
// (index.html, es/index.html, pt/index.html...). Los genera `npm run paginas`.
const input = Object.fromEntries(allPages().map(({ code, page, path }) => [
    `${code}-${page.id}`, resolve(import.meta.dirname, path),
]));

export default defineConfig({
    plugins: [tailwindcss(), glsl()],
    build: {
        rolldownOptions: {
            input,
        },
    },
});
