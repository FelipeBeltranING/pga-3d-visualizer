import * as THREE from 'three';

// Convención de colores de casi todo software 3D (Blender, Unity, Three.js): X rojo, Y verde, Z azul.
// En tema claro se usan tonos más oscuros para que contrasten sobre el fondo blanco.
const PALETTES = {
    dark: { X: 0xef4444, Y: 0x22c55e, Z: 0x3b82f6, gridCenter: 0x3a3a3a, grid: 0x262626 },
    light: { X: 0xdc2626, Y: 0x16a34a, Z: 0x2563eb, gridCenter: 0xa3a3a3, grid: 0xd4d4d4 },
};

const AXES = [
    { label: 'X', direction: new THREE.Vector3(1, 0, 0) },
    { label: 'Y', direction: new THREE.Vector3(0, 1, 0) },
    { label: 'Z', direction: new THREE.Vector3(0, 0, 1) },
];

const AXIS_LENGTH = 5;
const NEGATIVE_OPACITY = 0.3;
const SHAFT_RADIUS = 0.025;
const TIP_LENGTH = 0.3;
const TIP_RADIUS = 0.09;

// Cilindros y conos se crean a lo largo de +Y; este giro los orienta hacia cada eje
const UP = new THREE.Vector3(0, 1, 0);

/** Etiqueta de texto que siempre mira a la cámara. */
const createLabel = (text, color) => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.font = `bold ${size * 0.7}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    ctx.fillText(text, size / 2, size / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
    sprite.scale.setScalar(0.6);
    sprite.renderOrder = 2;
    return sprite;
};

const segment = (from, to, material) =>
    new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), material);

/** Semieje positivo como flecha sólida (cilindro + cono): WebGL no dibuja líneas de más de 1 px. */
const arrow = (direction, color) => {
    const material = new THREE.MeshBasicMaterial({ color });
    const shaftLength = AXIS_LENGTH - TIP_LENGTH;

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(SHAFT_RADIUS, SHAFT_RADIUS, shaftLength, 12), material);
    shaft.position.y = shaftLength / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(TIP_RADIUS, TIP_LENGTH, 16), material);
    tip.position.y = shaftLength + TIP_LENGTH / 2;

    const group = new THREE.Group();
    group.add(shaft, tip);
    group.quaternion.setFromUnitVectors(UP, direction);
    return group;
};

/** Libera geometrías, materiales y texturas de unos ejes que ya no se usan. */
export const disposeReferenceAxes = (group) => {
    group.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
    });
};

/**
 * Ejes de referencia fijos en el origen: semieje positivo como flecha sólida, negativo tenue,
 * etiqueta X/Y/Z en la punta, y una rejilla sobre el plano XZ (y = 0).
 * @param {'light' | 'dark'} [theme]
 */
export const createReferenceAxes = (theme = 'dark') => {
    const palette = PALETTES[theme] ?? PALETTES.dark;
    const group = new THREE.Group();

    for (const { label, direction } of AXES) {
        const color = palette[label];
        const tip = direction.clone().multiplyScalar(AXIS_LENGTH);
        group.add(arrow(direction, color));
        group.add(segment(new THREE.Vector3(), tip.clone().negate(), new THREE.LineBasicMaterial({
            color, transparent: true, opacity: NEGATIVE_OPACITY,
        })));

        const text = createLabel(label, color);
        text.position.copy(direction.clone().multiplyScalar(AXIS_LENGTH + 0.4));
        group.add(text);
    }

    const grid = new THREE.GridHelper(AXIS_LENGTH * 2, AXIS_LENGTH * 2, palette.gridCenter, palette.grid);
    grid.material.transparent = true;
    grid.material.opacity = 0.8;
    // Los ejes X y Z están en el mismo plano que la rejilla: se dibuja primero y sin
    // escribir profundidad para que no los tape
    grid.material.depthWrite = false;
    grid.renderOrder = -1;
    group.add(grid);

    return group;
};
