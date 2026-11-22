import * as THREE from 'three';

// Mismos colores que las gráficas (paleta validada): naranja = matrices, azul = PGA
export const SERIES_COLORS = {
    dark: { matrix: 0xd95926, pga: 0x3987e5 },
    light: { matrix: 0xeb6834, pga: 0x2a78d6 },
};

const SIDE_OFFSET = 1.6; // separación de las dos figuras en X

/**
 * Colores por vértice en franjas verticales alrededor del cilindro: así se ve la torsión.
 * (El color del material se multiplica por estos tonos de gris.)
 */
const stripeColors = ({ weights, segments }) => {
    const colors = new Float32Array(weights.length * 3);
    for (let i = 0; i < weights.length; i++) {
        const stripe = Math.floor((i % segments) / (segments / 8)) % 2 === 0;
        const v = stripe ? 1 : 0.55;
        colors.set([v, v, v], i * 3);
    }
    return colors;
};

/**
 * Experimento 1: dos cilindros lado a lado (matrices a la izquierda, motores PGA a la derecha).
 * Las posiciones se calculan en la CPU (src/core/experiments/skinning.js) y aquí solo se dibujan.
 */
export class TwistScene {
    /**
     * @param {THREE.Scene} scene
     * @param {ReturnType<import('../../core/experiments/skinning.js').createCylinder>} cylinder
     */
    constructor(scene, cylinder) {
        const colors = stripeColors(cylinder);
        const makeMesh = (offsetX) => {
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cylinder.positions), 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            geometry.setIndex(new THREE.BufferAttribute(cylinder.indices, 1));
            const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
            mesh.position.set(offsetX, -cylinder.height / 2, 0);
            scene.add(mesh);
            return mesh;
        };
        this.matrixMesh = makeMesh(-SIDE_OFFSET);
        this.pgaMesh = makeMesh(SIDE_OFFSET);
        this.setTheme('dark');
    }

    /** @param {Float32Array} matrixPositions @param {Float32Array} pgaPositions */
    update(matrixPositions, pgaPositions) {
        for (const [mesh, positions] of [[this.matrixMesh, matrixPositions], [this.pgaMesh, pgaPositions]]) {
            const attr = mesh.geometry.getAttribute('position');
            attr.array.set(positions);
            attr.needsUpdate = true;
            mesh.geometry.computeVertexNormals();
            mesh.geometry.computeBoundingSphere();
        }
    }

    setTheme(theme) {
        const c = SERIES_COLORS[theme] ?? SERIES_COLORS.dark;
        this.matrixMesh.material.color.setHex(c.matrix);
        this.pgaMesh.material.color.setHex(c.pga);
    }
}

/**
 * Experimento 2: el mismo cubo transformado por la matriz acumulada (izquierda) y por el rotor
 * acumulado (derecha). Se quita la escala uniforme de cada uno para comparar solo la FORMA:
 * la matriz puede quedar cizallada; el rotor siempre deja un cubo.
 */
export class DriftScene {
    /** @param {THREE.Scene} scene */
    constructor(scene) {
        const makeCube = (offsetX) => {
            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(1.4, 1.4, 1.4),
                new THREE.MeshStandardMaterial({ roughness: 0.5 }),
            );
            const edges = new THREE.LineSegments(
                new THREE.EdgesGeometry(mesh.geometry),
                new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }),
            );
            mesh.add(edges);
            mesh.matrixAutoUpdate = false;
            mesh.userData.offsetX = offsetX;
            scene.add(mesh);
            return mesh;
        };
        this.matrixCube = makeCube(-SIDE_OFFSET);
        this.rotorCube = makeCube(SIDE_OFFSET);
        this.setTheme('dark');
        this.show([1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 0, 0, 0]);
    }

    /**
     * @param {number[]} m Matriz 3×3 por filas (la acumulada, sin corregir).
     * @param {number[]} q Rotor (w, x, y, z) acumulado, sin corregir.
     */
    show(m, q) {
        // Matriz: se divide por la raíz cúbica del determinante (su escala "promedio")
        const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
        const s = Math.cbrt(Math.abs(det)) || 1;
        this.matrixCube.matrix.set(
            m[0] / s, m[1] / s, m[2] / s, this.matrixCube.userData.offsetX,
            m[3] / s, m[4] / s, m[5] / s, 0,
            m[6] / s, m[7] / s, m[8] / s, 0,
            0, 0, 0, 1,
        );
        // Rotor: el sándwich escala por |q|²; quitar esa escala deja la rotación pura
        const n = Math.hypot(...q) || 1;
        const rotation = new THREE.Quaternion(q[1] / n, q[2] / n, q[3] / n, q[0] / n);
        this.rotorCube.matrix.compose(new THREE.Vector3(this.rotorCube.userData.offsetX, 0, 0), rotation, new THREE.Vector3(1, 1, 1));
    }

    setTheme(theme) {
        const c = SERIES_COLORS[theme] ?? SERIES_COLORS.dark;
        this.matrixCube.material.color.setHex(c.matrix);
        this.rotorCube.material.color.setHex(c.pga);
        const edge = theme === 'light' ? 0x171717 : 0xffffff;
        this.matrixCube.children[0].material.color.setHex(edge);
        this.rotorCube.children[0].material.color.setHex(edge);
    }
}
