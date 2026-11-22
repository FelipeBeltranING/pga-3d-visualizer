import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Crea y mantiene la escena de Three.js (cámara, luces, renderer y bucle de render)
 * dentro de un contenedor del DOM. El canvas se adapta al tamaño del contenedor.
 */
export class SceneManager {
    /** @param {HTMLElement} container Elemento donde se inserta el canvas. */
    constructor(container) {
        if (!container) throw new Error('SceneManager: no se encontró el contenedor del canvas.');

        this.container = container;
        this.scene = new THREE.Scene();
        this.updateCallbacks = new Set();

        const { width, height } = this.#getSize();

        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.set(7, 5, 10);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(width, height);

        this.container.replaceChildren(this.renderer.domElement);

        this.#addLights();
        this.#addReferenceHelpers();

        // Permite girar (arrastrar), hacer zoom (rueda) y desplazar la cámara
        this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
        this.orbitControls.enableDamping = true;

        // Mantiene la relación de aspecto correcta cuando cambia el tamaño del contenedor
        this.resizeObserver = new ResizeObserver(() => this.#resize());
        this.resizeObserver.observe(this.container);

        this.clock = new THREE.Clock();
        this.renderer.setAnimationLoop(() => this.#renderFrame());
    }

    /**
     * Registra una función que se ejecuta en cada frame antes de renderizar.
     * Recibe (deltaSegundos, tiempoTotalSegundos). Devuelve una función para desregistrarla.
     */
    onUpdate(callback) {
        this.updateCallbacks.add(callback);
        return () => this.updateCallbacks.delete(callback);
    }

    /** Detiene el bucle de render y libera los recursos de WebGL. */
    dispose() {
        this.renderer.setAnimationLoop(null);
        this.orbitControls.dispose();
        this.resizeObserver.disconnect();
        this.renderer.dispose();
        this.renderer.domElement.remove();
    }

    #getSize() {
        return {
            width: this.container.clientWidth || 800,
            height: this.container.clientHeight || 600,
        };
    }

    #addLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8); // Luz suave general
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1);
        dirLight.position.set(5, 5, 5);
        this.scene.add(dirLight);
    }

    /** Ejes y rejilla fijos en el origen: referencia para ver la rotación y la traslación. */
    #addReferenceHelpers() {
        const grid = new THREE.GridHelper(10, 10, 0x444444, 0x2a2a2a);
        grid.position.y = -2.5;
        this.scene.add(grid);
        this.scene.add(new THREE.AxesHelper(3)); // X rojo, Y verde, Z azul
    }

    #resize() {
        const { width, height } = this.#getSize();
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    #renderFrame() {
        const delta = this.clock.getDelta();
        const elapsed = this.clock.elapsedTime;
        for (const callback of this.updateCallbacks) callback(delta, elapsed);
        this.orbitControls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
