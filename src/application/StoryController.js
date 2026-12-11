import * as THREE from 'three';
import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { ModelLoader } from '../infrastructure/render/ModelLoader.js';
import { PgaMotorEffect } from '../infrastructure/render/PgaMotorEffect.js';
import { MotionGuides } from '../infrastructure/render/MotionGuides.js';
import { trackScrollSteps } from '../infrastructure/ui/scrollSteps.js';
import { onThemeChange } from '../infrastructure/ui/theme.js';
import { computeMotorParts, AXIS_VECTORS } from '../core/MotionLogic.js';
import { BLADES, applyMotorToPoint, createPoint, formatMultivector, pointCoords } from '../core/PgaEngine.js';
import { STORY_STEPS, STORY_POINT } from './story/steps.js';
import { FIGURES, COLORS, modelUrl } from './catalog.js';

const CAMERA_POSITION = new THREE.Vector3(5, 4.5, 8.5);
const CAMERA_TARGET = new THREE.Vector3(1, 0.8, 0);
const POINT_COLORS = { dark: 0xffffff, light: 0x171717 };
const TRAIL_SAMPLES = 240;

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

        // Rastro de P en los pasos que lo piden: se precalcula entero y el scroll decide cuánto se dibuja
        this.trails = STORY_STEPS.map((step) => (step.trail ? this.#createTrail(step) : null));
        for (const trail of this.trails) if (trail) scene.add(trail);
        this.progressBar = this.canvasContainer.querySelector('[data-story-progress]');

        onThemeChange((theme) => {
            this.sceneManager.setTheme(theme);
            this.guides.setTheme(theme);
            this.point.material.color.setHex(POINT_COLORS[theme] ?? POINT_COLORS.dark);
            for (const trail of this.trails) trail?.material.color.setHex(POINT_COLORS[theme] ?? POINT_COLORS.dark);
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

    /** Las posiciones de P a lo largo de todo el paso, movido por el motor de cada instante. */
    #createTrail(step) {
        const positions = new Float32Array((TRAIL_SAMPLES + 1) * 3);
        for (let i = 0; i <= TRAIL_SAMPLES; i++) {
            const p = pointCoords(applyMotorToPoint(this.#motorFor(step.scene(i / TRAIL_SAMPLES)).M, createPoint(STORY_POINT.x, STORY_POINT.y, STORY_POINT.z)));
            positions.set([p.x, p.y, p.z], i * 3);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        // Como la flecha de traslación, se dibuja encima del modelo para que la hélice se vea entera
        const trail = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: POINT_COLORS.dark, depthTest: false }));
        trail.renderOrder = 1;
        trail.visible = false;
        return trail;
    }

    #motorFor(s) {
        return computeMotorParts({
            axis: 'Y',
            angle: (s.angleDeg * Math.PI) / 180,
            distance: s.distance,
            translationAxis: s.translationAxis,
            pivot: s.pivot,
        });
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

        const { L, R, T, M } = this.#motorFor(s);

        // Avance de toda la historia, en la barra sobre la escena
        if (this.progressBar) this.progressBar.style.transform = `scaleX(${(index + t) / STORY_STEPS.length})`;

        this.trails.forEach((trail, i) => {
            if (!trail) return;
            trail.visible = i === index;
            trail.geometry.setDrawRange(0, Math.floor(t * TRAIL_SAMPLES) + 1);
        });

        // GPU: el modelo
        this.motorEffect.setMotor(M);
        if (this.model) this.model.visible = s.showModel;

        // CPU: el punto P, movido con el mismo motor (producto sándwich de chasles)
        const P = applyMotorToPoint(M, createPoint(STORY_POINT.x, STORY_POINT.y, STORY_POINT.z));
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
            translationStart: pointCoords(applyMotorToPoint(R, createPoint(0, 0, 0))),
            draw: s.lineDraw,
        });
        this.guides.setLineVisible(s.showLine);
        if (!s.showArrow) this.guides.translationArrow.visible = false;

        this.#updateReadouts(this.stepElements[index], { P, L, R, T, M, s });
    }

    #updateReadouts(stepElement, { P, L, R, T, M, s }) {
        const values = {
            P: () => formatMultivector(P, BLADES.point),
            L: () => formatMultivector(L, BLADES.line),
            R: () => formatMultivector(R, BLADES.motor),
            T: () => formatMultivector(T, BLADES.motor),
            M: () => formatMultivector(M, BLADES.motor),
            angle: () => `${Math.round(s.angleDeg)}°`,
            distance: () => s.distance.toFixed(2),
        };
        stepElement.querySelectorAll('[data-live]').forEach((el) => {
            el.textContent = values[el.dataset.live]?.() ?? '';
        });

        // Los 8 números del motor se encienden uno a uno con el scroll
        const lit = Math.round(s.motorReveal * 8);
        stepElement.querySelectorAll('[data-motor-index]').forEach((el) => {
            const i = Number(el.dataset.motorIndex);
            el.textContent = M[i].toFixed(3);
            el.parentElement.style.opacity = i < lit ? '1' : '0.25';
        });
    }
}
