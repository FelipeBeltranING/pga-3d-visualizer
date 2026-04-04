// src/infrastructure/ui/DomManager.js
export const DomManager = {
  render: () => {
    const app = document.querySelector('#app');
    app.innerHTML = `
          <div class="min-h-screen flex-col flex items-center justify-center bg-[#171717]">

            <h1 class="text-4xl font-bold text-white">3D Geometric Visualizer</h1> 
            <section class="w-full flex items-center justify-center">
            
               <div id="canvas-container" class="w-full max-w-5xl aspect-video max-h-[85vh] bg-black rounded-2xl  border border-white/10 flex items-center justify-center">
                        <span class="text-gray-500 italic text-xl">Aquí vivirá la figura 3D</span>
                    </div>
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
