import { Vector4 } from 'three';
import { motorGLSL } from 'chasles/glsl';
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
 * la distancia de traslación. Las funciones del shader (chs_applyPoint, chs_applyDirection) son
 * las de chasles/glsl. No se usa patchMaterialForMotors de chasles/three porque ese aplica un motor
 * por instancia en coordenadas del objeto, y aquí hay un solo motor (uniform) en coordenadas de mundo.
 */
export class PgaMotorEffect {
    #patched = new WeakSet();

    constructor() {
        // Motor identidad: rotor = 1, sin parte ideal
        this.uniforms = {
            uMotorR: { value: new Vector4(1, 0, 0, 0) },
            uMotorD: { value: new Vector4(0, 0, 0, 0) },
        };
    }

    /** @param {ArrayLike<number>} M Motor de chasles: (s, e23, e31, e12 | e01, e02, e03, e0123). */
    setMotor(M) {
        this.uniforms.uMotorR.value.fromArray(M, 0);
        this.uniforms.uMotorD.value.fromArray(M, 4);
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
                .replace('#include <common>', `#include <common>\n${motorGLSL}\n${pgaMotorChunk}`)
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
