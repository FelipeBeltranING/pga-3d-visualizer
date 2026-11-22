import * as THREE from 'three';
import pgaMotorCore from './shaders/pgaMotorCore.glsl';
import benchmarkMotion from './shaders/benchmarkMotion.glsl';
import { writeMatrix, writeMatrix3x4, writeMotor, FLOATS_PER_INSTANCE } from '../../core/RigidMotionMath.js';

/**
 * Los métodos que compara el laboratorio. Todos producen EXACTAMENTE el mismo movimiento:
 * cada figura gira alrededor de su propio eje y oscila en vertical.
 * En la CPU: A (matriz 4×4) contra E (matriz 3×4) contra B (motor PGA).
 * En la GPU: D (matriz) contra C (motor PGA).
 */
export const METHODS = Object.freeze({
    matrix: 'matrix', //          A. La CPU calcula una matriz 4×4 por figura (lo normal en Three.js)
    matrix3x4: 'matrix-3x4', //   E. La CPU calcula una matriz 3×4 por figura (sin la fila 0 0 0 1)
    cpuMotor: 'cpu-motor', //     B. La CPU calcula un motor PGA por figura
    gpuMatrix: 'gpu-matrix', //   D. La GPU calcula la matriz de cada figura a partir del tiempo
    gpuMotor: 'gpu-motor', //     C. La GPU calcula el motor de cada figura a partir del tiempo
});

/** Métodos en los que la GPU calcula todo y la CPU solo envía el tiempo. */
const GPU_COMPUTED = new Set([METHODS.gpuMotor, METHODS.gpuMatrix]);

/** Números por figura que la CPU envía a la GPU en cada frame (métodos de CPU). */
const CPU_FLOATS = {
    [METHODS.matrix]: FLOATS_PER_INSTANCE.matrix,
    [METHODS.matrix3x4]: FLOATS_PER_INSTANCE.matrix3x4,
    [METHODS.cpuMotor]: FLOATS_PER_INSTANCE.motor,
};

/** Atributos por instancia de cada método de CPU con búfer propio: [nombre, tamaño, desplazamiento]. */
const CPU_ATTRIBUTES = {
    [METHODS.matrix3x4]: [['aRow0', 4, 0], ['aRow1', 4, 4], ['aRow2', 4, 8]],
    [METHODS.cpuMotor]: [['aMotorRotor', 4, 0], ['aMotorIdeal', 4, 4]],
};

/** Código que reemplaza la normal y la posición de cada vértice (todos menos A). */
const VERTEX_CODE = {
    [METHODS.matrix3x4]: {
        define: 'MATRIX_3X4_CPU',
        normal: 'vec3 objectNormal = vec3(dot(aRow0.xyz, normal), dot(aRow1.xyz, normal), dot(aRow2.xyz, normal));',
        position: 'vec4 p4 = vec4(position, 1.0);\nvec3 transformed = vec3(dot(aRow0, p4), dot(aRow1, p4), dot(aRow2, p4));',
    },
    [METHODS.cpuMotor]: {
        define: 'PGA_CPU_MOTORS',
        normal: 'vec3 objectNormal = pgaApplyDirectionM(aMotorRotor, normal);',
        position: 'vec3 transformed = pgaApplyPointM(aMotorRotor, aMotorIdeal, position);',
    },
    [METHODS.gpuMotor]: {
        define: 'PGA_GPU_MOTORS',
        normal: 'vec4 pgaR; vec4 pgaD; pgaSpinMotor(pgaR, pgaD);\nvec3 objectNormal = pgaApplyDirectionM(pgaR, normal);',
        position: 'vec3 transformed = pgaApplyPointM(pgaR, pgaD, position);',
    },
    [METHODS.gpuMatrix]: {
        define: 'MATRIX_GPU',
        normal: 'mat4 spinM = spinMatrix();\nvec3 objectNormal = mat3(spinM) * normal;',
        position: 'vec3 transformed = (spinM * vec4(position, 1.0)).xyz;',
    },
};

export const FIGURES = Object.freeze({
    icosahedron: { name: 'Icosaedro', make: () => new THREE.IcosahedronGeometry(0.45) },
    sphere: { name: 'Esfera', make: () => new THREE.SphereGeometry(0.45, 12, 8) },
    knot: { name: 'Nudo', make: () => new THREE.TorusKnotGeometry(0.3, 0.1, 64, 8) },
});

const BOB = { amplitude: 0.3, frequency: 1.3 }; // oscilación vertical
const SPACING = 1.4; // distancia entre figuras en la cuadrícula
const PARAMS_PER_INSTANCE = 8; // centro (3), eje (3), velocidad, fase
const COLOR = 0x38bdf8;

