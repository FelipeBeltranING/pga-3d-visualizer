import * as THREE from 'three';
import { SceneManager } from '../infrastructure/render/SceneManager.js';
import { TwistScene, DriftScene } from '../infrastructure/render/ExperimentScenes.js';
import { createLineChart } from '../infrastructure/ui/lineChart.js';
import { onThemeChange } from '../infrastructure/ui/theme.js';
import {
    createCylinder, upperBoneMotion, skinWithMatrices, skinWithMotors,
    meshVolume, middleRingRadius, volumeCurve,
} from '../core/experiments/skinning.js';

const ANIMATION_DEG_PER_SECOND = 40;

const percent = (v) => `${(v * 100).toFixed(1)} %`;
const degrees = (v) => (v === 0 ? '0° exacto' : v < 0.01 ? `${v.toExponential(1)}°` : `${v.toFixed(2)}°`);
/** Error relativo como porcentaje, legible tanto para 0.003 % como para 1083 %. */
const relative = (v) => {
    const pct = v * 100;
    if (pct === 0) return '0 %';
    if (pct < 0.01) return `${pct.toExponential(1)} %`;
    return `${pct < 10 ? pct.toFixed(2) : Math.round(pct)} %`;
};
const compact = (v) => (v >= 1000 ? `${v / 1000}k`.replace('000k', 'M') : String(v));

/** Página de experimentos: torsión al doblar y error acumulado. */
export class ExperimentsController {
    /** @param {HTMLElement} root */
    constructor(root) {
        this.root = root;
        this.$ = (selector) => root.querySelector(selector);
    }

    init() {
        this.#initTwist();
        this.#initDrift();
        onThemeChange((theme) => {
            this.twistManager.setTheme(theme);
            this.twistScene.setTheme(theme);
            this.driftManager.setTheme(theme);
            this.driftScene.setTheme(theme);
        });
    }

    // ---------- Experimento 1: torsión ----------

    #initTwist() {
        this.cylinder = createCylinder();
        this.volume0 = meshVolume(this.cylinder.positions, this.cylinder.indices);
        this.matrixPositions = new Float32Array(this.cylinder.positions.length);
        this.pgaPositions = new Float32Array(this.cylinder.positions.length);

        this.twistManager = new SceneManager(this.$('#twist-canvas'), {
            showAxes: false,
            cameraPosition: new THREE.Vector3(0, 0.8, 5.6),
            target: new THREE.Vector3(0, 0, 0),
        });
        this.twistScene = new TwistScene(this.twistManager.scene, this.cylinder);

        this.volumeChart = createLineChart(this.$('[data-chart="volume"]'), {
            title: 'Volumen conservado según el ángulo de torsión, con matrices y con motores PGA',
            xLabel: 'Torsión (grados)',
            yLabel: 'Volumen',
            yDomain: [0.6, 1.05],
            xFormat: (v) => `${v}°`,
            yFormat: (v) => `${Math.round(v * 100)} %`,
        });

        const twist = this.$('[data-input="twist"]');
        const bend = this.$('[data-input="bend"]');
        const animate = this.$('[data-input="animate-twist"]');
        twist.addEventListener('input', () => this.#updateTwist());
        bend.addEventListener('input', () => { this.#updateVolumeCurve(); this.#updateTwist(); });

        let direction = 1;
        this.twistManager.onUpdate((delta) => {
            if (!animate.checked) return;
            let value = Number(twist.value) + direction * ANIMATION_DEG_PER_SECOND * delta;
            if (value >= 180 || value <= 0) { direction *= -1; value = Math.min(180, Math.max(0, value)); }
            twist.value = String(value);
            this.#updateTwist();
        });

        this.#updateVolumeCurve();
        this.#updateTwist();
    }

    #updateTwist() {
        const twist = Number(this.$('[data-input="twist"]').value);
        const bend = Number(this.$('[data-input="bend"]').value);
        this.$('[data-output="twist"]').textContent = `${Math.round(twist)}°`;
        this.$('[data-output="bend"]').textContent = `${Math.round(bend)}°`;

        const motion = upperBoneMotion(twist, bend, this.cylinder.height);
        skinWithMatrices(this.matrixPositions, this.cylinder, motion);
        skinWithMotors(this.pgaPositions, this.cylinder, motion);
        this.twistScene.update(this.matrixPositions, this.pgaPositions);

        const { indices, radius } = this.cylinder;
        this.#setTile('volume-matrix', percent(meshVolume(this.matrixPositions, indices) / this.volume0));
        this.#setTile('volume-pga', percent(meshVolume(this.pgaPositions, indices) / this.volume0));
        this.#setTile('radius-matrix', percent(middleRingRadius(this.matrixPositions, this.cylinder) / radius));
        this.#setTile('radius-pga', percent(middleRingRadius(this.pgaPositions, this.cylinder) / radius));
        this.volumeChart.setMarker(Math.round(twist));
    }

    #updateVolumeCurve() {
        const bendDeg = Number(this.$('[data-input="bend"]').value);
        const curve = volumeCurve(this.cylinder, { bendDeg, step: 5 });
        this.volumeChart.update({
            series: [
                { label: 'Matrices (mezcla lineal)', short: 'Matrices', colorVar: '--series-matrix', values: curve.map((c) => ({ x: c.twist, y: c.matrices })) },
                { label: 'Motores PGA', short: 'PGA', colorVar: '--series-pga', values: curve.map((c) => ({ x: c.twist, y: c.motors })) },
            ],
        });
    }

