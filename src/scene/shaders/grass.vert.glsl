// Grass blades, instanced. Each blade sways in a wind noise field and bends away from the pointer.
precision highp float;

in vec3 position;     // x: -1 to 1 across the blade, y: 0 at the root to 1 at the tip
in vec4 aBase;        // root x, root z, height, width
in vec4 aParams;      // facing angle, lean, colour mix, phase

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform vec3 uPush;   // pointer on the ground: x, z, strength

uniform vec3 uRipple; // ground x, z and age in seconds
out float vT;
out float vDist;
out float vMix;

float vhash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(vhash(i), vhash(i + vec2(1.0, 0.0)), u.x), mix(vhash(i + vec2(0.0, 1.0)), vhash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  float t = position.y;
  float h = aBase.z;
  vec3 side = vec3(cos(aParams.x), 0.0, sin(aParams.x));
  vec3 p = vec3(aBase.x, 0.0, aBase.y) + side * position.x * aBase.w * (1.0 - t * 0.85) + vec3(0.0, t * h, 0.0);

  // Wind: slow noise plus a gentle gust that travels across the field.
  float wind = vnoise(aBase.xy * 0.35 + vec2(uTime * 0.35, uTime * 0.12)) - 0.5;
  float gust = sin(uTime * 0.7 + aBase.x * 0.4 + aBase.y * 0.25 + aParams.w) * 0.5;
  // Neighbouring tips catch the same front. Ease in from the exact poster pose.
  float front = sin(1.7 * aBase.x + 0.83 * aBase.y - 1.9 * uTime + wind * 2.0);
  float breeze = smoothstep(0.0, 2.0, uTime) * front;
  float bend = aParams.y + wind * 1.2 + gust * 0.35 + breeze * 0.44;
  vec2 off = normalize(vec2(1.0, 0.35)) * bend * 0.35;

  // Bend away from the pointer.
  vec2 away = aBase.xy - uPush.xy;
  float pd = length(away);
  off += pd < 0.8 ? away / max(pd, 1e-3) * (1.0 - pd / 0.8) * uPush.z * 0.6 : vec2(0.0);

  if (uRipple.z > 0.0) {
    vec2 delta = aBase.xy - uRipple.xy;
    float radius = length(delta);
    float wave = 1.0 - smoothstep(0.0, 0.42, abs(radius - uRipple.z * 1.6));
    float strength = smoothstep(0.0, 0.11, uRipple.z) * (1.0 - smoothstep(0.15, 1.25, uRipple.z));
    off += delta / max(radius, 0.001) * wave * strength * 0.52;
  }

  vec2 o = off * t * t * h;
  p.xz += o;
  p.y -= dot(o, o) * 0.6;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vT = t;
  vDist = -mv.z;
  vMix = clamp(aParams.z + 0.32 * breeze, 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}
