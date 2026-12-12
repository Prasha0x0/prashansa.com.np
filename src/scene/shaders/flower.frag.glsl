precision highp float;
in vec4 vDetail;
out vec4 outColor;
uniform vec3 uFlowerA;
uniform vec3 uFlowerB;
uniform vec3 uFlowerC;
uniform vec3 uFlowerCore;

void main() {
  float r = length(vDetail.xy);
  float a = atan(vDetail.y, vDetail.x) + vDetail.w;
  float type = vDetail.z;
  float petal = 0.75 + 0.23 * cos(a * (type < 0.45 ? 10.0 : 5.0));
  vec3 col = type < 0.45 ? uFlowerA : type < 0.68 ? uFlowerB : uFlowerC;
  col = mix(uFlowerCore, col, smoothstep(0.19, 0.32, r));
  outColor = vec4(col, 0.94 * (1.0 - smoothstep(petal - 0.14, petal, r)));
}
