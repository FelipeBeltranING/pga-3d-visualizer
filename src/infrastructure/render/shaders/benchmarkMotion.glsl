// ---------------------------------------------------------------------------
// Laboratorio de rendimiento: código de vértices de los métodos B, C, D y E.
// (El método A usa el camino normal de Three.js: instanceMatrix.)
// Requiere motorGLSL de chasles/glsl antes de este código (chs_applyPoint, chs_applyDirection).
//
// B (PGA_CPU_MOTORS): la CPU calcula un motor por figura en cada frame (chasles) y lo envía
//   como atributo por instancia (8 números, dos vec4).
//
// C (PGA_GPU_MOTORS) y D (MATRIX_GPU): la CPU envía una sola vez los datos fijos de cada
//   figura (centro, eje, velocidad, fase) y en cada frame solo el tiempo. La GPU construye
//   la transformación de cada figura con las mismas fórmulas que la CPU
//   (src/core/RigidMotionMath.js): un motor PGA en C, una matriz 4×4 en D.
//   Así C contra D compara PGA y matrices con el cálculo en el mismo lugar.
// ---------------------------------------------------------------------------

// E (MATRIX_3X4_CPU): la CPU calcula las tres primeras filas de la matriz (12 números).
#ifdef MATRIX_3X4_CPU
attribute vec4 aRow0;
attribute vec4 aRow1;
attribute vec4 aRow2;
#endif

#ifdef PGA_CPU_MOTORS
attribute vec4 aMotorR; // (s, e23, e31, e12)
attribute vec4 aMotorD; // (e01, e02, e03, e0123)
#endif

#if defined(PGA_GPU_MOTORS) || defined(MATRIX_GPU)
attribute vec3 aCenter;
attribute vec3 aAxis;  // unitario
attribute vec2 aSpin;  // (velocidad angular, fase)
uniform float uTime;

// El movimiento de cada figura: girar θ = w·t + φ alrededor de aAxis y trasladar al centro,
// con una oscilación vertical
float spinAngle() {
    return aSpin.x * uTime + aSpin.y;
}

vec3 spinTranslation() {
    return aCenter + vec3(0.0, BOB_AMPLITUDE * sin(BOB_FREQUENCY * uTime + aSpin.y), 0.0);
}
#endif

#ifdef PGA_GPU_MOTORS
// Motor M = T·R en (R, D), igual que writeMotor (motor.fromRotationTranslation de chasles).
// chasles/glsl todavía no trae constructores, así que se escribe aquí:
//   q = (eje·sin(θ/2), cos(θ/2)),  R = (cos(θ/2), −eje·sin(θ/2)),
//   D = t'·q con t' = −t/2  →  D = (w·t' + t' × q, −t'·q)
void pgaSpinMotor(out vec4 R, out vec4 D) {
    float h = 0.5 * spinAngle();
    vec3 q = aAxis * sin(h);
    float w = cos(h);
    vec3 t = -0.5 * spinTranslation();

    R = vec4(w, -q);
    D = vec4(w * t + cross(t, q), -dot(t, q));
}
#endif

#ifdef MATRIX_GPU
// Matriz 4×4 desde el cuaternión q = (eje·sin(θ/2), cos(θ/2)) y la traslación, igual que writeMatrix
mat4 spinMatrix() {
    float h = 0.5 * spinAngle();
    vec3 t = spinTranslation();

    float sn = sin(h);
    float x = aAxis.x * sn, y = aAxis.y * sn, z = aAxis.z * sn, w = cos(h);
    float x2 = x + x, y2 = y + y, z2 = z + z;
    float xx = x * x2, xy = x * y2, xz = x * z2;
    float yy = y * y2, yz = y * z2, zz = z * z2;
    float wx = w * x2, wy = w * y2, wz = w * z2;

    // GLSL arma las matrices por columnas, igual que el Float32Array de writeMatrix
    return mat4(
        1.0 - (yy + zz), xy + wz, xz - wy, 0.0,
        xy - wz, 1.0 - (xx + zz), yz + wx, 0.0,
        xz + wy, yz - wx, 1.0 - (xx + yy), 0.0,
        t.x, t.y, t.z, 1.0
    );
}
#endif
