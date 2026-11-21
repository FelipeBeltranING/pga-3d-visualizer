// src/infrastructure/ui/DomManager.js
export const DomManager = {
  render: () => {
    const app = document.querySelector('#app');
    app.innerHTML = `
          <div class="min-h-screen flex-col flex items-center justify-center bg-[#171717]">

            <h1 class="my-8 px-4 text-center text-4xl font-bold text-white">3D Geometric Visualizer</h1> 
            <section class="w-full max-w-6xl px-4 flex flex-col lg:flex-row gap-4">
               <div id="canvas-container" class="min-w-0 flex-1 h-[450px] lg:h-[600px] bg-black rounded-2xl border border-white/10 overflow-hidden"></div>
               <aside id="controls-container" class="lg:w-80 shrink-0 rounded-2xl border border-white/10 bg-black/40 p-5 text-gray-300"></aside>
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