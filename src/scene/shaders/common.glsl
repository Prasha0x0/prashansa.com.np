// Shared helpers for the full-screen motifs. Prepended to each fragment shader.
uniform float uSeed;

float hash11(float p) {
  p = fract(p * 0.1031 + uSeed * 0.013);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise1(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), u);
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
  for (int i = 0; i < 4; i++) {
    n += a * noise2(p);
    p = p * 2.03 + vec2(17.1, 9.3);
    a *= 0.5;
  }
  return n / 0.9375;
}

// Triangular dither against banding in soft gradients.
vec3 dither(vec3 col, float time) {
  vec2 fc = gl_FragCoord.xy + fract(time) * 61.0;
  return col + (hash12(fc) + hash12(fc + 19.19) - 1.0) / 255.0;
}

// The calm area for text: 1 where the text sits, 0 elsewhere.
// calm.x: right edge of the text column (landscape). calm.y: bottom of the hero text (portrait).
float calmMask(vec2 uv, vec2 calm, float lay) {
  float land = 1.0 - smoothstep(calm.x - 0.02, calm.x + 0.1, uv.x);
  float port = smoothstep(calm.y - 0.06, calm.y, uv.y);
  return mix(land, port, lay);
}

// Height of the horizon or the top of the land, in uv.
float horizonY(vec2 calm, float lay, float landscapeY) {
  return mix(landscapeY, clamp(calm.y - 0.03, 0.18, 0.32), lay);
}
