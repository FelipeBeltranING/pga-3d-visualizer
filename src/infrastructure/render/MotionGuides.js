import * as THREE from 'three';

// Ámbar: recta de rotación L. Rosa: vector de traslación t. (Mismos colores que el panel.)
const COLORS = {
    dark: { line: 0xfbbf24, translation: 0xf472b6 },
    light: { line: 0xd97706, translation: 0xdb2777 },
};
const LINE_COLOR = COLORS.dark.line;
const TRANSLATION_COLOR = COLORS.dark.translation;
const LINE_HALF_LENGTH = 6;

/**
 * Guías visuales del movimiento, fijas en la escena (no las mueve el motor):
 * - la recta de rotación L, con un marcador en el punto por el que pasa;
 * - una flecha con el vector de traslación t, que sale de donde queda el centro
 *   del modelo después de rotar (así muestra el desplazamiento real).
 */
export class MotionGuides {
    /** @param {THREE.Scene} scene */
    constructor(scene) {
        this.group = new THREE.Group();

        this.lineGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        // Discontinua, para no confundirla con los ejes de referencia
        this.rotationLine = new THREE.Line(
            this.lineGeometry,
            new THREE.LineDashedMaterial({ color: LINE_COLOR, dashSize: 0.25, gapSize: 0.15 }),
        );

        this.pivotMarker = new THREE.Mesh(
            new THREE.SphereGeometry(0.08, 16, 16),
            new THREE.MeshBasicMaterial({ color: LINE_COLOR }),
        );

        this.translationArrow = new THREE.ArrowHelper(
            new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, TRANSLATION_COLOR, 0.3, 0.18,
        );

        // La flecha casi siempre queda dentro del modelo: se dibuja encima para que se vea
        for (const part of [this.translationArrow.line, this.translationArrow.cone]) {
            part.material.depthTest = false;
            part.renderOrder = 1;
        }

        this.group.add(this.rotationLine, this.pivotMarker, this.translationArrow);
        scene.add(this.group);
    }

    /** Muestra u oculta la recta de rotación y su punto. */
    setLineVisible(visible) {
        this.rotationLine.visible = visible;
        this.pivotMarker.visible = visible;
    }

    /** @param {'light' | 'dark'} theme */
    setTheme(theme) {
        const colors = COLORS[theme] ?? COLORS.dark;
        this.rotationLine.material.color.setHex(colors.line);
        this.pivotMarker.material.color.setHex(colors.line);
        this.translationArrow.setColor(colors.translation);
    }

    /**
     * @param {object} params
     * @param {{x:number,y:number,z:number}} params.pivot Punto por el que pasa la recta de rotación.
     * @param {{x:number,y:number,z:number}} params.axis Dirección de la recta de rotación.
     * @param {{x:number,y:number,z:number}} params.translation Vector de traslación t.
     * @param {{x:number,y:number,z:number}} [params.translationStart] Punto donde empieza la flecha.
     * @param {number} [params.draw] Cuánto de la recta se dibuja (0..1), desde su extremo de abajo.
     */
    update({ pivot, axis, translation, translationStart = { x: 0, y: 0, z: 0 }, draw = 1 }) {
        const p = new THREE.Vector3(pivot.x, pivot.y, pivot.z);
        const d = new THREE.Vector3(axis.x, axis.y, axis.z).normalize().multiplyScalar(LINE_HALF_LENGTH);
        const start = p.clone().sub(d);
        this.lineGeometry.setFromPoints([start, start.clone().addScaledVector(d, 2 * Math.max(draw, 1e-3))]);
        this.rotationLine.computeLineDistances(); // necesario para que se vea discontinua
        this.pivotMarker.position.copy(p);

        const t = new THREE.Vector3(translation.x, translation.y, translation.z);
        const length = t.length();
        this.translationArrow.visible = length > 1e-3;
        if (this.translationArrow.visible) {
            this.translationArrow.position.set(translationStart.x, translationStart.y, translationStart.z);
            this.translationArrow.setDirection(t.normalize());
            // La punta no puede ser más larga que la flecha
            const head = Math.min(0.3, length * 0.5);
            this.translationArrow.setLength(length, head, head * 0.6);
        }
    }
}
