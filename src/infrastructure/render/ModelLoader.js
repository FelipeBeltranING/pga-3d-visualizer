import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DEFAULT_COLOR = 0x00a9ff;

/** Carga modelos glTF/GLB y los agrega a la escena. */
export class ModelLoader {
    /** @param {import('three').Scene} scene */
    constructor(scene) {
        this.loader = new GLTFLoader();
        this.scene = scene;
    }

    /**
     * Carga un modelo, lo agrega a la escena y lo devuelve.
     * @param {string} path Ruta del archivo .glb/.gltf (relativa a la carpeta public/).
     * @param {{ scale?: number, color?: number }} [options]
     * @returns {Promise<import('three').Object3D>}
     */
    async load(path, { scale = 1.5, color = DEFAULT_COLOR } = {}) {
        const gltf = await this.loader.loadAsync(path);
        const model = gltf.scene;

        model.scale.setScalar(scale);
        model.position.set(0, 0, 0);
        model.traverse((node) => {
            if (!node.isMesh) return;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => material.color?.set(color));
        });

        this.scene.add(model);
        return model;
    }
}
