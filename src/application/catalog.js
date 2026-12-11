// Opciones que puede elegir el usuario: figuras 3D (.glb en public/models/) y colores.
// Todas las figuras salen de Blender: cube.glb exportado a mano por el equipo y las demás
// generadas por scripts/blender/figuras.py (npm run models). Para añadir otra, exportarla como
// glTF 2.0 (.glb), copiarla a public/models/ y agregar una entrada aquí. Conviene que mida
// 2 unidades (como el cubo, de -1 a 1) para que todas se vean del mismo tamaño.

import { t } from '../i18n/index.js';

// Los nombres que ve el usuario salen del idioma de la página (src/i18n/)
const named = (list, names) => Object.freeze(list.map((item) => Object.freeze({ ...item, name: names[item.id] })));

export const FIGURES = named([
    { id: 'cube', file: 'cube.glb' },
    { id: 'suzanne', file: 'suzanne.glb' }, // la mona de Blender: asimétrica, se ve hacia dónde mira
    { id: 'sphere', file: 'sphere.glb' },
    { id: 'torus', file: 'torus.glb' },
    { id: 'torus-knot', file: 'torus-knot.glb' },
    { id: 'icosahedron', file: 'icosahedron.glb' },
    { id: 'cone', file: 'cone.glb' },
], t.catalog.figures);

export const COLORS = named([
    { id: 'blue', hex: '#00a9ff' },
    { id: 'green', hex: '#22c55e' },
    { id: 'purple', hex: '#a855f7' },
    { id: 'orange', hex: '#f97316' },
    { id: 'red', hex: '#ef4444' },
    { id: 'white', hex: '#e5e7eb' },
], t.catalog.colors);

export const modelUrl = (figure) => `${import.meta.env.BASE_URL}models/${figure.file}`;