    // ---------- Experimento 2: error acumulado ----------

    #initDrift() {
        this.driftManager = new SceneManager(this.$('#drift-canvas'), {
            showAxes: false,
            cameraPosition: new THREE.Vector3(0, 2.2, 6.5),
            target: new THREE.Vector3(0, 0, 0),
        });
        this.driftScene = new DriftScene(this.driftManager.scene);

        this.shearChart = createLineChart(this.$('[data-chart="shear"]'), {
            title: 'Cizalla acumulada según la cantidad de rotaciones compuestas',
            xLabel: 'Rotaciones compuestas',
            yLabel: 'Cizalla (grados)',
            xLog: true,
            xFormat: compact,
            yFormat: (v) => (v === 0 ? '0' : v < 0.01 ? v.toExponential(0) : `${+v.toFixed(2)}`),
        });
        this.orientationChart = createLineChart(this.$('[data-chart="orientation"]'), {
            title: 'Error de orientación según la cantidad de rotaciones compuestas',
            xLabel: 'Rotaciones compuestas',
            yLabel: 'Error (grados)',
            xLog: true,
            yLog: true,
            xFormat: compact,
            yFormat: (v) => (v < 0.01 ? v.toExponential(0) : `${+v.toPrecision(2)}`),
        });

        this.worker = new Worker(new URL('./driftWorker.js', import.meta.url), { type: 'module' });
        this.worker.onmessage = ({ data }) => this.#onWorkerMessage(data);
        this.$('[data-action="simulate"]').addEventListener('click', () => this.#simulate());
        this.$('[data-action="cost"]').addEventListener('click', () => {
            this.$('[data-action="cost"]').disabled = true;
            this.#setTile('cost-ratio', '…');
            this.worker.postMessage({ type: 'cost', iterations: 1_000_000 });
        });

        this.#simulate();
    }

    #simulate() {
        const bits = Number(this.$('[data-input="precision"]').value);
        const steps = Number(this.$('[data-input="steps"]').value);
        this.$('[data-action="simulate"]').disabled = true;
        this.$('[data-drift-status]').textContent = 'Simulando…';
        this.worker.postMessage({ type: 'simulate', options: { bits, steps } });
    }

    #onWorkerMessage(data) {
        if (data.type === 'progress') {
            this.$('[data-drift-status]').textContent = `Simulando… ${Math.round(data.fraction * 100)} %`;
        } else if (data.type === 'simulated') {
            const { series, matrix, rotor } = data.result;
            const last = series.at(-1);
            this.#setTile('shear-matrix', degrees(last.matrixShearDeg));
            this.#setTile('shear-pga', degrees(last.rotorShearDeg));
            this.#setTile('scale-matrix', relative(last.matrixScale));
            this.#setTile('scale-pga', relative(last.rotorScale));
            this.driftScene.show(matrix, rotor);

            const line = (label, short, colorVar, key) => ({
                label, short, colorVar, values: series.map((p) => ({ x: p.step, y: p[key] })),
            });
            this.shearChart.update({
                series: [
                    line('Matriz 3×3', 'Matriz', '--series-matrix', 'matrixShearDeg'),
                    line('Rotor PGA (siempre 0)', 'Rotor', '--series-pga', 'rotorShearDeg'),
                ],
            });
            this.orientationChart.update({
                series: [
                    line('Matriz 3×3', 'Matriz', '--series-matrix', 'matrixOrientationDeg'),
                    line('Rotor PGA', 'Rotor', '--series-pga', 'rotorOrientationDeg'),
                ],
            });
            this.$('[data-action="simulate"]').disabled = false;
            this.$('[data-drift-status]').textContent = `Listo: ${last.step.toLocaleString('es-CO')} rotaciones compuestas.`;
        } else if (data.type === 'cost') {
            const { matrixMs, rotorMs } = data.result;
            this.#setTile('cost-matrix', matrixMs.toFixed(0));
            this.#setTile('cost-pga', rotorMs.toFixed(0));
            this.#setTile('cost-ratio', `${(matrixMs / rotorMs).toFixed(1)}× más rápido`);
            this.$('[data-action="cost"]').disabled = false;
        }
    }

    #setTile(key, value) {
        const el = this.$(`[data-tile="${key}"]`);
        if (el) el.textContent = value;
    }
}
