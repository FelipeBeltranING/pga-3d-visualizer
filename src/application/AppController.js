import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { ModelLoader } from '../infrastructure/render/ModelLoader.js';
import { PgaMotorEffect } from '../infrastructure/render/PgaMotorEffect.js';
import { MotionGuides } from '../infrastructure/render/MotionGuides.js';
import { createControls, wrapDegrees } from '../infrastructure/ui/controls.js';
import { computeMotorParts, AXIS_VECTORS } from '../core/MotionLogic.js';
import {
    applyMotor,
    createPoint,
    formatMultivector,
    motorToUniforms,
    pointCoords,
} from '../core/PgaEngine.js';

// BASE_URL respeta la opción `base` de Vite (útil si se publica en una subruta, p. ej. GitHub Pages)
const MODEL_URL = `${import.meta.env.BASE_URL}models/cube.glb`;
const ANIMATION_SPEED_DEG = 45; // grados por segundo

/**
 * Orquesta la aplicación:
 * controles (DOM) → MotionLogic (CPU, ganja.js calcula M) → PgaMotorEffect (GPU aplica M).
 */
export class AppController {
    constructor() {
        this.sceneManager = null;
        this.modelLoader = null;
        this.motorEffect = new PgaMotorEffect();
        this.controls = null;
        this.guides = null;
        this.model = null;
    }

    async init() {
        this.sceneManager = new SceneManager(document.getElementById('canvas-container'));
        this.modelLoader = new ModelLoader(this.sceneManager.scene);
        this.guides = new MotionGuides(this.sceneManager.scene);

        this.controls = createControls(document.getElementById('controls-container'), {
            onChange: (state) => this.#updateMotor(state),
        });
        this.#updateMotor(this.controls.getState());

        this.sceneManager.onUpdate((delta) => this.#animate(delta));

        try {
            this.model = await this.modelLoader.load(MODEL_URL);
            this.motorEffect.applyTo(this.model);
        } catch (error) {
            console.error('Error al cargar el modelo:', error);
        }
    }

    /** Recalcula el motor en la CPU y envía sus 8 coeficientes a la GPU. */
    #updateMotor({ axis, angleDeg, translationAxis, distance, pivotX, pivotY, pivotZ }) {
        const pivot = { x: pivotX, y: pivotY, z: pivotZ };
        const { L, R, T, M } = computeMotorParts({
            axis,
            angle: (angleDeg * Math.PI) / 180,
            translationAxis,
            distance,
            pivot,
        });
        this.motorEffect.setMotor(motorToUniforms(M));

        const t = AXIS_VECTORS[translationAxis];
        this.guides.update({
            pivot,
            axis: AXIS_VECTORS[axis],
            translation: { x: t.x * distance, y: t.y * distance, z: t.z * distance },
            // Centro del modelo tras rotar: R aplicado al origen con el producto sándwich
            translationStart: pointCoords(applyMotor(R, createPoint(0, 0, 0))),
        });

        this.controls.showMotor({
            L: formatMultivector(L),
            R: formatMultivector(R),
            T: formatMultivector(T),
            M: formatMultivector(M),
        });
    }

    #animate(delta) {
        const { animate, angleDeg } = this.controls.getState();
        if (!animate) return;
        this.controls.setState({ angleDeg: wrapDegrees(angleDeg + ANIMATION_SPEED_DEG * delta) });
    }
}
