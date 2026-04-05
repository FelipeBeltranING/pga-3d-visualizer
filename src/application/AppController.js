

import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { ModelLoader } from '../infrastructure/render/ModelLoader.js';

export class AppController {
    constructor() {
        this.sceneManager = new SceneManager();
        this.modelLoader = new ModelLoader(this.sceneManager.scene);

        console.log("AppController instanciado");
    }

    init() {

        this.sceneManager = new SceneManager();

        if (this.sceneManager.scene) {
            this.modelLoader = new ModelLoader(this.sceneManager.scene);
            this.modelLoader.load('/assets/models/cube.glb');
            //this.modelLoader.prueba();
        }


        console.log("AppController iniciado");

    }
}