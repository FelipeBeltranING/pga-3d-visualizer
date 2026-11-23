import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

// Sitio de varias páginas: cada .html es una entrada independiente
const page = (file) => resolve(import.meta.dirname, file);

export default defineConfig({
    plugins: [tailwindcss(), glsl()],
    build: {
        rolldownOptions: {
            input: {
                home: page('index.html'),
                visualizer: page('visualizer.html'),
                lab: page('laboratorio.html'),
                experiments: page('experimentos.html'),
                docs: page('documentacion.html'),
            },
        },
    },
});
