precision highp float;
in vec3 position;
in vec4 aParticle;
uniform float uTime;
uniform float uAspect;
uniform float uNight;
out vec3 vGlow;

void main() {
  float phase = 6.28 * aParticle.z;
  float t = uTime * (0.5 + aParticle.w * 0.55) + phase;
  vec2 center = aParticle.xy * vec2(1.0, 0.78) + 0.09;
  vec2 drift = vec2(sin(t) + 0.6 * cos(phase + 0.7 * t), 0.65 * cos(t + phase)) * 0.1;
  vec2 p = drift + position.xy * mix(0.035, 0.1, uNight);
  p.x /= uAspect;
  gl_Position = vec4(2.0 * (center + p) - 1.0, 0.0, 1.0);
  vGlow = vec3(position.xy * 2.0, smoothstep(-0.65, 0.95, sin(2.1 * t)));
}
