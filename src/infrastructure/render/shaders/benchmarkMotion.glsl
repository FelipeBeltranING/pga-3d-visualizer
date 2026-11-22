// ---------------------------------------------------------------------------
// Laboratorio de rendimiento: código de vértices para los dos métodos PGA.
// Requiere pgaMotorCore.glsl antes de este código.
//
// Método B (PGA_CPU_MOTORS): la CPU calcula un motor por figura en cada frame y lo envía
// como atributo por instancia (8 números).
//
// Método C (PGA_GPU_MOTORS): la CPU envía una sola vez los datos fijos de cada figura
// (centro, eje, velocidad, fase) y en cada frame solo el tiempo. La GPU construye el motor
// con las mismas fórmulas que writeMotor (src/core/RigidMotionMath.js) y lo aplica.
// ---------------------------------------------------------------------------

#ifdef PGA_CPU_MOTORS
attribute vec4 aMotorRotor; // (s, e12, e13, e23)
attribute vec4 aMotorIdeal; // (e01, e02, e03, e0123)
#endif

#ifdef PGA_GPU_MOTORS
attribute vec3 aCenter;
attribute vec3 aAxis;  // unitario
attribute vec2 aSpin;  // (velocidad angular, fase)
uniform float uTime;

// Mismo movimiento que en la CPU: girar θ = w·t + φ alrededor de aAxis y trasladar al centro,
// con una oscilación vertical. Devuelve el motor M = T·R en (R, D).
void pgaSpinMotor(out vec4 R, out vec4 D) {
    float angle = aSpin.x * uTime + aSpin.y;
    vec3 t = aCenter + vec3(0.0, BOB_AMPLITUDE * sin(BOB_FREQUENCY * uTime + aSpin.y), 0.0);

    float h = 0.5 * angle;
    float sn = sin(h);
    float s = cos(h);
    float r12 = -sn * aAxis.z;
    float r13 = sn * aAxis.y;
    float r23 = -sn * aAxis.x;
    vec3 d = -0.5 * t;

    R = vec4(s, r12, r13, r23);
    D = vec4(
        s * d.x - d.y * r12 - d.z * r13,
        s * d.y + d.x * r12 - d.z * r23,
        s * d.z + d.x * r13 + d.y * r23,
        d.x * r23 - d.y * r13 + d.z * r12
    );
}
#endif