/** Generador pseudoaleatorio con semilla: la misma escena en cada ejecución. */
const mulberry32 = (seed) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Centro, eje, velocidad y fase de cada figura, en una cuadrícula cúbica. */
const createParams = (count) => {
    const random = mulberry32(2026);
    const params = new Float32Array(count * PARAMS_PER_INSTANCE);
    const side = Math.ceil(Math.cbrt(count));
    const half = ((side - 1) * SPACING) / 2;
    for (let i = 0; i < count; i++) {
        const o = i * PARAMS_PER_INSTANCE;
        params[o] = (i % side) * SPACING - half;
        params[o + 1] = (Math.floor(i / side) % side) * SPACING - half;
        params[o + 2] = Math.floor(i / (side * side)) * SPACING - half;
        // Eje aleatorio uniforme en la esfera
        const z = random() * 2 - 1;
        const phi = random() * Math.PI * 2;
        const r = Math.sqrt(1 - z * z);
        params[o + 3] = r * Math.cos(phi);
        params[o + 4] = r * Math.sin(phi);
        params[o + 5] = z;
        params[o + 6] = 0.5 + random() * 1.5; // rad/s
        params[o + 7] = random() * Math.PI * 2;
    }
    return { params, radius: half * Math.sqrt(3) + 1 };
};

