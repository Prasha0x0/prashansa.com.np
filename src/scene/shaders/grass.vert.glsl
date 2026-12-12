precision highp float;
in vec3 position;
in vec4 aRoot;   // x, y, height, half-width
in vec4 aTraits; // lean, colour, phase, flower variety
uniform float uTime;
uniform float uAspect;
uniform vec3 uPush;
out vec4 vDetail;

void main() {
  #ifdef BLOSSOM
    float t = 1.0;
  #else
    float t = position.y;
  #endif
  // A broad travelling gust with a quicker flutter at each tip.
  float phase = aRoot.x * 17.0 - uTime * 1.35;
  float wind = 0.13 * sin(phase + 2.0 * aRoot.y) + 0.064 * sin(phase * 2.2 + aTraits.z * 0.35);
  float bend = aTraits.x + wind + 0.045 * sin(3.1 * uTime + aTraits.z);
  vec2 delta = (aRoot.xy - uPush.xy) * vec2(uAspect, 1.0);
  delta.y += aRoot.z * 0.6;
  bend += uPush.z * tanh(delta.x * 13.0) * (1.0 - smoothstep(0.0, 0.65, length(delta)));

  vec2 p = vec2(bend * t, 1.0 - 0.32 * bend * bend * t) * t * aRoot.z;
  #ifdef BLOSSOM
    vec2 q = position.xy * vec2(1.0, 0.62 + 0.24 * aTraits.y);
    float angle = aTraits.x * 0.6 - bend * 0.5;
    float c = cos(angle), s = sin(angle);
    p += mat2(c,s,-s,c) * q * (0.031 + 0.155 * aRoot.z);
    vDetail = vec4(position.xy * 2.0, aTraits.w, aTraits.z);
  #else
    p.x += position.x * aRoot.w * (1.0 - 0.92 * t);
    vDetail = vec4(t, aTraits.y, wind, aRoot.z);
  #endif
  p.x /= uAspect;
  gl_Position = vec4(2.0 * (aRoot.xy + p) - 1.0, 0.0, 1.0);
}
