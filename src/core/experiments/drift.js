// Experimento 2: error acumulado al componer muchas rotaciones.
//
// Una animación, un robot o una simulación física componen pequeñas rotaciones miles de veces:
// R ← R · ΔR. Con números de precisión finita cada producto se redondea y el error se acumula.
// Se compara lo mismo con dos representaciones, guardando cada resultado en la misma precisión:
//
//  - Matriz 3×3 (9 números): al redondear deja de ser una rotación y aparecen DOS tipos de
//    error: escala (los ejes cambian de largo) y CIZALLA (los ejes dejan de ser perpendiculares,
//    la figura se deforma). Corregirla exige ortonormalizar (Gram-Schmidt).
//  - Rotor PGA (4 números, la parte de rotación de un motor): cualquier rotor no nulo es una
//    rotación por una escala uniforme. Su único error posible es de ESCALA: la cizalla es cero por
//    construcción, y se corrige dividiendo por su norma.

/**
 * Redondeo a `bits` bits de mantisa: 52 = float64 (sin redondeo extra), 23 = float32,
 * 10 = float16 (media precisión), 7 = bfloat16. Los dos últimos se simulan.
 */
export const createRounder = (bits) => {
    if (bits >= 52) return (x) => x;
    if (bits === 23) return Math.fround;
    return (x) => {
        if (x === 0 || !Number.isFinite(x)) return x;
        const scale = 2 ** (Math.floor(Math.log2(Math.abs(x))) - bits);
        return Math.round(x / scale) * scale;
    };
};

export const PRECISIONS = Object.freeze([
    { bits: 52, name: 'float64 (doble)' },
    { bits: 23, name: 'float32 (la de las GPU)' },
    { bits: 10, name: 'float16 (media, simulada)' },
    { bits: 7, name: 'bfloat16 (simulada)' },
]);

/** Generador pseudoaleatorio con semilla (Park-Miller): la misma secuencia en cada ejecución. */
const createRandom = (seed) => {
    let state = seed % 2147483647 || 1;
    return () => {
        state = (state * 16807) % 2147483647;
        return state / 2147483647;
    };
};

/**
 * Producto de rotores, guardados como cuaterniones (w, x, y, z) = (s, −e23, −e31, −e12):
 * es rotor.mul de chasles (las pruebas lo comprueban). Se escribe aquí a mano porque la simulación
 * redondea cada resultado a float64, float16 o bfloat16, y chasles solo trabaja con Float32Array.
 */
export const rotorMul = (a, b) => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];

const quatToMatrix = ([w, x, y, z]) => [
    1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
    2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
    2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
];

const matMul = (a, b) => {
    const out = new Array(9);
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            out[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
        }
    }
    return out;
};

const column = (m, j) => [m[j], m[3 + j], m[6 + j]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => Math.sqrt(dot(a, a));

/**
 * Cuánto se deformó una matriz que debería ser una rotación.
 * scale: máximo |largo de un eje − 1|. shearDeg: máximo desvío de 90° entre dos ejes (grados).
 */
export const matrixDeformation = (m) => {
    const cols = [column(m, 0), column(m, 1), column(m, 2)];
    const lengths = cols.map(norm);
    const scale = Math.max(...lengths.map((l) => Math.abs(l - 1)));
    let shearDeg = 0;
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
        const cos = Math.min(1, Math.max(-1, dot(cols[a], cols[b]) / (lengths[a] * lengths[b])));
        shearDeg = Math.max(shearDeg, Math.abs(90 - (Math.acos(cos) * 180) / Math.PI));
    }
    return { scale, shearDeg };
};

/**
 * Cuánto se deformó un rotor. Aplicado con el sándwich, un rotor q escala los vectores por |q|²;
 * la cizalla es exactamente 0 para cualquier rotor no nulo.
 */
export const rotorDeformation = (q) => ({ scale: Math.abs(dot4(q, q) - 1), shearDeg: 0 });
const dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];

/** Ortonormaliza una matriz 3×3 por columnas (Gram-Schmidt): la corrección habitual. */
export const orthonormalize = (m) => {
    const c0 = column(m, 0);
    const n0 = norm(c0);
    const e0 = c0.map((v) => v / n0);
    const c1 = column(m, 1);
    const p1 = dot(c1, e0);
    const u1 = c1.map((v, i) => v - p1 * e0[i]);
    const n1 = norm(u1);
    const e1 = u1.map((v) => v / n1);
    const e2 = [e0[1] * e1[2] - e0[2] * e1[1], e0[2] * e1[0] - e0[0] * e1[2], e0[0] * e1[1] - e0[1] * e1[0]];
    return [e0[0], e1[0], e2[0], e0[1], e1[1], e2[1], e0[2], e1[2], e2[2]];
};

/** Normaliza un rotor: la corrección del rotor. */
export const normalizeRotor = (q) => {
    const n = Math.sqrt(dot4(q, q));
    return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
};

/** Ángulo (grados) entre la orientación de una matriz y la de un cuaternión de referencia. */
const orientationErrorMatrix = (m, ref) => {
    const r = quatToMatrix(ref);
    const o = orthonormalize(m);
    let trace = 0; // traza de oᵀ·r
    for (let i = 0; i < 9; i++) trace += o[i] * r[i];
    return (Math.acos(Math.min(1, Math.max(-1, (trace - 1) / 2))) * 180) / Math.PI;
};
const orientationErrorRotor = (q, ref) =>
    (2 * Math.acos(Math.min(1, Math.abs(dot4(normalizeRotor(q), ref)))) * 180) / Math.PI;

