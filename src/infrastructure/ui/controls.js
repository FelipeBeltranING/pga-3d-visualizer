// Panel de controles: figura y color, recta de rotación (eje + punto por el que pasa), ángulo,
// eje y distancia de traslación, animación y lectura en vivo de L, R, T y M = T·R.
// Solo maneja el DOM: avisa de los cambios con onChange y no sabe nada de PGA.

const AXES = ['X', 'Y', 'Z'];

export const DEFAULT_STATE = Object.freeze({
    figure: 'cube',
    color: 'blue',
    axis: 'Y',
    angleDeg: 0,
    pivotX: 0,
    pivotY: 0,
    pivotZ: 0,
    translationAxis: 'X',
    distance: 0,
    animate: false,
});

const LIMITS = { angle: 180, distance: 3, pivot: 3 };
const PIVOT_KEYS = ['pivotX', 'pivotY', 'pivotZ'];

const axisButtons = (name) => `
    <div class="grid grid-cols-3 gap-1 rounded-lg bg-white/5 p-1" role="radiogroup" data-group="${name}">
        ${AXES.map((axis) => `
            <button type="button" role="radio" data-axis="${axis}"
                class="rounded-md py-1.5 text-sm font-semibold transition-colors">${axis}</button>`).join('')}
    </div>`;

const slider = (name, min, max, step) => `
    <input type="range" data-input="${name}" min="${min}" max="${max}" step="${step}"
        class="w-full accent-sky-400 cursor-pointer">`;

const appearanceSection = (figures, colors) => `
    <fieldset class="mb-5 space-y-3">
        <legend class="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-300">Figura y color</legend>
        <select data-input="figure" aria-label="Figura"
            class="w-full cursor-pointer rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
            ${figures.map((f) => `<option value="${f.id}" class="bg-neutral-900">${f.name}</option>`).join('')}
        </select>
        <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="Color">
            ${colors.map((c) => `
                <button type="button" role="radio" data-color="${c.id}" title="${c.name}" aria-label="${c.name}"
                    style="background:${c.hex}"
                    class="h-7 w-7 cursor-pointer rounded-full ring-offset-2 ring-offset-neutral-900 transition"></button>`).join('')}
        </div>
    </fieldset>`;

const template = (figures, colors) => `
    <h2 class="mb-4 text-lg font-bold text-white">Controles</h2>
    ${appearanceSection(figures, colors)}

    <fieldset class="mb-5 space-y-2">
        <legend class="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-300">Rotación · rotor R</legend>
        ${axisButtons('axis')}
        <label class="flex justify-between text-sm"><span>Ángulo</span><output data-output="angle" class="font-mono text-white"></output></label>
        ${slider('angle', -LIMITS.angle, LIMITS.angle, 1)}
        <p class="pt-2 text-sm">La recta de rotación <span class="font-mono text-amber-300">L</span> pasa por el punto:</p>
        ${PIVOT_KEYS.map((key) => `
            <label class="grid grid-cols-[1.5rem_1fr_3rem] items-center gap-2 text-sm">
                <span class="font-mono">${key.at(-1).toLowerCase()}</span>
                ${slider(key, -LIMITS.pivot, LIMITS.pivot, 0.1)}
                <output data-output="${key}" class="text-right font-mono text-white"></output>
            </label>`).join('')}
    </fieldset>

    <fieldset class="mb-5 space-y-2">
        <legend class="mb-2 text-xs font-semibold uppercase tracking-wider text-pink-400">Traslación · traslador T</legend>
        ${axisButtons('translationAxis')}
        <label class="flex justify-between text-sm"><span>Distancia</span><output data-output="distance" class="font-mono text-white"></output></label>
        ${slider('distance', -LIMITS.distance, LIMITS.distance, 0.01)}
    </fieldset>

    <div class="mb-5 flex gap-2">
        <button type="button" data-action="animate"
            class="flex-1 rounded-lg border border-sky-400/40 py-2 text-sm font-semibold text-sky-300 hover:bg-sky-400/10"></button>
        <button type="button" data-action="reset"
            class="flex-1 rounded-lg border border-white/15 py-2 text-sm font-semibold hover:bg-white/5">Reiniciar</button>
    </div>

    <div class="space-y-2 border-t border-white/10 pt-4 font-mono text-xs leading-relaxed">
        <p><span class="text-amber-300">L</span> = <span data-readout="L" class="break-words text-white"></span></p>
        <p><span class="text-sky-300">R</span> = <span data-readout="R" class="break-words text-white"></span></p>
        <p><span class="text-pink-400">T</span> = <span data-readout="T" class="break-words text-white"></span></p>
        <p><span class="text-sky-300">M</span> = T·R = <span data-readout="M" class="break-words text-white"></span></p>
    </div>`;

