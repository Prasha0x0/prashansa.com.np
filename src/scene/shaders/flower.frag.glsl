// A small five-petal flower in one of three pastel colours, with a soft core.
// common.glsl comes first.

in vec2 vQuad;
in float vIndex;
in float vPhase;
in float vDist;
out vec4 outColor;

uniform float uTime;
uniform vec3 uFlowerA;
uniform vec3 uFlowerB;
uniform vec3 uFlowerC;
uniform vec3 uFlowerCore;
uniform vec3 uSkyLow;

void main() {
  float r = length(vQuad);
  float a = atan(vQuad.y, vQuad.x) + vPhase;
  float petal = 0.72 + 0.28 * cos(a * 5.0);
  if (r > petal) discard;
  vec3 col = vIndex < 0.5 ? uFlowerA : vIndex < 1.5 ? uFlowerB : uFlowerC;
  col = mix(uFlowerCore, col, smoothstep(0.18, 0.3, r));
  col = mix(col, uSkyLow, smoothstep(5.0, 22.0, vDist));
  outColor = vec4(dither(col, uTime), 1.0);
}
