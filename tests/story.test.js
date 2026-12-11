// La historia del inicio: cada paso sigue donde terminó el anterior (la escena nunca retrocede)
// y los valores que muestran las tarjetas son los que se calculan a mano.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORY_STEPS, storyText } from '../src/application/story/steps.js';
import { DICTIONARIES } from '../src/i18n/index.js';
import { computeMotorParts, AXIS_VECTORS } from '../src/core/MotionLogic.js';

const EPS = 1e-5;
const LIVE_KEYS = new Set(['P', 'L', 'R', 'T', 'M', 'angle', 'distance', 'motor8']);

const parts = (s) => computeMotorParts({
    axis: 'Y',
    angle: (s.angleDeg * Math.PI) / 180,
    distance: s.distance,
    translationAxis: s.translationAxis,
    pivot: s.pivot,
});

const close = (a, b) => Array.from(a).every((v, i) => Math.abs(v - b[i]) < EPS);
// M y −M mueven igual: la pose es la misma si coinciden salvo el signo
const samePose = (a, b) => close(a, b) || close(a, Array.from(b, (v) => -v));

const translation = (s) => {
    const axis = AXIS_VECTORS[s.translationAxis];
    return [axis.x * s.distance, axis.y * s.distance, axis.z * s.distance];
};

test('cada paso empieza donde terminó el anterior', () => {
    for (let i = 0; i + 1 < STORY_STEPS.length; i++) {
        const end = STORY_STEPS[i].scene(1);
        const start = STORY_STEPS[i + 1].scene(0);
        const name = `${STORY_STEPS[i].id} → ${STORY_STEPS[i + 1].id}`;

        // Lo que se ve en los dos pasos (el cubo o el punto) no puede saltar
        if ((end.showModel && start.showModel) || (end.showPoint && start.showPoint)) {
            assert.ok(samePose(parts(end).M, parts(start).M), `${name}: el motor salta`);
        }
        if (end.showPoint && start.showPoint) {
            assert.equal(end.pointScale, start.pointScale, `${name}: el punto cambia de tamaño`);
        }
        if (end.showLine && start.showLine) {
            assert.deepEqual(end.pivot, start.pivot, `${name}: la recta salta`);
            assert.equal(end.lineDraw, start.lineDraw, `${name}: la recta se corta`);
        }
        if (end.showArrow && start.showArrow) {
            assert.deepEqual(translation(end), translation(start), `${name}: la flecha salta`);
        }
    }
});

test('cada paso muestra valores que existen y tiene una sola idea corta, en cada idioma', () => {
    for (const step of STORY_STEPS) {
        assert.ok(step.live.length > 0 && step.live.every((key) => LIVE_KEYS.has(key)), step.id);
        for (const [code, t] of Object.entries(DICTIONARIES)) {
            const { title, body } = storyText(step, t.story);
            assert.ok(title.length <= 34, `${code}/${step.id}: título largo`);
            const paragraphs = body.match(/<p>/g) ?? [];
            assert.ok(paragraphs.length >= 1 && paragraphs.length <= 2, `${code}/${step.id}: más de dos párrafos`);
            assert.ok(!/\{\w+\}/.test(body), `${code}/${step.id}: queda un marcador sin fórmula`);
        }
    }
});

test('el motor del paso 5: giro de 90° en Y y traslación de 2 en X', () => {
    const { R, T, M } = parts(STORY_STEPS.find((s) => s.id === 'motor').scene(1));
    const h = Math.SQRT1_2;
    // R = cos 45° − sin 45° e31,  T = 1 − (2/2) e01,  M = T·R (con e01·e31 = −e03)
    assert.ok(close(R, [h, 0, -h, 0, 0, 0, 0, 0]));
    assert.ok(close(T, [1, 0, 0, 0, -1, 0, 0, 0]));
    assert.ok(close(M, [h, 0, -h, 0, -h, 0, -h, 0]));
});

test('la recta movida y el tornillo final', () => {
    const moved = parts(STORY_STEPS.find((s) => s.id === 'mover-recta').scene(1));
    // Recta vertical por (2, 0, 0): dirección e31 y momento (2,0,0)×(0,1,0) = (0,0,2) en e03
    assert.ok(close(moved.L, [0, 1, 0, 0, 0, 2]));

    const screw = parts(STORY_STEPS.find((s) => s.id === 'tornillo').scene(1));
    // θ = 540°: R = cos 270° − sin 270° L = L.  T = 1 − e02.  M = T·R = e31 + 2e03 − e0123
    assert.ok(close(screw.R, [0, 0, 1, 0, 0, 0, 2, 0]));
    assert.ok(close(screw.T, [1, 0, 0, 0, 0, -1, 0, 0]));
    assert.ok(close(screw.M, [0, 0, 1, 0, 0, 0, 2, -1]));
});
