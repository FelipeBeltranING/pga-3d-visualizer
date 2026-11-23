import { Vector4 } from 'three';
import pgaMotorCore from './shaders/pgaMotorCore.glsl';
import pgaMotorChunk from './shaders/pgaMotor.glsl';

/**
 * Hace que la GPU transforme un modelo con un motor PGA.
 *
 * En lugar de escribir un shader completo, se modifican los materiales estándar de
 * Three.js (onBeforeCompile) para conservar su iluminación. Se cambian dos pasos del
 * vertex shader:
 *  - posición: modelo → mundo → motor PGA → cámara
 *  - normal:   modelo → mundo → rotor PGA → cámara
 *
 * El motor se aplica en coordenadas de mundo, así la escala del modelo no altera
 * la distancia de traslación.
 */
export class PgaMotorEffect {
    #patched = new WeakSet();

    constructor() {
        // Motor identidad: rotor = 1, sin parte ideal
        this.uniforms = {
            uMotorRotor: { value: new Vector4(1, 0, 0, 0) },
            uMotorIdeal: { value: new Vector4(0, 0, 0, 0) },
        };
    }

    /** @param {{ rotor: number[], ideal: number[] }} motor Salida de motorToUniforms(). */
    setMotor({ rotor, ideal }) {
        this.uniforms.uMotorRotor.value.fromArray(rotor);
        this.uniforms.uMotorIdeal.value.fromArray(ideal);
    }

    /** Aplica el efecto a todas las mallas de un objeto (p. ej. el modelo cargado). */
    applyTo(object3D) {
        object3D.traverse((node) => {
            if (!node.isMesh) return;
            // Three.js calcula la visibilidad con la posición original (CPU);
            // como los vértices se mueven en la GPU, no hay que descartar la malla.
            node.frustumCulled = false;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            materials.forEach((material) => this.#patchMaterial(material));
        });
    }

    #patchMaterial(material) {
        // Un modelo ya mostrado antes (caché) no se vuelve a compilar
        if (this.#patched.has(material)) return;
        this.#patched.add(material);
        material.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, this.uniforms);
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', `#include <common>\n${pgaMotorCore}\n${pgaMotorChunk}`)
                .replace(
                    '#include <defaultnormal_vertex>',
                    `#include <defaultnormal_vertex>
                    transformedNormal = normalize(mat3(viewMatrix) *
                        pgaApplyDirection(normalize(mat3(modelMatrix) * objectNormal)));`,
                )
                .replace(
                    '#include <project_vertex>',
                    `vec3 pgaWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
                    vec4 mvPosition = viewMatrix * vec4(pgaApplyPoint(pgaWorldPosition), 1.0);
                    gl_Position = projectionMatrix * mvPosition;`,
                );
        };
        // Distingue este programa de los materiales sin motor en la caché de shaders
        material.customProgramCacheKey = () => 'pga-motor';
        material.needsUpdate = true;
    }
}
