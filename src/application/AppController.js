import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { ModelLoader } from '../infrastructure/render/ModelLoader.js';

// BASE_URL respeta la opción `base` de Vite (útil si se publica en una subruta, p. ej. GitHub Pages)
const MODEL_URL = `${import.meta.env.BASE_URL}models/cube.glb`;

/** Orquesta la aplicación: crea la escena y carga el modelo. */
export class AppController {
    constructor() {
        this.sceneManager = null;
        this.modelLoader = null;
        this.model = null;
    }

    async init() {
        const container = document.getElementById('canvas-container');
        this.sceneManager = new SceneManager(container);
        this.modelLoader = new ModelLoader(this.sceneManager.scene);

        try {
            this.model = await this.modelLoader.load(MODEL_URL);
            console.log('Modelo cargado:', MODEL_URL);
        } catch (error) {
            console.error('Error al cargar el modelo:', error);
        }
    }
}
