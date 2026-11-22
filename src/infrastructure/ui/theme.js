// Tema claro / oscuro de todo el sitio.
// - Primera visita: sigue la preferencia del sistema operativo.
// - Si el usuario elige uno, se guarda en localStorage y se respeta en todas las páginas.
// El <head> de cada página aplica el tema antes de pintar (evita el parpadeo);
// este módulo se encarga de cambiarlo y de avisar a quien lo necesite (p. ej. la escena 3D).

const STORAGE_KEY = 'pga-theme';
const EVENT = 'themechange';

/** @returns {'light' | 'dark'} */
export const getTheme = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

/** @param {'light' | 'dark'} theme */
export const setTheme = (theme) => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
        localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // Modo privado o almacenamiento bloqueado: el tema funciona igual, solo no se recuerda
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { theme } }));
};

export const toggleTheme = () => setTheme(getTheme() === 'dark' ? 'light' : 'dark');

/**
 * Ejecuta `callback(theme)` ahora y cada vez que cambie el tema.
 * @returns {() => void} Función para dejar de escuchar.
 */
export const onThemeChange = (callback) => {
    const listener = (event) => callback(event.detail.theme);
    window.addEventListener(EVENT, listener);
    callback(getTheme());
    return () => window.removeEventListener(EVENT, listener);
};
