import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { ModelLoader } from '../infrastructure/render/ModelLoader.js';
import { PgaMotorEffect } from '../infrastructure/render/PgaMotorEffect.js';
import { MotionGuides } from '../infrastructure/render/MotionGuides.js';
import { createControls, wrapDegrees } from '../infrastructure/ui/controls.js';
import { onThemeChange } from '../infrastructure/ui/theme.js';
import { FIGURES, COLORS, modelUrl } from './catalog.js';
import { computeMotorParts, AXIS_VECTORS } from '../core/MotionLogic.js';
import { BLADES, applyMotorToPoint, createPoint, formatMultivector, pointCoords } from '../core/PgaEngine.js';

const ANIMATION_SPEED_DEG = 45; // grados por segundo

/**
 * Orquesta la aplicación:
 * controles (DOM) → MotionLogic (CPU, chasles calcula M) → PgaMotorEffect (GPU aplica M).
 * También cambia la figura y el color que eligió el usuario.
 */
export class AppController {
    constructor() {
        this.sceneManager = null;
        this.modelLoader = null;
        this.motorEffect = new PgaMotorEffect();
        this.controls = null;
        this.guides = null;
        this.model = null;
        this.figureRequest = 0;
    }

    async init() {
        this.sceneManager = new SceneManager(document.getElementById('canvas-container'));
        this.modelLoader = new ModelLoader();
        this.guides = new MotionGuides(this.sceneManager.scene);
        onThemeChange((theme) => {
            this.sceneManager.setTheme(theme);
            this.guides.setTheme(theme);
        });

        this.controls = createControls(document.getElementById('controls-container'), {
            figures: FIGURES,
            colors: COLORS,
            onChange: (state) => this.#updateMotor(state),
            onFigureChange: (figureId) => this.#showFigure(figureId),
            onColorChange: (colorId) => this.#applyColor(colorId),
        });
        this.#updateMotor(this.controls.getState());

        this.sceneManager.onUpdate((delta) => this.#animate(delta));

        await this.#showFigure(this.controls.getState().figure);
    }

    /** Carga (o toma de la caché) la figura elegida y reemplaza a la actual. */
    async #showFigure(figureId) {
        const figure = FIGURES.find((f) => f.id === figureId) ?? FIGURES[0];
        // Si el usuario cambia rápido de figura, solo se muestra la última que pidió
        const request = ++this.figureRequest;
        try {
            const model = await this.modelLoader.load(modelUrl(figure));
            if (request !== this.figureRequest) return;

            if (this.model) this.sceneManager.scene.remove(this.model);
            this.motorEffect.applyTo(model);
            this.model = model;
            this.#applyColor(this.controls.getState().color);
            this.sceneManager.scene.add(model);
        } catch (error) {
            console.error(`Error al cargar la figura "${figure.name}":`, error);
        }
    }

    #applyColor(colorId) {
        if (!this.model) return;
        const color = COLORS.find((c) => c.id === colorId) ?? COLORS[0];
        ModelLoader.setColor(this.model, color.hex);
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
        this.motorEffect.setMotor(M);

        const t = AXIS_VECTORS[translationAxis];
        this.guides.update({
            pivot,
            axis: AXIS_VECTORS[axis],
            translation: { x: t.x * distance, y: t.y * distance, z: t.z * distance },
            // Centro del modelo tras rotar: R aplicado al origen con el producto sándwich
            translationStart: pointCoords(applyMotorToPoint(R, createPoint(0, 0, 0))),
        });

        this.controls.showMotor({
            L: formatMultivector(L, BLADES.line),
            R: formatMultivector(R, BLADES.motor),
            T: formatMultivector(T, BLADES.motor),
            M: formatMultivector(M, BLADES.motor),
        });
    }

    #animate(delta) {
        const { animate, angleDeg } = this.controls.getState();
        if (!animate) return;
        this.controls.setState({ angleDeg: wrapDegrees(angleDeg + ANIMATION_SPEED_DEG * delta) });
    }
}
