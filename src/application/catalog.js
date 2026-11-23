// Opciones que puede elegir el usuario: figuras 3D (.glb en public/models/) y colores.
// Todas las figuras salen de Blender: cube.glb exportado a mano por el equipo y las demás
// generadas por scripts/blender/figuras.py (npm run models). Para añadir otra, exportarla como
// glTF 2.0 (.glb), copiarla a public/models/ y agregar una entrada aquí. Conviene que mida
// 2 unidades (como el cubo, de -1 a 1) para que todas se vean del mismo tamaño.

export const FIGURES = Object.freeze([
    { id: 'cube', name: 'Cubo', file: 'cube.glb' },
    { id: 'suzanne', name: 'Suzanne', file: 'suzanne.glb' }, // la mona de Blender: asimétrica, se ve hacia dónde mira
    { id: 'sphere', name: 'Esfera', file: 'sphere.glb' },
    { id: 'torus', name: 'Toro', file: 'torus.glb' },
    { id: 'torus-knot', name: 'Nudo', file: 'torus-knot.glb' },
    { id: 'icosahedron', name: 'Icosaedro', file: 'icosahedron.glb' },
    { id: 'cone', name: 'Cono', file: 'cone.glb' },
]);

export const COLORS = Object.freeze([
    { id: 'blue', name: 'Azul', hex: '#00a9ff' },
    { id: 'green', name: 'Verde', hex: '#22c55e' },
    { id: 'purple', name: 'Morado', hex: '#a855f7' },
    { id: 'orange', name: 'Naranja', hex: '#f97316' },
    { id: 'red', name: 'Rojo', hex: '#ef4444' },
    { id: 'white', name: 'Blanco', hex: '#e5e7eb' },
]);

export const modelUrl = (figure) => `${import.meta.env.BASE_URL}models/${figure.file}`;
