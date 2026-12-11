// Himalayan dawn: layered ridges with atmospheric perspective, valley mist, a low sun
// (a moon and faint stars in dark mode) and a few birds. Colours are sRGB from the palette.
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;       // drawing buffer size in px
uniform float uTime;     // seconds
uniform float uSeed;
uniform vec2 uParallax;  // pointer offset in uv at the nearest ridge
uniform float uLayout;   // 0 landscape, 1 portrait
uniform vec2 uCalm;      // x: right edge of the text (landscape), y: bottom of the hero text (portrait)

uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform vec3 uFar;
uniform vec3 uNear;
uniform vec3 uMist;
uniform vec3 uBird;
uniform float uNight;

uniform vec4 uBirds[5];      // xy position in uv, z size (fraction of height), w wing phase
uniform float uBirdAlpha[5];

const int LAYERS = 4;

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

// Ridge profile: soft fbm with a sharper ridged term for the far peaks. Range about 0 to 1.
float ridge(float x, float sharp) {
  float n = 0.0;
  float a = 0.5;
  float f = 1.0;
  for (int i = 0; i < 4; i++) {
    float v = noise1(x * f);
    v = mix(v, 1.0 - abs(v * 2.0 - 1.0), sharp);
    n += a * v;
    f *= 2.07;
    a *= 0.5;
  }
  return n / 0.9375;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;

  // Calm area for the text: no detail there.
  float calmLand = 1.0 - smoothstep(uCalm.x - 0.02, uCalm.x + 0.1, uv.x);
  float calmPort = smoothstep(uCalm.y - 0.06, uCalm.y, uv.y);
  float calm = mix(calmLand, calmPort, uLayout);

  // Ridge tops stay below the hero text on portrait screens.
  float portTop = clamp(uCalm.y - 0.03, 0.18, 0.32);
  // Rise toward the right on landscape screens, where there is no text.
  float rise = smoothstep(uCalm.x - 0.12, 1.05, uv.x);

  // Sky.
  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(0.08, 0.85, uv.y));

  // Sun (moon in dark mode), low in the sky, outside the calm area.
  // On portrait screens it sits low, partly behind the far ridge.
  vec2 sunPos = mix(vec2(0.82, 0.5), vec2(0.78, portTop * 0.82), uLayout) + uParallax * 0.1;
  vec2 sd = (uv - sunPos) * vec2(aspect, 1.0);
  float d = length(sd);
  float glow = exp(-d * mix(5.0, 6.5, uNight)) * mix(0.75, 0.6, uNight);
  // A tight halo around the moon at night.
  glow += exp(-d * 28.0) * 0.35 * uNight;
  col = mix(col, uGlow, min(glow, 1.0) * (1.0 - calm * 0.6));
  float r = mix(mix(0.045, 0.028, uNight), mix(0.03, 0.02, uNight), uLayout);
  // The moon gets a soft darker rim and faint patches, so it is not a flat disc.
  vec3 disc = uSun;
  float rim = smoothstep(r * 0.35, r, d);
  float patches = noise2(sd / r * 1.6 + 3.0) * smoothstep(r, r * 0.5, d);
  disc *= 1.0 - uNight * (0.1 * rim + 0.08 * patches);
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
      float star = smoothstep(0.14, 0.0, sdist) * twinkle * smoothstep(0.2, 0.6, uv.y);
      col += uSun * star * uNight * mix(0.5, 0.08, calm);
    }
  }

  // Ridge heights, far (0) to near (3).
  float heights[LAYERS];
  for (int i = 0; i < LAYERS; i++) {
    float k = float(i) / float(LAYERS - 1);
    float depth = mix(0.25, 1.0, k);
    float x = (uv.x - 0.5) * aspect + uParallax.x * depth * aspect;
    float freq = mix(1.6, 3.2, k);
    float shape = ridge(x * freq + float(i) * 17.3, mix(0.65, 0.1, k));
    // Landscape: low on the left, higher on the right.
    float land = mix(0.2, 0.05, k) + rise * mix(0.2, 0.05, k) + shape * mix(0.1, 0.05, k);
    // Portrait: a band at the bottom.
    float port = portTop * mix(0.52, 0.4, k) + shape * portTop * mix(0.48, 0.16, k);
    heights[i] = mix(land, port, uLayout) + uParallax.y * depth;
  }

  // Draw far to near, with mist rising from each nearer ridge.
  float drift = uTime * 0.012;
  float mistTex = 0.55 + 0.45 * noise2(vec2((uv.x - 0.5) * aspect * 2.2 + drift, uv.y * 7.0 - drift * 0.5));
  // Mist over the sky, just above the far range.
  col = mix(col, uMist, exp(-max(uv.y - heights[0], 0.0) * 14.0) * 0.45 * mistTex * (1.0 - calm * 0.7));
  // Soft ridge edge, about 1.5 px wide, so the low render scale shows no stair steps.
  float edge = 1.5 / uRes.y;
  for (int i = 0; i < LAYERS; i++) {
    float cover = 1.0 - smoothstep(heights[i] - edge, heights[i] + edge, uv.y);
    if (cover > 0.0) {
      float k = float(i) / float(LAYERS - 1);
      vec3 ridgeCol = mix(uFar, uNear, k);
      // Slightly lighter toward the ridge top.
      ridgeCol = mix(ridgeCol, uFar, clamp((uv.y - heights[i] + 0.08) * 2.0, 0.0, 0.18));
      float above = i < LAYERS - 1 ? max(uv.y - heights[i + 1], 0.0) : 1.0;
      float mist = exp(-above * 22.0) * 0.6 * mistTex;
      col = mix(col, mix(ridgeCol, uMist, mist), cover);
    }
  }

  // Birds: small V shapes, outside the calm area.
  for (int i = 0; i < 5; i++) {
    vec4 b = uBirds[i];
    if (uBirdAlpha[i] <= 0.0) continue;
    vec2 q = vec2((uv.x - b.x) * aspect, uv.y - b.y) / b.z;
    q.x = abs(q.x);
    // A gull shape: each wing rises to an elbow, then the tip flaps up and down.
    float s = sin(b.w);
    vec2 elbow = vec2(0.42, 0.26 + 0.12 * s);
    vec2 tip = vec2(1.0, 0.1 + 0.34 * s);
    float bd = min(sdSegment(q, vec2(0.0), elbow), sdSegment(q, elbow, tip));
    float px = 1.0 / (uRes.y * b.z);
    float w = px * 0.45;
    float a = (1.0 - smoothstep(w, w + px, bd)) * 0.85;
    // Birds fly at dawn only. At night they fade out.
    col = mix(col, uBird, a * uBirdAlpha[i] * (1.0 - calm) * (1.0 - uNight));
  }

  // Triangular dither against banding in the soft gradients.
  vec2 fc = gl_FragCoord.xy + fract(uTime) * 61.0;
  float dither = hash12(fc) + hash12(fc + 19.19) - 1.0;
  col += dither / 255.0;

  outColor = vec4(col, 1.0);
}
