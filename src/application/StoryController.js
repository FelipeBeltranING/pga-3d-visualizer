import * as THREE from 'three';
import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { ModelLoader } from '../infrastructure/render/ModelLoader.js';
import { PgaMotorEffect } from '../infrastructure/render/PgaMotorEffect.js';
import { MotionGuides } from '../infrastructure/render/MotionGuides.js';
import { trackScrollSteps } from '../infrastructure/ui/scrollSteps.js';
import { onThemeChange } from '../infrastructure/ui/theme.js';
import { computeMotorParts, AXIS_VECTORS } from '../core/MotionLogic.js';
import { applyMotor, createPoint, formatMultivector, motorToUniforms, pointCoords } from '../core/PgaEngine.js';
import { STORY_STEPS, STORY_POINT } from './story/steps.js';
import { FIGURES, COLORS, modelUrl } from './catalog.js';

const CAMERA_POSITION = new THREE.Vector3(5, 4.5, 8.5);
const CAMERA_TARGET = new THREE.Vector3(1, 0.8, 0);
const POINT_COLORS = { dark: 0xffffff, light: 0x171717 };

// La animación de cada paso ocupa el primer 80 % de su scroll; el resto deja ver el resultado
const HOLD = 0.8;
const smoothstep = (x) => x * x * (3 - 2 * x);
const ease = (progress) => smoothstep(Math.min(1, progress / HOLD));

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Historia contada con scroll: el avance del scroll en cada paso mueve la escena 3D
 * (fija en pantalla) y actualiza los valores en vivo de la tarjeta activa.
 */
export class StoryController {
    /**
     * @param {HTMLElement} canvasContainer Contenedor fijo (sticky) de la escena.
     * @param {HTMLElement[]} stepElements Un elemento por paso, en el mismo orden que STORY_STEPS.
     */
    constructor(canvasContainer, stepElements) {
        this.canvasContainer = canvasContainer;
        this.stepElements = stepElements;
        this.lastKey = '';
    }

    async init() {
        this.sceneManager = new SceneManager(this.canvasContainer, {
            interactive: false, // la rueda del ratón debe desplazar la página, no hacer zoom
            cameraPosition: CAMERA_POSITION,
            target: CAMERA_TARGET,
        });
        const { scene } = this.sceneManager;

        this.motorEffect = new PgaMotorEffect();
        this.guides = new MotionGuides(scene);
        this.point = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 24, 16),
            new THREE.MeshBasicMaterial({ color: POINT_COLORS.dark }),
        );
        scene.add(this.point);

        onThemeChange((theme) => {
            this.sceneManager.setTheme(theme);
            this.guides.setTheme(theme);
            this.point.material.color.setHex(POINT_COLORS[theme] ?? POINT_COLORS.dark);
        });

        this.scroll = trackScrollSteps(this.stepElements);
        this.sceneManager.onUpdate(() => this.#render());

        try {
            this.model = await new ModelLoader().load(modelUrl(FIGURES[0]));
            ModelLoader.setColor(this.model, COLORS[0].hex);
            this.motorEffect.applyTo(this.model);
            scene.add(this.model);
            this.lastKey = ''; // fuerza a aplicar el estado actual al modelo recién cargado
        } catch (error) {
            console.error('Error al cargar el modelo de la historia:', error);
        }
    }

    #render() {
        const { index, progress } = this.scroll.read();
        // Con "reducir movimiento" se muestra directamente el resultado de cada paso
        const t = prefersReducedMotion() ? 1 : ease(progress);
        const key = `${index}:${t.toFixed(4)}`;
        if (key === this.lastKey) return; // sin scroll no hay nada que recalcular
        this.lastKey = key;

        const step = STORY_STEPS[index];
        const s = step.scene(t);

        const { L, R, T, M } = computeMotorParts({
            axis: 'Y',
            angle: (s.angleDeg * Math.PI) / 180,
            distance: s.distance,
            translationAxis: s.translationAxis,
            pivot: s.pivot,
        });

        // GPU: el modelo
        this.motorEffect.setMotor(motorToUniforms(M));
        if (this.model) this.model.visible = s.showModel;

        // CPU: el punto P, movido con el mismo motor (producto sándwich de ganja.js)
        const P = applyMotor(M, createPoint(STORY_POINT.x, STORY_POINT.y, STORY_POINT.z));
        const p = pointCoords(P);
        this.point.position.set(p.x, p.y, p.z);
        this.point.scale.setScalar(Math.max(s.pointScale, 0.001));
        this.point.visible = s.showPoint && s.pointScale > 0;

        // Guías: recta de rotación y flecha de traslación
        const axis = AXIS_VECTORS[s.translationAxis];
        this.guides.update({
            pivot: s.pivot,
            axis: AXIS_VECTORS.Y,
            translation: { x: axis.x * s.distance, y: axis.y * s.distance, z: axis.z * s.distance },
            translationStart: pointCoords(applyMotor(R, createPoint(0, 0, 0))),
        });
        this.guides.setLineVisible(s.showLine);
        if (!s.showArrow) this.guides.translationArrow.visible = false;

        this.#updateReadouts(this.stepElements[index], { P, L, R, T, M, s });
    }

    #updateReadouts(stepElement, { P, L, R, T, M, s }) {
        const values = {
            P: () => formatMultivector(P),
            L: () => formatMultivector(L),
            R: () => formatMultivector(R),
            T: () => formatMultivector(T),
            M: () => formatMultivector(M),
            angle: () => `${Math.round(s.angleDeg)}°`,
            distance: () => s.distance.toFixed(2),
        };
        stepElement.querySelectorAll('[data-live]').forEach((el) => {
            el.textContent = values[el.dataset.live]?.() ?? '';
        });

        const { rotor, ideal } = motorToUniforms(M);
        stepElement.querySelectorAll('[data-motor-index]').forEach((el) => {
            el.textContent = [...rotor, ...ideal][Number(el.dataset.motorIndex)].toFixed(3);
        });
    }
}
