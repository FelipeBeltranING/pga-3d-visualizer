// Página de inicio. Las secciones "Qué es PGA" y "Cómo funciona" se convertirán en la
// historia contada con scroll; por ahora conservan su contenido provisional.
import { LOGO } from '../SiteHeader.js';
import { FORMULAS } from './VisualizerPage.js';

const BASE = import.meta.env.BASE_URL;

const divider = `<div class="mx-auto my-16 h-px w-full max-w-5xl bg-edge"></div>`;

const placeholderSection = (id, title, text) => `
  <section id="${id}" class="mx-auto flex min-h-[60vh] w-full max-w-5xl flex-col items-center justify-center gap-10 px-4">
    <h2 class="text-3xl font-bold text-fg">${title}</h2>
    <p class="text-xl italic text-subtle">${text}</p>
  </section>`;

export const homePage = () => `
  <main id="main">
    <section class="mx-auto flex min-h-[calc(100vh-4.5rem)] w-full max-w-5xl flex-col items-center justify-center gap-8 px-4 text-center">
      <div class="[&>svg]:h-20 [&>svg]:w-20">${LOGO}</div>
      <div class="space-y-4">
        <p class="text-xs font-semibold uppercase tracking-[0.25em] text-rotor">Álgebra Geométrica Proyectiva · Cl(3,0,1)</p>
        <h1 class="text-4xl font-bold text-fg md:text-6xl">3D Geometric Visualizer</h1>
        <p class="mx-auto max-w-2xl text-lg text-muted">
          Rotación y traslación de figuras 3D con motores PGA: ocho números que la CPU calcula
          y la GPU aplica a cada vértice.
        </p>
      </div>
      <div class="flex justify-center">${FORMULAS}</div>
      <div class="flex flex-wrap justify-center gap-3">
        <a href="${BASE}visualizer.html"
          class="rounded-xl bg-rotor px-6 py-3 font-semibold text-page transition-opacity hover:opacity-90">Abrir el visualizador</a>
        <a href="#about"
          class="rounded-xl border border-edge px-6 py-3 font-semibold text-fg transition-colors hover:bg-chip">Conocer el proyecto ↓</a>
      </div>
    </section>

    ${divider}
    ${placeholderSection('about', 'Sobre el proyecto', 'Aquí va la información del proyecto')}
    ${divider}
    ${placeholderSection('pga', 'Álgebra Geométrica Proyectiva (PGA)', 'Aquí va la información de qué es la PGA')}
    ${divider}
    ${placeholderSection('how', 'Cómo funciona', 'Aquí va la información de cómo funciona el proyecto')}
    ${divider}

    <section id="tools" class="mx-auto flex w-full max-w-5xl flex-col items-center gap-14 px-4">
      <h2 class="text-3xl font-bold text-fg">Tecnologías y herramientas</h2>
      <div class="mb-10 flex flex-wrap items-center justify-center gap-10">
        ${'<div class="card"></div>'.repeat(8)}
      </div>
    </section>

    ${divider}
    ${placeholderSection('developers', 'Desarrolladores', 'Aquí va la información de los desarrolladores')}
  </main>`;
