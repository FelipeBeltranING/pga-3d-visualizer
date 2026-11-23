// Experimento 1: torsión al doblar ("candy wrapper").
//
// Un cilindro con dos "huesos": el de abajo no se mueve y el de arriba gira alrededor de la
// articulación (a media altura). Cada vértice mezcla los dos movimientos según su peso w
// (0 abajo, 1 arriba, transición suave en el medio). Se comparan dos formas de mezclar:
//
//  - Matrices (mezcla lineal, "linear blend skinning", lo habitual en videojuegos):
//      v' = (1 − w)·v + w·(M·v)
//    Promediar matrices de rotación NO da una rotación: el resultado encoge la malla. Con una
//    torsión de 180°, a media altura el promedio es la matriz nula y el cilindro colapsa a una línea.
//
//  - Motores PGA (mezcla de motores, equivalente a "dual quaternion skinning"):
//      M_w = normalizar((1 − w)·1 + w·M),   v' = M_w v M̃_w
//    Mezclar motores y normalizar siempre da un motor, o sea un movimiento rígido: la malla gira
//    sin perder grosor.
//
// Todo está escrito sin ganja.js (fórmulas cerradas) para poder recalcularlo en cada cambio;
// las pruebas lo comparan con ganja.js.

const smoothstep = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
};

/**
 * Cilindro vertical (eje Y) de y = 0 a y = height.
 * @returns {{ positions: Float32Array, indices: Uint32Array, weights: Float32Array, rings: number, segments: number }}
 *   weights[i] = peso del hueso de arriba para el vértice i.
 */
export const createCylinder = ({ radius = 0.45, height = 3, segments = 48, rings = 64 } = {}) => {
    const vertexCount = (rings + 1) * segments + 2; // anillos + centro de las dos tapas
    const positions = new Float32Array(vertexCount * 3);
    const weights = new Float32Array(vertexCount);
    const indices = [];

    for (let r = 0; r <= rings; r++) {
        const y = (r / rings) * height;
        const w = smoothstep(0.3 * height, 0.7 * height, y);
        for (let s = 0; s < segments; s++) {
            const a = (s / segments) * Math.PI * 2;
            const i = r * segments + s;
            positions.set([radius * Math.cos(a), y, radius * Math.sin(a)], i * 3);
            weights[i] = w;
        }
    }
    // Caras laterales (orientadas hacia afuera)
    for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segments; s++) {
            const a = r * segments + s;
            const b = r * segments + ((s + 1) % segments);
            const c = a + segments;
            const d = b + segments;
            indices.push(a, c, b, b, c, d);
        }
    }
    // Tapas
    const bottom = (rings + 1) * segments;
    const top = bottom + 1;
    positions.set([0, 0, 0], bottom * 3);
    positions.set([0, height, 0], top * 3);
    weights[bottom] = 0;
    weights[top] = 1;
    const lastRing = rings * segments;
    for (let s = 0; s < segments; s++) {
        const next = (s + 1) % segments;
        indices.push(bottom, s, next);
        indices.push(top, lastRing + next, lastRing + s);
    }
    return { positions, indices: Uint32Array.from(indices), weights, rings, segments, height, radius };
};

// ---------- Cuaterniones (w, x, y, z) ----------

const quatAxisAngle = (x, y, z, angle) => {
    const s = Math.sin(angle / 2);
    return [Math.cos(angle / 2), x * s, y * s, z * s];
};

const quatMul = (a, b) => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];

/** Rota v con el cuaternión unitario q (escribe en out[o..o+2]). */
const quatRotateInto = (out, o, q, vx, vy, vz) => {
    const [w, x, y, z] = q;
    const cx = y * vz - z * vy, cy = z * vx - x * vz, cz = x * vy - y * vx;
    out[o] = vx + 2 * (w * cx + y * cz - z * cy);
    out[o + 1] = vy + 2 * (w * cy + z * cx - x * cz);
    out[o + 2] = vz + 2 * (w * cz + x * cy - y * cx);
};

/**
 * Movimiento del hueso de arriba: torsión alrededor de Y y flexión alrededor de Z,
 * ambas con centro en la articulación (0, height/2, 0).
 * @returns {{ q: number[], t: number[] }} rotación (cuaternión unitario) y traslación: v' = q v q* + t
 */
export const upperBoneMotion = (twistDeg, bendDeg, height) => {
    const twist = quatAxisAngle(0, 1, 0, (twistDeg * Math.PI) / 180);
    const bend = quatAxisAngle(0, 0, 1, (bendDeg * Math.PI) / 180);
    const q = quatMul(bend, twist);
    // Girar alrededor del punto p: v' = q (v − p) q* + p  ⇒  t = p − q p q*
    const p = [0, height / 2, 0];
    const qp = [0, 0, 0];
    quatRotateInto(qp, 0, q, ...p);
    return { q, t: [p[0] - qp[0], p[1] - qp[1], p[2] - qp[2]] };
};

// ---------- Motores en el orden del shader: (s, e12, e13, e23, e01, e02, e03, e0123) ----------

/**
 * Motor PGA M = T·R a partir de una rotación (cuaternión unitario) y una traslación.
 * Rotor: q = (w, x, y, z) ↔ R = w − z·e12 + y·e13 − x·e23 (misma convención que motorToRigid).
 */
export const motorFromRotationTranslation = ([w, x, y, z], [tx, ty, tz]) => {
    const s = w, r12 = -z, r13 = y, r23 = -x;
    const d1 = -0.5 * tx, d2 = -0.5 * ty, d3 = -0.5 * tz;
    return [
        s, r12, r13, r23,
        s * d1 - d2 * r12 - d3 * r13,
        s * d2 + d1 * r12 - d3 * r23,
        s * d3 + d1 * r13 + d2 * r23,
        d1 * r23 - d2 * r13 + d3 * r12,
    ];
};