const triangleCount = (geometry) =>
    (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;

/** Material Lambert (el mismo en todos los métodos) con el código de vértices de cada método. */
const createMaterial = (method, timeUniform) => {
    const material = new THREE.MeshLambertMaterial({ color: COLOR });
    if (method === METHODS.matrix) return material; // Three.js ya aplica instanceMatrix

    const code = VERTEX_CODE[method];
    material.defines = {
        [code.define]: '',
        BOB_AMPLITUDE: BOB.amplitude.toFixed(4),
        BOB_FREQUENCY: BOB.frequency.toFixed(4),
    };
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = timeUniform;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\n${pgaMotorCore}\n${benchmarkMotion}`)
            .replace('#include <beginnormal_vertex>', code.normal)
            .replace('#include <begin_vertex>', code.position);
    };
    material.customProgramCacheKey = () => `benchmark-${method}`;
    return material;
};

/**
 * Escena del laboratorio: N figuras animadas con el método elegido.
 * Solo existe a la vez la malla del método activo, para no gastar memoria de más.
 *
 * Dos modos:
 * - Recalcular (por defecto): en cada frame se calcula y se envía la transformación de cada figura.
 * - Solo transferencia: las transformaciones se calculan una vez y en cada frame solo se REENVÍAN
 *   a la GPU, como si llegaran de un motor de física o de la red. Así se mide únicamente el costo
 *   de mover los datos, que es donde importa el tamaño de cada representación.
 */
export class BenchmarkScene {
    /** @param {THREE.Scene} scene */
    constructor(scene) {
        this.scene = scene;
        this.timeUniform = { value: 0 };
        this.materials = new Map();
        this.config = null;
        this.mesh = null;
        this.data = null; // arreglo con las transformaciones (métodos de CPU)
        this.buffer = null; // su atributo, para marcarlo como modificado
        this.recompute = true;
        this.frozenTime = 0;
        this.pendingCompute = true;
    }

    /**
     * @param {{ count: number, figure: keyof FIGURES, method: string }} config
     * @returns {{ radius: number }} Radio de la nube de figuras, para encuadrar la cámara.
     */
    configure(config) {
        const prev = this.config;
        if (!prev || prev.count !== config.count) this.instances = createParams(config.count);
        if (!prev || prev.figure !== config.figure) {
            this.baseGeometry?.dispose();
            this.baseGeometry = FIGURES[config.figure].make();
            this.trianglesPerFigure = triangleCount(this.baseGeometry);
        }
        this.config = { ...config };
        this.#buildMesh();
        return { radius: this.instances.radius };
    }

    /**
     * Activa o desactiva el recálculo por frame.
     * @param {boolean} recompute
     * @param {number} t Tiempo actual: al congelar, la escena queda en este instante.
     */
    setRecompute(recompute, t) {
        if (this.recompute && !recompute) this.frozenTime = t;
        this.recompute = recompute;
        this.pendingCompute = true;
    }

    /** Estadísticas que no dependen del tiempo. */
    get stats() {
        const { count, method } = this.config;
        const bytesPerFrame = GPU_COMPUTED.has(method)
            ? 4 // solo el uniform del tiempo
            : count * CPU_FLOATS[method] * 4;
        return { triangles: this.trianglesPerFigure * count, bytesPerFrame };
    }

    /**
     * Avanza la animación al tiempo t (segundos).
     * @returns {number} Milisegundos de CPU usados para preparar los datos de este frame.
     */
    update(t) {
        const start = performance.now();
        const time = this.recompute ? t : this.frozenTime;

        if (GPU_COMPUTED.has(this.config.method)) {
            this.timeUniform.value = time;
        } else {
            if (this.recompute || this.pendingCompute) {
                this.#compute(time);
                this.pendingCompute = false;
            }
            this.buffer.needsUpdate = true; // en ambos modos se sube completo a la GPU en este frame
        }
        return performance.now() - start;
    }

    dispose() {
        this.#removeMesh();
        this.baseGeometry?.dispose();
        this.materials.forEach((m) => m.dispose());
    }

    /** Calcula la transformación de cada figura en el tiempo t (métodos de CPU). */
    #compute(t) {
        const { method, count } = this.config;
        const p = this.instances.params;
        const out = this.data;
        const bobPhase = BOB.frequency * t;
        const amp = BOB.amplitude;

        // Un ciclo por método (no una función compartida): así el motor de JavaScript optimiza
        // cada uno por separado y ninguno sale perjudicado en la comparación
        if (method === METHODS.matrix) {
            for (let i = 0, o = 0, q = 0; i < count; i++, o += 16, q += PARAMS_PER_INSTANCE) {
                writeMatrix(out, o, p[q + 3], p[q + 4], p[q + 5], p[q + 6] * t + p[q + 7],
                    p[q], p[q + 1] + amp * Math.sin(bobPhase + p[q + 7]), p[q + 2]);
            }
        } else if (method === METHODS.matrix3x4) {
            for (let i = 0, o = 0, q = 0; i < count; i++, o += 12, q += PARAMS_PER_INSTANCE) {
                writeMatrix3x4(out, o, p[q + 3], p[q + 4], p[q + 5], p[q + 6] * t + p[q + 7],
                    p[q], p[q + 1] + amp * Math.sin(bobPhase + p[q + 7]), p[q + 2]);
            }
        } else {
            for (let i = 0, o = 0, q = 0; i < count; i++, o += 8, q += PARAMS_PER_INSTANCE) {
                writeMotor(out, o, p[q + 3], p[q + 4], p[q + 5], p[q + 6] * t + p[q + 7],
                    p[q], p[q + 1] + amp * Math.sin(bobPhase + p[q + 7]), p[q + 2]);
            }
        }
    }

    #material(method) {
        if (!this.materials.has(method)) this.materials.set(method, createMaterial(method, this.timeUniform));
        return this.materials.get(method);
    }

    #removeMesh() {
        if (!this.mesh) return;
        this.scene.remove(this.mesh);
        if (this.mesh.geometry !== this.baseGeometry) this.mesh.geometry.dispose();
        this.mesh.dispose?.(); // InstancedMesh libera instanceMatrix
        this.mesh = null;
        this.data = null;
        this.buffer = null;
    }

    #buildMesh() {
        this.#removeMesh();
        this.pendingCompute = true;
        const { count, method } = this.config;

        if (method === METHODS.matrix) {
            const mesh = new THREE.InstancedMesh(this.baseGeometry, this.#material(method), count);
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            this.mesh = mesh;
            this.data = mesh.instanceMatrix.array;
            this.buffer = mesh.instanceMatrix;
        } else {
            const geometry = new THREE.InstancedBufferGeometry().copy(this.baseGeometry);
            geometry.instanceCount = count;

            if (CPU_ATTRIBUTES[method]) {
                // Un solo búfer intercalado por figura, que se reenvía completo en cada frame
                const floats = CPU_FLOATS[method];
                this.data = new Float32Array(count * floats);
                const buffer = new THREE.InstancedInterleavedBuffer(this.data, floats, 1);
                buffer.setUsage(THREE.DynamicDrawUsage);
                for (const [name, size, offset] of CPU_ATTRIBUTES[method]) {
                    geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, offset));
                }
                this.buffer = buffer;
            } else {
                // GPU: datos fijos que se suben una sola vez
                const buffer = new THREE.InstancedInterleavedBuffer(this.instances.params, PARAMS_PER_INSTANCE, 1);
                geometry.setAttribute('aCenter', new THREE.InterleavedBufferAttribute(buffer, 3, 0));
                geometry.setAttribute('aAxis', new THREE.InterleavedBufferAttribute(buffer, 3, 3));
                geometry.setAttribute('aSpin', new THREE.InterleavedBufferAttribute(buffer, 2, 6));
            }
            this.mesh = new THREE.Mesh(geometry, this.#material(method));
        }

        // Los vértices se mueven en la GPU: la caja de la geometría base no sirve para descartar
        this.mesh.frustumCulled = false;
        this.scene.add(this.mesh);
    }
}
