// ---------------------------------------------------------------------------
// Motor PGA único para todo el modelo (visualizador e historia).
// La CPU (ganja.js) calcula el motor M = T·R una vez por cambio y lo envía como uniforms.
// Requiere pgaMotorCore.glsl antes de este código.
// ---------------------------------------------------------------------------

uniform vec4 uMotorRotor; // (s, e12, e13, e23)       parte que rota
uniform vec4 uMotorIdeal; // (e01, e02, e03, e0123)   parte que traslada

vec3 pgaApplyPoint(vec3 p) {
    return pgaApplyPointM(uMotorRotor, uMotorIdeal, p);
}

vec3 pgaApplyDirection(vec3 d) {
    return pgaApplyDirectionM(uMotorRotor, d);
}