/**
 * Compone `steps` rotaciones pequeñas aleatorias con matriz y con rotor, redondeando cada
 * resultado a la precisión elegida, y mide la deformación en puntos espaciados de forma logarítmica.
 * @param {{ steps: number, bits: number, angleDeg?: number, seed?: number, samples?: number }} options
 * @param {(fraction: number) => void} [onProgress]
 */
export const simulateDrift = ({ steps, bits, angleDeg = 0.5, seed = 2026, samples = 40 }, onProgress) => {
    const round = createRounder(bits);
    const random = createRandom(seed);
    const angle = (angleDeg * Math.PI) / 180;

    // Puntos de medición: logarítmicos entre 1 y steps
    const checkpoints = new Set();
    for (let k = 0; k <= samples; k++) checkpoints.add(Math.max(1, Math.round(steps ** (k / samples))));

    let matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    let rotor = [1, 0, 0, 0];
    let reference = [1, 0, 0, 0]; // en float64, normalizado: la orientación "verdadera"
    const series = [];

    for (let step = 1; step <= steps; step++) {
        // Eje aleatorio uniforme en la esfera, ángulo fijo pequeño
        const z = random() * 2 - 1;
        const phi = random() * Math.PI * 2;
        const r = Math.sqrt(1 - z * z);
        const s = Math.sin(angle / 2);
        const dq = [Math.cos(angle / 2), r * Math.cos(phi) * s, r * Math.sin(phi) * s, z * s];

        // Cada representación guarda sus números en la precisión elegida
        rotor = rotorMul(rotor, dq.map(round)).map(round);
        matrix = matMul(matrix, quatToMatrix(dq).map(round)).map(round);
        reference = normalizeRotor(rotorMul(reference, dq));

        if (checkpoints.has(step)) {
            const m = matrixDeformation(matrix);
            const q = rotorDeformation(rotor);
            series.push({
                step,
                matrixScale: m.scale,
                matrixShearDeg: m.shearDeg,
                rotorScale: q.scale,
                rotorShearDeg: q.shearDeg,
                matrixOrientationDeg: orientationErrorMatrix(matrix, reference),
                rotorOrientationDeg: orientationErrorRotor(rotor, reference),
            });
            onProgress?.(step / steps);
        }
    }
    return { series, matrix, rotor };
};

// Versiones "en el lugar" (sin crear arreglos) para medir el costo de corregir de forma justa

/** Gram-Schmidt sobre las columnas de m (por filas), escribiendo en m. */
const orthonormalizeInPlace = (m) => {
    let n = Math.sqrt(m[0] * m[0] + m[3] * m[3] + m[6] * m[6]);
    m[0] /= n; m[3] /= n; m[6] /= n;
    const p = m[1] * m[0] + m[4] * m[3] + m[7] * m[6];
    m[1] -= p * m[0]; m[4] -= p * m[3]; m[7] -= p * m[6];
    n = Math.sqrt(m[1] * m[1] + m[4] * m[4] + m[7] * m[7]);
    m[1] /= n; m[4] /= n; m[7] /= n;
    m[2] = m[3] * m[7] - m[6] * m[4];
    m[5] = m[6] * m[1] - m[0] * m[7];
    m[8] = m[0] * m[4] - m[3] * m[1];
};

const normalizeRotorInPlace = (q) => {
    const n = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
    q[0] /= n; q[1] /= n; q[2] /= n; q[3] /= n;
};

/**
 * Tiempo de corregir `iterations` veces: ortonormalizar una matriz 3×3 (Gram-Schmidt, 2 raíces)
 * contra normalizar un rotor (1 raíz). Ambas sin crear objetos, para comparar solo la matemática.
 * @returns {{ matrixMs: number, rotorMs: number }}
 */
export const measureCorrectionCost = (iterations = 1_000_000) => {
    const m = new Float64Array(9);
    const q = new Float64Array(4);
    // Antes de cada corrección se perturba un poco el valor, como haría la deriva
    const resetMatrix = (k) => { m.set([1 + k * 1e-9, 1e-6, 0, -1e-6, 1, 2e-6, 0, -2e-6, 1]); };
    const resetRotor = (k) => { q.set([1 + k * 1e-9, 1e-6, -1e-6, 2e-6]); };
    let sink = 0; // evita que el motor de JavaScript elimine el cálculo

    // Calentamiento para que ambos lleguen optimizados
    for (let i = 0; i < 20_000; i++) {
        resetMatrix(i); orthonormalizeInPlace(m); resetRotor(i); normalizeRotorInPlace(q);
        sink += m[0] + q[0];
    }

    let start = performance.now();
    for (let i = 0; i < iterations; i++) { resetMatrix(i); orthonormalizeInPlace(m); sink += m[8]; }
    const matrixMs = performance.now() - start;

    start = performance.now();
    for (let i = 0; i < iterations; i++) { resetRotor(i); normalizeRotorInPlace(q); sink += q[3]; }
    const rotorMs = performance.now() - start;

    return { matrixMs, rotorMs, sink };
};
