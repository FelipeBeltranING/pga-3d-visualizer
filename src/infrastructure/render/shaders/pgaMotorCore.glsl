// ---------------------------------------------------------------------------
// Núcleo del motor PGA en GLSL (sin uniforms ni atributos: recibe el motor como parámetros).
//
// Un motor M (subálgebra par, 8 números) llega como dos vec4:
//   R = (s, e12, e13, e23)       parte que rota
//   D = (e01, e02, e03, e0123)   parte que traslada
// Aplicarlo equivale al producto sándwich M X M̃ de PGA. La versión en JS de este mismo
// cálculo (motorToRigid en src/core/PgaEngine.js) se prueba contra ganja.js.
// ---------------------------------------------------------------------------

// Rotor R = s + a12·e12 + a13·e13 + a23·e23 como cuaternión (x, y, z, w)
vec4 pgaRotorToQuat(vec4 R) {
    return vec4(-R.w, R.z, -R.y, R.x);
}

// Traslación del motor: t = -2 · ideal(D · R̃)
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

// Aplica el motor (R, D) a un punto: rota y traslada
vec3 pgaApplyPointM(vec4 R, vec4 D, vec3 p) {
    return pgaRotate(pgaRotorToQuat(R), p) + pgaMotorTranslation(R, D);
}

// Aplica el motor a una dirección o normal: solo rota (las direcciones son puntos ideales)
vec3 pgaApplyDirectionM(vec4 R, vec3 d) {
    return pgaRotate(pgaRotorToQuat(R), d);
}
