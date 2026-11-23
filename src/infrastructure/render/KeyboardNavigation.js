import * as THREE from 'three';

const SPEED = 4; // unidades por segundo
const FAST_MULTIPLIER = 3; // con Shift

// event.code = posición física de la tecla, así funciona igual en teclados QWERTY y AZERTY
const MOVES = {
    KeyW: { forward: 1 },
    KeyS: { forward: -1 },
    KeyD: { right: 1 },
    KeyA: { right: -1 },
    KeyE: { up: 1 },
    KeyQ: { up: -1 },
};

/**
 * Moverse por la escena con el teclado, como en un editor 3D o un videojuego:
 * W/S adelante/atrás, A/D izquierda/derecha, Q/E bajar/subir, Shift más rápido
 * y R para volver a la vista inicial.
 *
 * Mueve la cámara y el punto al que mira (target de OrbitControls) juntos, así el
 * ratón sigue girando alrededor del nuevo punto. Solo responde cuando el visor tiene
 * el foco (después de hacer clic en él), para no interferir con el resto de la página.
 */
export class KeyboardNavigation {
    #pressed = new Set();
    #forward = new THREE.Vector3();
    #right = new THREE.Vector3();
    #offset = new THREE.Vector3();

    /**
     * @param {THREE.PerspectiveCamera} camera
     * @param {import('three/addons/controls/OrbitControls.js').OrbitControls} orbitControls
     * @param {HTMLElement} element Elemento que recibe el foco y las teclas (el canvas).
     * @param {{ onReset?: () => void }} [options]
     */
    constructor(camera, orbitControls, element, { onReset } = {}) {
        this.camera = camera;
        this.orbitControls = orbitControls;
        this.element = element;

        element.tabIndex = 0; // un <canvas> no recibe foco ni teclas por defecto
        this.onKeyDown = (event) => {
            if (event.code === 'KeyR' && !event.repeat) {
                onReset?.();
            } else if (event.code in MOVES) {
                this.#pressed.add(event.code);
            } else if (event.key === 'Shift') {
                this.#pressed.add('Shift');
            } else {
                return;
            }
            event.preventDefault(); // evita que la página haga scroll
        };
        this.onKeyUp = (event) => {
            if (event.code in MOVES) this.#pressed.delete(event.code);
            else if (event.key === 'Shift') this.#pressed.delete('Shift');
        };
        this.onBlur = () => this.#pressed.clear();
        this.onPointerDown = () => element.focus({ preventScroll: true });

        element.addEventListener('keydown', this.onKeyDown);
        element.addEventListener('keyup', this.onKeyUp);
        element.addEventListener('blur', this.onBlur);
        element.addEventListener('pointerdown', this.onPointerDown);
    }

    /** Se llama en cada frame con el tiempo transcurrido. */
    update(delta) {
        let forward = 0;
        let right = 0;
        let up = 0;
        for (const code of this.#pressed) {
            const move = MOVES[code];
            if (!move) continue;
            forward += move.forward ?? 0;
            right += move.right ?? 0;
            up += move.up ?? 0;
        }
        if (forward === 0 && right === 0 && up === 0) return;

        // "Adelante" es hacia donde mira la cámara, pero sobre el plano horizontal (sin subir ni bajar)
        this.camera.getWorldDirection(this.#forward);
        this.#forward.y = 0;
        if (this.#forward.lengthSq() < 1e-6) this.#forward.set(0, 0, -1); // mirando justo hacia arriba/abajo
        this.#forward.normalize();
        this.#right.crossVectors(this.#forward, this.camera.up).normalize();

        const step = SPEED * delta * (this.#pressed.has('Shift') ? FAST_MULTIPLIER : 1);
        this.#offset
            .copy(this.#forward).multiplyScalar(forward)
            .addScaledVector(this.#right, right)
            .addScaledVector(this.camera.up, up)
            .normalize()
            .multiplyScalar(step);

        this.camera.position.add(this.#offset);
        this.orbitControls.target.add(this.#offset);
    }

    dispose() {
        this.element.removeEventListener('keydown', this.onKeyDown);
        this.element.removeEventListener('keyup', this.onKeyUp);
        this.element.removeEventListener('blur', this.onBlur);
        this.element.removeEventListener('pointerdown', this.onPointerDown);
    }
}
