// A firefly: a soft glow that pulses slowly. Added to the scene, at night only.
precision highp float;

in vec2 vQuad;
in float vIndex;
in float vPhase;
in float vDist;
out vec4 outColor;

uniform float uTime;
uniform vec3 uFirefly;
uniform float uNight;

void main() {
  float r = length(vQuad);
  float glow = exp(-r * r * 9.0) * (1.0 - smoothstep(0.7, 1.0, r));
  float pulse = 0.35 + 0.65 * smoothstep(0.2, 1.0, sin(uTime * (0.6 + 0.3 * vIndex) + vPhase));
  outColor = vec4(uFirefly * glow * pulse * uNight, 1.0);
}