/**
 * Convierte un motor (no necesariamente normalizado) en una rotación unitaria y una traslación.
 * Normalizar un motor = dividir por la norma de su parte rotacional y leer la traslación
 * t = −2·ideal(D·R̃)/|R|²: siempre resulta un movimiento rígido, sin escala ni cizalla.
 */
export const motorToRotationTranslation = (m) => {
    const [s, a12, a13, a23, d1, d2, d3, d0] = m;
    const n2 = s * s + a12 * a12 + a13 * a13 + a23 * a23;
    const n = Math.sqrt(n2);
    return {
        q: [s / n, -a23 / n, a13 / n, -a12 / n],
        t: [
            (-2 * (d1 * s + d2 * a12 + d3 * a13 + d0 * a23)) / n2,
            (-2 * (-d1 * a12 + d2 * s + d3 * a23 - d0 * a13)) / n2,
            (-2 * (-d1 * a13 - d2 * a23 + d3 * s + d0 * a12)) / n2,
        ],
    };
};

const IDENTITY_MOTOR = [1, 0, 0, 0, 0, 0, 0, 0];

/** (1 − w)·A + w·B, con B cambiado de signo si hace falta para tomar el camino corto. */
export const blendMotors = (a, b, w) => {
    const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    const sign = dot < 0 ? -1 : 1; // M y −M son el mismo movimiento
    return a.map((v, i) => (1 - w) * v + w * sign * b[i]);
};

// ---------- Las dos formas de deformar la malla ----------

/** Matriz 3×3 (por filas) de un cuaternión unitario. */
const quatToMatrix = ([w, x, y, z]) => [
    1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
    2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
    2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
];

/** Mezcla lineal de matrices (linear blend skinning). Escribe en out las posiciones deformadas. */
export const skinWithMatrices = (out, { positions, weights }, motion) => {
    const m = quatToMatrix(motion.q);
    const [tx, ty, tz] = motion.t;
    for (let i = 0, o = 0; i < weights.length; i++, o += 3) {
        const x = positions[o], y = positions[o + 1], z = positions[o + 2];
        const w = weights[i];
        // (1 − w)·v + w·(M v + t)
        out[o] = (1 - w) * x + w * (m[0] * x + m[1] * y + m[2] * z + tx);
        out[o + 1] = (1 - w) * y + w * (m[3] * x + m[4] * y + m[5] * z + ty);
        out[o + 2] = (1 - w) * z + w * (m[6] * x + m[7] * y + m[8] * z + tz);
    }
    return out;
};

/** Mezcla de motores PGA (equivalente a dual quaternion skinning). Escribe en out las posiciones. */
export const skinWithMotors = (out, { positions, weights }, motion) => {
    const upper = motorFromRotationTranslation(motion.q, motion.t);
    for (let i = 0, o = 0; i < weights.length; i++, o += 3) {
        const { q, t } = motorToRotationTranslation(blendMotors(IDENTITY_MOTOR, upper, weights[i]));
        quatRotateInto(out, o, q, positions[o], positions[o + 1], positions[o + 2]);
        out[o] += t[0];
        out[o + 1] += t[1];
        out[o + 2] += t[2];
    }
    return out;
};

// ---------- Métricas ----------

/** Volumen encerrado por una malla cerrada (suma de tetraedros con el origen). */
export const meshVolume = (positions, indices) => {
    let sum = 0;
    for (let k = 0; k < indices.length; k += 3) {
        const a = indices[k] * 3, b = indices[k + 1] * 3, c = indices[k + 2] * 3;
        const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
        const bx = positions[b], by = positions[b + 1], bz = positions[b + 2];
        const cx = positions[c], cy = positions[c + 1], cz = positions[c + 2];
        sum += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    }
    return sum / 6;
};

/** Radio del anillo del medio: distancia promedio de sus vértices a su centro. */
export const middleRingRadius = (positions, { rings, segments }) => {
    const start = Math.floor(rings / 2) * segments;
    let cx = 0, cy = 0, cz = 0;
    for (let s = 0; s < segments; s++) {
        const o = (start + s) * 3;
        cx += positions[o]; cy += positions[o + 1]; cz += positions[o + 2];
    }
    cx /= segments; cy /= segments; cz /= segments;
    let r = 0;
    for (let s = 0; s < segments; s++) {
        const o = (start + s) * 3;
        r += Math.hypot(positions[o] - cx, positions[o + 1] - cy, positions[o + 2] - cz);
    }
    return r / segments;
};

/**
 * Volumen relativo (1 = sin cambio) de ambas técnicas para cada ángulo de torsión.
 * @returns {{ twist: number, matrices: number, motors: number }[]}
 */
export const volumeCurve = (cylinder, { bendDeg = 0, from = 0, to = 180, step = 5 } = {}) => {
    const v0 = meshVolume(cylinder.positions, cylinder.indices);
    const tmp = new Float32Array(cylinder.positions.length);
    const curve = [];
    for (let twist = from; twist <= to; twist += step) {
        const motion = upperBoneMotion(twist, bendDeg, cylinder.height);
        const matrices = meshVolume(skinWithMatrices(tmp, cylinder, motion), cylinder.indices) / v0;
        const motors = meshVolume(skinWithMotors(tmp, cylinder, motion), cylinder.indices) / v0;
        curve.push({ twist, matrices, motors });
    }
    return curve;
};
