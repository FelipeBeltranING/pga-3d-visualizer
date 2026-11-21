// Genera figuras de prueba en formato .glb (glTF 2.0 binario) dentro de public/models/.
//
// Son provisionales mientras se exportan los modelos definitivos desde Blender
// (Archivo → Exportar → glTF 2.0 (.glb)). Para regenerarlas:
//   npm run models
//
// La geometría la calcula Three.js y el archivo .glb se escribe a mano siguiendo la
// especificación glTF 2.0, sin dependencias del navegador.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const OUTPUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models');

// Mismo tamaño que el cubo de Blender (de -1 a 1 en cada eje)
const FIGURES = [
    { file: 'sphere.glb', name: 'Esfera', geometry: () => new THREE.SphereGeometry(1.1, 48, 32) },
    { file: 'torus.glb', name: 'Toro', geometry: () => new THREE.TorusGeometry(0.85, 0.35, 32, 64) },
    { file: 'torus-knot.glb', name: 'Nudo', geometry: () => new THREE.TorusKnotGeometry(0.75, 0.25, 160, 24) },
    { file: 'icosahedron.glb', name: 'Icosaedro', geometry: () => new THREE.IcosahedronGeometry(1.2), flat: true },
    { file: 'cone.glb', name: 'Cono', geometry: () => new THREE.ConeGeometry(1, 2, 48), flat: true },
];

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"
const FLOAT = 5126;
const UNSIGNED_INT = 5125;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;

const pad4 = (n) => (n + 3) & ~3;

/** Caras planas: cada triángulo con sus propios vértices y su normal. */
const toFlatShaded = (geometry) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    flat.deleteAttribute('normal');
    flat.computeVertexNormals();
    return flat;
};

const minMax = (array) => {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < array.length; i += 3) {
        for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], array[i + k]);
            max[k] = Math.max(max[k], array[i + k]);
        }
    }
    return { min, max };
};

const toGlb = (name, geometry) => {
    const positions = new Float32Array(geometry.getAttribute('position').array);
    const normals = new Float32Array(geometry.getAttribute('normal').array);
    const indices = geometry.index ? new Uint32Array(geometry.index.array) : null;

    const views = [
        { data: positions, target: ARRAY_BUFFER },
        { data: normals, target: ARRAY_BUFFER },
        ...(indices ? [{ data: indices, target: ELEMENT_ARRAY_BUFFER }] : []),
    ];

    let offset = 0;
    const bufferViews = views.map(({ data, target }) => {
        const view = { buffer: 0, byteOffset: offset, byteLength: data.byteLength, target };
        offset = pad4(offset + data.byteLength);
        return view;
    });
    const binLength = offset;

    const vertexCount = positions.length / 3;
    const accessors = [
        { bufferView: 0, componentType: FLOAT, count: vertexCount, type: 'VEC3', ...minMax(positions) },
        { bufferView: 1, componentType: FLOAT, count: vertexCount, type: 'VEC3' },
        ...(indices ? [{ bufferView: 2, componentType: UNSIGNED_INT, count: indices.length, type: 'SCALAR' }] : []),
    ];

    const gltf = {
        asset: { version: '2.0', generator: 'scripts/generate-models.mjs' },
        scene: 0,
        scenes: [{ nodes: [0] }],
        nodes: [{ mesh: 0, name }],
        meshes: [{
            name,
            primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, ...(indices ? { indices: 2 } : {}), material: 0 }],
        }],
        materials: [{
            name: 'Material',
            doubleSided: true,
            pbrMetallicRoughness: { baseColorFactor: [0.8, 0.8, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.5 },
        }],
        accessors,
        bufferViews,
        buffers: [{ byteLength: binLength }],
    };

    // Chunk JSON (relleno con espacios) + chunk BIN (relleno con ceros), alineados a 4 bytes
    const jsonBytes = Buffer.from(JSON.stringify(gltf));
    const jsonChunk = Buffer.alloc(pad4(jsonBytes.length), 0x20);
    jsonBytes.copy(jsonChunk);

    const binChunk = Buffer.alloc(binLength);
    views.forEach(({ data }, i) => Buffer.from(data.buffer, data.byteOffset, data.byteLength).copy(binChunk, bufferViews[i].byteOffset));

    const header = Buffer.alloc(12);
    const totalLength = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
    header.writeUInt32LE(GLB_MAGIC, 0);
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(totalLength, 8);

    const chunkHeader = (length, type) => {
        const h = Buffer.alloc(8);
        h.writeUInt32LE(length, 0);
        h.writeUInt32LE(type, 4);
        return h;
    };

    return Buffer.concat([
        header,
        chunkHeader(jsonChunk.length, CHUNK_JSON), jsonChunk,
        chunkHeader(binChunk.length, CHUNK_BIN), binChunk,
    ]);
};

mkdirSync(OUTPUT_DIR, { recursive: true });
for (const { file, name, geometry, flat } of FIGURES) {
    let g = geometry();
    if (flat) g = toFlatShaded(g);
    const glb = toGlb(name, g);
    writeFileSync(join(OUTPUT_DIR, file), glb);
    console.log(`${file.padEnd(18)} ${(glb.length / 1024).toFixed(1).padStart(7)} KB`);
}
