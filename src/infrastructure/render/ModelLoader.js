import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';

export class ModelLoader {
    constructor(scene) {
        this.loader = new GLTFLoader();
        this.scene = scene;
    }

    prueba() {
        const geometry = new THREE.BoxGeometry(5, 5, 5);
        const material = new THREE.MeshStandardMaterial({ color: 0xff0000 });
        const testCube = new THREE.Mesh(geometry, material);
        this.scene.add(testCube);
    }
    load(path) {
        this.loader.load(path, (gltf) => {
            const model = gltf.scene;
            model.scale.set(1.5, 1.5, 1.5);
            model.position.set(0, 0, 0);
            model.traverse((node) => {
                if (node.isMesh) {
                    node.material.color.set(0x00a9ff);
                }
            });
            this.scene.add(model);
            console.log("Modelo cargado:", path);
        }, undefined, (error) => {
            console.error("Error al cargar el modelo:", error);
        }
        );
    }

} 