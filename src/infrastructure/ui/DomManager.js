// src/infrastructure/ui/DomManager.js

// En pantallas grandes el visor y el panel ocupan casi todo el alto de la ventana
const VIEWER_HEIGHT = 'lg:h-[calc(100vh-10rem)] lg:min-h-[600px]';

// Logo: un cubo, la recta de rotación L (ámbar, discontinua) y el giro del rotor R (celeste)
const LOGO = `
  <svg viewBox="0 0 64 64" class="h-14 w-14 shrink-0" aria-hidden="true">
    <g fill="none" stroke-linejoin="round" stroke-width="2.5">
      <path d="M32 12 50 22v20L32 52 14 42V22Z" stroke="#38bdf8"/>
      <path d="M14 22l18 10 18-10M32 32v20" stroke="#38bdf8" opacity=".55"/>
      <path d="M32 2v60" stroke="#fbbf24" stroke-dasharray="4 3"/>
      <path d="M20 8a16 6 0 1 1 3 9" stroke="#f472b6"/>
      <path d="m18 13 5 4 1-6" stroke="#f472b6"/>
    </g>
  </svg>`;

const HEADER = `
  <header class="w-full max-w-[1600px] px-4 pt-8 pb-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
    <div class="flex items-center gap-4">
      ${LOGO}
      <div>
        <p class="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Álgebra Geométrica Proyectiva · Cl(3,0,1)</p>
        <h1 class="text-3xl md:text-4xl font-bold text-white">3D Geometric Visualizer</h1>
        <p class="mt-1 text-sm text-gray-400">Rotación y traslación de figuras 3D con motores PGA: se calculan en la CPU y se aplican en la GPU.</p>
      </div>
    </div>
    <div class="flex flex-wrap gap-2 font-mono text-sm" aria-label="Fórmulas principales">
      <span class="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white">X′ = M X M̃</span>
      <span class="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white">M = <span class="text-pink-400">T</span> · <span class="text-sky-300">R</span></span>
      <span class="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white"><span class="text-sky-300">R</span> = e<sup>−θ/2 <span class="text-amber-300">L</span></sup></span>
    </div>
  </header>`;

const kbd = (key) => `<kbd class="rounded border border-white/20 bg-white/10 px-1.5 font-mono text-[11px] text-white">${key}</kbd>`;

// Ayuda sobre el visor; pointer-events-none para que no bloquee el ratón
const VIEWER_HELP = `
  <div class="pointer-events-none absolute bottom-3 left-3 right-3 hidden md:flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-black/60 px-3 py-2 text-xs text-gray-300 backdrop-blur-sm">
    <span>Arrastrar: girar</span>
    <span>Rueda: zoom</span>
    <span>Clic derecho: desplazar</span>
    <span>Clic en el visor y ${kbd('W')}${kbd('A')}${kbd('S')}${kbd('D')}: moverse</span>
    <span>${kbd('Q')}${kbd('E')}: bajar / subir</span>
    <span>${kbd('Shift')}: rápido</span>
    <span>${kbd('R')}: vista inicial</span>
  </div>`;

export const DomManager = {
  render: () => {
    const app = document.querySelector('#app');
    app.innerHTML = `
          <div class="min-h-screen flex-col flex items-center justify-center">

            ${HEADER}
            <section class="w-full max-w-[1600px] px-4 flex flex-col lg:flex-row gap-4">
               <div id="canvas-container" class="relative min-w-0 flex-1 h-[65vh] min-h-[420px] ${VIEWER_HEIGHT} bg-black rounded-2xl border border-white/10 overflow-hidden focus-within:border-sky-400/50">
                 ${VIEWER_HELP}
               </div>
               <aside id="controls-container" class="lg:w-96 shrink-0 ${VIEWER_HEIGHT} lg:overflow-y-auto rounded-2xl border border-white/10 bg-black/40 p-5 text-gray-300"></aside>
            </section>
            
            
            <section class="w-full py-10"> 
              <div class="border-b border-white/10 shadow-[0_1px_10px_rgba(255,255,255,0.3)]"></div>
            </section> 
            
            <section class="min-h-screen w-full flex flex-col items-center justify-center gap-20">
                
                <h2 class="text-3xl font-bold text-white">About Project</h2> 
                <div id="info-container" class="w-full max-w-5xl flex-col aspect-video flex items-center justify-center">
                    <p class="text-gray-500 italic text-xl">Aqui va la información del proyecto</p>
                </div>
            </section>    

             <section class="w-full py-10"> 
              <div class="border-b border-white/10 shadow-[0_1px_10px_rgba(255,255,255,0.3)]"></div>
            </section> 

            <section class="min-h-screen w-full flex flex-col items-center justify-center gap-20">

                <h2 class="text-3xl font-bold text-white">Projective Geometric Algebra (PGA)</h2> 
                <div id="pga-container" class="w-full max-w-5xl flex-col aspect-video flex items-center justify-center">
                  <p class="text-gray-500 italic text-xl">Aqui va la información de que es la PGA</p>
                </div>
            </section>

            <section class="w-full py-10"> 
              <div class="border-b border-white/10 shadow-[0_1px_10px_rgba(255,255,255,0.3)]"></div>
            </section> 

            <section class="min-h-screen w-full flex flex-col items-center justify-center gap-20">

                <h2 class="text-3xl font-bold text-white">How it Works</h2> 
                <div id="how-it-works-container" class="w-full max-w-5xl flex-col aspect-video flex items-center justify-center">
                  <p class="text-gray-500 italic text-xl">Aqui va la información de como funciona el proyecto</p>
                </div>
            </section>

            <section class="w-full py-10"> 
              <div class="border-b border-white/10 shadow-[0_1px_10px_rgba(255,255,255,0.3)]"></div>
            </section> 

            <section class="min-h-screen w-full flex flex-col items-center justify-center gap-20">
                <h2 class="text-3xl font-bold text-white">Technologies & Tools</h2> 
                <div id="tools-container" class="w-full max-w-4xl flex-wrap flex items-center justify-center gap-10 mb-20">                
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                    <div class="card-dark"></div>
                </div>
            </section>

            <section class="w-full py-10"> 
              <div class="border-b border-white/10 shadow-[0_1px_10px_rgba(255,255,255,0.3)]"></div>
            </section> 

            <section class="min-h-screen w-full flex flex-col items-center justify-center gap-20">

                <h2 class="text-3xl font-bold text-white">Developers</h2> 
                <div id="developers-container" class="w-full max-w-5xl flex-col aspect-video flex items-center justify-center">
                  <p class="text-gray-500 italic text-xl">Aqui va la información de los desarrolladores</p>
                </div>
            </section>
        </div>
       `;
  }
};