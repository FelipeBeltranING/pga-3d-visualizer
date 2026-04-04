import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export class ModelLoader {
    constructor(scene) {
        this.loader = new GLTFLoader();
        this.scene = scene;
    }

    load(path) {
        this.loader.load(path, (gltf) => {
                const model = gltf.scene;
                model.scale.set(1, 1, 1); 
                model.position.set(0, 0, 0);
                this.scene.add(model);
                console.log("Modelo cargado:", path);
            }, undefined, (error) => {
                console.error("Error al cargar el modelo:", error);
            }
        );
    }
}7