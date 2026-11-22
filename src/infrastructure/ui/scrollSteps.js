// Seguimiento del scroll por pasos, para la historia contada con scroll ("scrollytelling").
//
// Cada paso es un elemento alto de la página. Hay una línea imaginaria a cierta altura de la
// ventana (ANCHOR, 60 % desde arriba): el paso activo es el último cuyo borde superior ya la
// cruzó, y su avance va de 0 (su borde superior toca la línea) a 1 (su borde inferior la toca).
// Así, el scroll funciona como la barra de reproducción de cada animación.

const ANCHOR = 0.6;

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * @param {HTMLElement[]} steps Elementos de cada paso, en orden.
 * @param {{ activeClass?: string }} [options]
 * @returns {{ read: () => { index: number, progress: number }, dispose: () => void }}
 */
export const trackScrollSteps = (steps, { activeClass = 'is-active' } = {}) => {
    let state = { index: 0, progress: 0 };
    let dirty = true;
    let activeElement = null;

    const markDirty = () => { dirty = true; };
    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', markDirty, { passive: true });

    const compute = () => {
        const line = window.innerHeight * ANCHOR;
        let index = 0;
        steps.forEach((el, i) => {
            if (el.getBoundingClientRect().top <= line) index = i;
        });
        const rect = steps[index].getBoundingClientRect();
        // Antes de llegar a la historia, el primer paso está en 0; después del último, en 1
        const progress = clamp01((line - rect.top) / rect.height);
        return { index, progress };
    };

    return {
        /** Estado actual. Solo recalcula si hubo scroll o cambio de tamaño desde la última lectura. */
        read() {
            if (dirty) {
                dirty = false;
                state = compute();
                const el = steps[state.index];
                if (el !== activeElement) {
                    activeElement?.classList.remove(activeClass);
                    el.classList.add(activeClass);
                    activeElement = el;
                }
            }
            return state;
        },
        dispose() {
            window.removeEventListener('scroll', markDirty);
            window.removeEventListener('resize', markDirty);
        },
    };
};