/**
 * Crea el panel dentro de `container`.
 * @param {HTMLElement} container
 * @param {object} options
 * @param {{ id: string, name: string }[]} options.figures Figuras disponibles.
 * @param {{ id: string, name: string, hex: string }[]} options.colors Colores disponibles.
 * @param {(state: typeof DEFAULT_STATE) => void} options.onChange Cambió algo del movimiento.
 * @param {(figureId: string) => void} options.onFigureChange Cambió la figura.
 * @param {(colorId: string) => void} options.onColorChange Cambió el color.
 */
export const createControls = (container, { figures, colors, onChange, onFigureChange, onColorChange }) => {
    if (!container) throw new Error('createControls: no se encontró el contenedor de controles.');
    container.innerHTML = template(figures, colors);

    const $ = (selector) => container.querySelector(selector);
    let state = { ...DEFAULT_STATE };

    const render = () => {
        for (const group of ['axis', 'translationAxis']) {
            container.querySelectorAll(`[data-group="${group}"] button`).forEach((button) => {
                const active = button.dataset.axis === state[group];
                button.setAttribute('aria-checked', String(active));
                button.classList.toggle('bg-sky-500', active);
                button.classList.toggle('text-black', active);
                button.classList.toggle('text-gray-300', !active);
                button.classList.toggle('hover:bg-white/10', !active);
            });
        }
        $('[data-input="figure"]').value = state.figure;
        container.querySelectorAll('[data-color]').forEach((button) => {
            const active = button.dataset.color === state.color;
            button.setAttribute('aria-checked', String(active));
            button.classList.toggle('ring-2', active);
            button.classList.toggle('ring-white', active);
            button.classList.toggle('opacity-60', !active);
            button.classList.toggle('hover:opacity-100', !active);
        });
        $('[data-input="angle"]').value = state.angleDeg;
        for (const key of PIVOT_KEYS) {
            $(`[data-input="${key}"]`).value = state[key];
            $(`[data-output="${key}"]`).textContent = state[key].toFixed(1);
        }
        $('[data-input="distance"]').value = state.distance;
        $('[data-output="angle"]').textContent = `${Math.round(state.angleDeg)}°`;
        $('[data-output="distance"]').textContent = state.distance.toFixed(2);
        $('[data-action="animate"]').textContent = state.animate ? 'Pausar' : 'Animar';
    };

    const update = (patch) => {
        state = { ...state, ...patch };
        render();
        onChange(state);
    };

    container.querySelectorAll('[data-group] button').forEach((button) => {
        button.addEventListener('click', () => update({ [button.parentElement.dataset.group]: button.dataset.axis }));
    });
    $('[data-input="angle"]').addEventListener('input', (e) => update({ angleDeg: Number(e.target.value) }));
    $('[data-input="distance"]').addEventListener('input', (e) => update({ distance: Number(e.target.value) }));
    for (const key of PIVOT_KEYS) {
        $(`[data-input="${key}"]`).addEventListener('input', (e) => update({ [key]: Number(e.target.value) }));
    }
    $('[data-action="animate"]').addEventListener('click', () => update({ animate: !state.animate }));
    // Reiniciar vuelve el movimiento a cero, pero conserva la figura y el color elegidos
    $('[data-action="reset"]').addEventListener('click', () =>
        update({ ...DEFAULT_STATE, figure: state.figure, color: state.color }));

    $('[data-input="figure"]').addEventListener('change', (e) => {
        state = { ...state, figure: e.target.value };
        render();
        onFigureChange(state.figure);
    });
    container.querySelectorAll('[data-color]').forEach((button) => {
        button.addEventListener('click', () => {
            state = { ...state, color: button.dataset.color };
            render();
            onColorChange(state.color);
        });
    });

    render();

    return {
        getState: () => state,
        /** Cambia el estado desde fuera (p. ej. la animación) y notifica con onChange. */
        setState: update,
        /** Muestra los multivectores ya formateados como texto. */
        showMotor: ({ L, R, T, M }) => {
            $('[data-readout="L"]').textContent = L;
            $('[data-readout="R"]').textContent = R;
            $('[data-readout="T"]').textContent = T;
            $('[data-readout="M"]').textContent = M;
        },
    };
};

/** Envuelve un ángulo en grados al rango [-180, 180). */
export const wrapDegrees = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
