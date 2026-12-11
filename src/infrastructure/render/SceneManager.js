import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createReferenceAxes, disposeReferenceAxes } from './ReferenceAxes.js';
import { KeyboardNavigation } from './KeyboardNavigation.js';

const INITIAL_CAMERA_POSITION = new THREE.Vector3(7, 5, 10);
const INITIAL_TARGET = new THREE.Vector3(0, 0, 0);

/**
 * Crea y mantiene la escena de Three.js (cámara, luces, renderer y bucle de render)
 * dentro de un contenedor del DOM. El canvas se adapta al tamaño del contenedor.
 */
export class SceneManager {
    /**
     * @param {HTMLElement} container Elemento donde se inserta el canvas.
     * @param {object} [options]
     * @param {boolean} [options.interactive] false: el usuario no mueve la cámara (ratón ni teclado),
     *   p. ej. en la historia con scroll, donde la rueda del ratón debe desplazar la página.
     * @param {THREE.Vector3} [options.cameraPosition] Posición inicial de la cámara.
     * @param {THREE.Vector3} [options.target] Punto al que mira la cámara.
     * @param {boolean} [options.showAxes] Mostrar los ejes de referencia y la rejilla.
     */
    constructor(container, { interactive = true, cameraPosition = INITIAL_CAMERA_POSITION, target = INITIAL_TARGET, showAxes = true } = {}) {
        if (!container) throw new Error('SceneManager: no se encontró el contenedor del canvas.');

        this.container = container;
        this.scene = new THREE.Scene();
        this.updateCallbacks = new Set();
        this.initialCameraPosition = cameraPosition.clone();
        this.initialTarget = target.clone();
        this.showAxes = showAxes;

        const { width, height } = this.#getSize();

        this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
        this.camera.position.copy(this.initialCameraPosition);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(width, height);

        // prepend: el contenedor puede tener superposiciones (p. ej. la ayuda de controles)
        this.renderer.domElement.classList.add('block', 'outline-none');
        this.container.prepend(this.renderer.domElement);

        this.#addLights();
        this.axes = createReferenceAxes();
        this.axes.visible = showAxes;
        this.scene.add(this.axes);

        // Permite girar (arrastrar), hacer zoom (rueda) y desplazar la cámara
        this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
        this.orbitControls.enableDamping = true;
        this.orbitControls.target.copy(this.initialTarget);
        this.orbitControls.enabled = interactive;

        // W/A/S/D/Q/E para moverse por la escena, R para volver a la vista inicial
        this.keyboard = interactive
            ? new KeyboardNavigation(this.camera, this.orbitControls, this.renderer.domElement, {
                onReset: () => this.resetView(),
            })
            : null;

        // Mantiene la relación de aspecto correcta cuando cambia el tamaño del contenedor
        this.resizeObserver = new ResizeObserver(() => this.#resize());
        this.resizeObserver.observe(this.container);

        // Timer (no Clock, obsoleto desde three r183): con connect(document) no da un salto de tiempo
        // al volver a una pestaña que estuvo en segundo plano
        this.timer = new THREE.Timer();
        this.timer.connect(document);
        this.renderer.setAnimationLoop((timestamp) => this.#renderFrame(timestamp));
    }

    /**
     * Registra una función que se ejecuta en cada frame antes de renderizar.
     * Recibe (deltaSegundos, tiempoTotalSegundos). Devuelve una función para desregistrarla.
     */
    onUpdate(callback) {
        this.updateCallbacks.add(callback);
        return () => this.updateCallbacks.delete(callback);
    }

    /** Ajusta los colores de la escena al tema de la página. */
    setTheme(theme) {
        this.scene.remove(this.axes);
        disposeReferenceAxes(this.axes);
        this.axes = createReferenceAxes(theme);
        this.axes.visible = this.showAxes;
        this.scene.add(this.axes);
    }

    /** Encuadra una esfera de radio dado centrada en el origen y la deja como vista inicial. */
    frameSphere(radius) {
        const direction = new THREE.Vector3(1, 0.7, 1.4).normalize();
        this.initialCameraPosition.copy(direction.multiplyScalar(radius * 2.2));
        this.initialTarget.set(0, 0, 0);
        this.camera.far = Math.max(1000, radius * 10);
        this.camera.updateProjectionMatrix();
        this.resetView();
    }

    /** Vuelve la cámara a la posición y orientación iniciales. */
    resetView() {
        this.camera.position.copy(this.initialCameraPosition);
        this.orbitControls.target.copy(this.initialTarget);
        this.orbitControls.update();
    }

    /** Detiene el bucle de render y libera los recursos de WebGL. */
    dispose() {
        this.renderer.setAnimationLoop(null);
        this.timer.dispose();
        this.orbitControls.dispose();
        this.keyboard?.dispose();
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

    #resize() {
        const { width, height } = this.#getSize();
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    #renderFrame(timestamp) {
        this.timer.update(timestamp);
        const delta = this.timer.getDelta();
        const elapsed = this.timer.getElapsed();
        for (const callback of this.updateCallbacks) callback(delta, elapsed);
        this.keyboard?.update(delta);
        this.orbitControls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
