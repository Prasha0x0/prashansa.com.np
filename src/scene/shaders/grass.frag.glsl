// Grass colour: darker at the root, lighter at the tip, fading into the horizon haze.
// common.glsl comes first.

in float vT;
in float vDist;
in float vMix;
out vec4 outColor;

uniform float uTime;
uniform vec3 uGrassBase;
uniform vec3 uGrassTip;
uniform vec3 uGrassAlt;
uniform vec3 uSkyLow;

void main() {
  vec3 col = mix(uGrassBase, uGrassTip, smoothstep(0.0, 1.0, vT));
  col = mix(col, uGrassAlt, vMix * 0.6 * vT);
  // Far blades take on the horizon colour, so they do not shimmer.
  col = mix(col, uSkyLow, smoothstep(5.0, 26.0, vDist));
  outColor = vec4(dither(col, uTime), 1.0);
}
