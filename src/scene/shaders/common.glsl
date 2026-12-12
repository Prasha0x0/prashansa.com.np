// Shared by the animated strips along the lower edge of the scene.
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform float uNight;
uniform bool uPortrait;
uniform float uAspect;
uniform float uWind;
uniform float uSeed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i + uSeed);
  float b = hash12(i + vec2(1.0, 0.0) + uSeed);
  float c = hash12(i + vec2(0.0, 1.0) + uSeed);
  float d = hash12(i + vec2(1.0, 1.0) + uSeed);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Low-octave fbm, range about 0 to 1.
float fbm2(vec2 p) {
  float n = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    n += a * noise2(p);
    p = p * 2.03 + vec2(17.1, 9.3);
    a *= 0.5;
  }
  return n / 0.875;
}
