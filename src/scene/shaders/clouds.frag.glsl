// Soft clouds: a sea of cloud banks in four depth layers below the text, a few loose clouds
// on the open side of the sky, a low sun (a moon, moonlit edges and stars in dark mode).
// Colours are sRGB from the palette. common.glsl comes first.

in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uParallax;
uniform float uLayout;
uniform vec2 uCalm;

uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform vec3 uLit;
uniform vec3 uShade;
uniform float uNight;

const int LAYERS = 4;

// Rounded, billowy tops: the upper half of overlapping bumps.
float billow(float x) {
  float n = 0.0;
  float a = 0.55;
  float f = 1.0;
  for (int i = 0; i < 3; i++) {
    float v = noise1(x * f);
    n += a * sqrt(max(v, 0.0));
    f *= 2.3;
    a *= 0.45;
  }
  return n;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float calm = calmMask(uv, uCalm, uLayout);
  float top = horizonY(uCalm, uLayout, 0.27);
  float rise = smoothstep(uCalm.x - 0.12, 1.05, uv.x) * (1.0 - uLayout);

  // Sky.
  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(0.1, 0.85, uv.y));

  // Sun or moon, low on the open side.
  // On portrait screens the sun sits low, half behind the cloud banks, below the text.
  vec2 sunPos = mix(vec2(0.8, 0.58), vec2(0.76, top - 0.01), uLayout) + uParallax * 0.1;
  vec2 sd = (uv - sunPos) * vec2(aspect, 1.0);
  float d = length(sd);
  float glow = exp(-d * mix(5.0, 6.5, uNight)) * mix(0.7, 0.55, uNight) + exp(-d * 28.0) * 0.3 * uNight;
  col = mix(col, uGlow, min(glow, 1.0) * (1.0 - calm * mix(0.6, 0.85, uNight)));
  float r = mix(mix(0.042, 0.028, uNight), mix(0.03, 0.02, uNight), uLayout);
  vec3 disc = uSun * (1.0 - uNight * 0.08 * smoothstep(r * 0.35, r, d));
  col = mix(col, disc, smoothstep(r, r - 3.0 / uRes.y, d));

  // Stars in dark mode: sparse, faint in the calm area.
  if (uNight > 0.01) {
    vec2 sp = vec2((uv.x - 0.5) * aspect, uv.y) * 70.0;
    vec2 cell = floor(sp);
    float h = hash12(cell + 7.0);
    if (h > 0.975) {
      vec2 jitter = vec2(hash12(cell + 1.3), hash12(cell + 2.9)) - 0.5;
      float sdist = length(fract(sp) - 0.5 - jitter * 0.6);
      float twinkle = 0.6 + 0.4 * sin(uTime * (0.4 + h * 1.2) + h * 50.0);
      float star = smoothstep(0.14, 0.0, sdist) * twinkle * smoothstep(top, top + 0.3, uv.y);
      col += uSun * star * uNight * mix(0.5, 0.08, calm);
    }
  }

  float drift = uTime * 0.006;

  // Loose clouds on the open side of the sky, never over the text.
  vec2 cp = vec2((uv.x - 0.5) * aspect * 1.6 + drift * 2.0 + uParallax.x * aspect * 0.4, uv.y * 4.5);
  float loose = fbm2(cp + vec2(0.0, 3.0));
  float band = smoothstep(top + 0.08, top + 0.2, uv.y) * (1.0 - smoothstep(0.78, 0.92, uv.y));
  float looseA = smoothstep(0.52, 0.68, loose) * band * (1.0 - calm) * mix(1.0, 0.0, uLayout);
  float looseLit = smoothstep(0.56, 0.85, fbm2(cp + vec2(0.0, 3.05)));
  vec3 looseCol = mix(uShade, uLit, mix(0.75, 0.35, uNight) + 0.25 * looseLit);
  col = mix(col, mix(looseCol, col, 0.2), looseA);

  // Cloud banks, far (0) to near (3). Far banks fade into the sky.
  float edge = 2.0 / uRes.y;
  for (int i = 0; i < LAYERS; i++) {
    float k = float(i) / float(LAYERS - 1);
    float depth = mix(0.25, 1.0, k);
    float x = (uv.x - 0.5) * aspect + uParallax.x * depth * aspect;
    float speed = mix(0.4, 1.2, k);
    float shape = billow(x * mix(1.8, 3.4, k) + drift * speed * 10.0 + float(i) * 23.7);
    float land = mix(0.17, 0.04, k) + rise * mix(0.14, 0.04, k) + shape * mix(0.09, 0.06, k);
    float port = top * mix(0.62, 0.3, k) + shape * top * mix(0.38, 0.22, k);
    float h = mix(land, port, uLayout) + uParallax.y * depth;
    float cover = 1.0 - smoothstep(h - edge - 0.004, h + edge, uv.y);
    if (cover > 0.0) {
      // Lit near the top of the bank, shaded below. At night only a thin moonlit rim.
      float t = smoothstep(h - mix(0.13, 0.09, uNight), h, uv.y);
      t = pow(t, mix(1.2, 1.7, uNight));
      vec3 bank = mix(uShade, uLit, t);
      // Soft inner texture.
      bank = mix(bank, uLit, 0.08 * (fbm2(vec2(x * 4.0 + drift * 6.0, uv.y * 14.0)) - 0.5) * (1.0 - uNight));
      // Atmospheric perspective: far banks take on the sky colour.
      vec3 skyAt = mix(uSkyLow, uSkyTop, smoothstep(0.1, 0.85, uv.y));
      bank = mix(bank, skyAt, (1.0 - k) * 0.3);
      col = mix(col, bank, cover);
    }
  }

  outColor = vec4(dither(col, uTime), 1.0);
}
