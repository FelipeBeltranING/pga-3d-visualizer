// ---------------------------------------------------------------------------
// Motor PGA único para todo el modelo (visualizador e historia).
// La CPU (chasles) calcula el motor M = T·R una vez por cambio y lo envía como dos uniforms,
// con el mismo orden que su Float32Array(8). Requiere motorGLSL de chasles/glsl antes de este código.
// ---------------------------------------------------------------------------

uniform vec4 uMotorR; // (s, e23, e31, e12)       parte que rota
uniform vec4 uMotorD; // (e01, e02, e03, e0123)   parte que traslada

vec3 pgaApplyPoint(vec3 p) {
    return chs_applyPoint(uMotorR, uMotorD, p);
}

vec3 pgaApplyDirection(vec3 d) {
    return chs_applyDirection(uMotorR, d);
}
