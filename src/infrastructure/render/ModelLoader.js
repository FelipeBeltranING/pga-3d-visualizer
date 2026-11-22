import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Carga modelos glTF/GLB (p. ej. exportados desde Blender) y los guarda en caché. */
export class ModelLoader {
    constructor() {
        this.loader = new GLTFLoader();
        this.cache = new Map();
    }

    /**
     * Carga un modelo. Si ya se cargó antes, devuelve el mismo objeto sin volver a descargarlo.
     * No lo agrega a la escena: eso lo decide quien lo usa.
     * @param {string} path Ruta del archivo .glb/.gltf (relativa a la carpeta public/).
     * @param {{ scale?: number }} [options]
     * @returns {Promise<import('three').Object3D>}
     */
    load(path, { scale = 1.5 } = {}) {
        if (!this.cache.has(path)) {
            const promise = this.loader.loadAsync(path).then((gltf) => {
                const model = gltf.scene;
                model.scale.setScalar(scale);
                model.position.set(0, 0, 0);
                return model;
            });
            // Si falla, se saca de la caché para poder reintentar
            promise.catch(() => this.cache.delete(path));
            this.cache.set(path, promise);
        }
        return this.cache.get(path);
    }

    /**
     * Cambia el color de todas las mallas del modelo.
     * @param {import('three').Object3D} model
     * @param {import('three').ColorRepresentation} color
     */
    static setColor(model, color) {
        model.traverse((node) => {
            if (!node.isMesh) return;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => material.color?.set(color));
        });
    }
}
