// ---------------------------------------------------------------------------
// Motor PGA en la GPU
//
// La CPU (ganja.js) calcula el motor M = T·R una vez por frame y lo envía como
// dos vec4. Aquí, en el vertex shader, se aplica a cada vértice y normal.
// Equivale al producto sándwich M X M̃ de PGA; la versión en JS de este mismo
// cálculo (motorToRigid en src/core/PgaEngine.js) se prueba contra ganja.js.
// ---------------------------------------------------------------------------

uniform vec4 uMotorRotor; // (s, e12, e13, e23)       parte que rota
uniform vec4 uMotorIdeal; // (e01, e02, e03, e0123)   parte que traslada

// Rotor R = s + a12·e12 + a13·e13 + a23·e23 como cuaternión (x, y, z, w)
vec4 pgaRotorToQuat(vec4 R) {
    return vec4(-R.w, R.z, -R.y, R.x);
}

// Traslación del motor: t = -2 · ideal(D · R̃), con D la parte ideal de M
vec3 pgaMotorTranslation(vec4 R, vec4 D) {
    float s = R.x, a12 = R.y, a13 = R.z, a23 = R.w;
    return -2.0 * vec3(
         D.x * s   + D.y * a12 + D.z * a13 + D.w * a23,
        -D.x * a12 + D.y * s   + D.z * a23 - D.w * a13,
        -D.x * a13 - D.y * a23 + D.z * s   + D.w * a12
    );
}

// v' = v + 2w(q×v) + 2 q×(q×v)
vec3 pgaRotate(vec4 q, vec3 v) {
    vec3 c = cross(q.xyz, v);
    return v + 2.0 * (q.w * c + cross(q.xyz, c));
}

// Aplica el motor a un punto (rota y traslada)
vec3 pgaApplyPoint(vec3 p) {
    return pgaRotate(pgaRotorToQuat(uMotorRotor), p) + pgaMotorTranslation(uMotorRotor, uMotorIdeal);
}

// Aplica el motor a una dirección o normal (solo rota: las direcciones son puntos ideales)
vec3 pgaApplyDirection(vec3 d) {
    return pgaRotate(pgaRotorToQuat(uMotorRotor), d);
}
