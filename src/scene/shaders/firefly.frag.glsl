precision highp float;
in vec3 vGlow;
uniform float uNight;
out vec4 outColor;

void main() {
  float d = dot(vGlow.xy, vGlow.xy);
  float light = exp(-d * mix(8.0, 58.0, uNight)) + 0.38 * uNight * exp(-d * 4.0);
  outColor = vec4(1.0, 0.95, 0.63, min(1.0, light * vGlow.z));
}
