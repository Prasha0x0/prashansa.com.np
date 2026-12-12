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
  // Slightly uneven lengths, open at different angles to the sun.
  float petals = type < 0.45 ? 9.0 : 5.0;
  float edge = cos(petals * a + 0.4 * sin(3.0 * a));
  float petal = 0.74 + 0.16 * edge + 0.07 * sin(3.0 * a + vDetail.w);
  vec3 col = type < 0.45 ? uFlowerA : type < 0.68 ? uFlowerB : uFlowerC;
  col = mix(uFlowerCore, col, smoothstep(0.19, 0.32, r));
  col *= 0.93 + 0.065 * vDetail.y + 0.05 * edge * r;
  float feather = max(0.09, fwidth(r));
  outColor = vec4(col, 0.83 * (1.0 - smoothstep(petal - feather, petal + feather, r)));
}
