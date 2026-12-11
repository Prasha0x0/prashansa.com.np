// Calm water: a low-angle lake below the text, small waves, the sky and far hills reflected,
// a sun (or moon) streak, and ripples from taps and clicks. common.glsl comes first.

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
uniform vec3 uHill;
uniform vec3 uWater;
uniform float uNight;

uniform float uHorizon;   // horizon height in uv (also computed in JS for the ripples)
uniform vec4 uTaps[8];    // x, z on the water plane, age in s, strength (0 = unused)

const float CAM_H = 0.06; // camera height: sets how fast the water recedes

float aspect;
vec2 sunPos;
float calm;

// Sky, sun and far hills at a point above the horizon.
vec3 sky(vec2 p) {
  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(uHorizon, 0.9, p.y));
  vec2 sd = (p - sunPos) * vec2(aspect, 1.0);
  float d = length(sd);
  float glow = exp(-d * mix(5.0, 6.5, uNight)) * mix(0.7, 0.55, uNight) + exp(-d * 28.0) * 0.3 * uNight;
  col = mix(col, uGlow, min(glow, 1.0) * (1.0 - calm * mix(0.6, 0.85, uNight)));
  float r = mix(mix(0.04, 0.026, uNight), mix(0.028, 0.02, uNight), uLayout);
  col = mix(col, uSun * (1.0 - uNight * 0.08 * smoothstep(r * 0.35, r, d)), smoothstep(r, r - 3.0 / uRes.y, d));
  // Far hills, low on the left, higher on the open side.
  float x = (p.x - 0.5) * aspect + uParallax.x * 0.3 * aspect;
  float rise = smoothstep(uCalm.x - 0.15, 1.05, p.x) * (1.0 - uLayout);
  float hill = (0.01 + 0.045 * rise + 0.012 * uLayout) * (0.35 + 0.45 * noise1(x * 3.5 + 5.0) + 0.25 * noise1(x * 11.0));
  float above = p.y - uHorizon;
  col = mix(col, uHill, 1.0 - smoothstep(hill - 1.5 / uRes.y, hill + 1.5 / uRes.y, above));
  return col;
}

void main() {
  vec2 uv = vUv;
  aspect = uRes.x / uRes.y;
  calm = calmMask(uv, uCalm, uLayout);
  // On portrait screens the sun sits on the horizon, below the text.
  sunPos = mix(vec2(0.8, 0.52), vec2(0.76, uHorizon + 0.005), uLayout) + uParallax * 0.1;

  vec3 col;
  if (uv.y >= uHorizon) {
    col = sky(uv);
    // Stars in dark mode, faint over the text.
    if (uNight > 0.01) {
      vec2 sp = vec2((uv.x - 0.5) * aspect, uv.y) * 70.0;
      vec2 cell = floor(sp);
      float h = hash12(cell + 7.0);
      if (h > 0.975) {
        vec2 jitter = vec2(hash12(cell + 1.3), hash12(cell + 2.9)) - 0.5;
        float sdist = length(fract(sp) - 0.5 - jitter * 0.6);
        float twinkle = 0.6 + 0.4 * sin(uTime * (0.4 + h * 1.2) + h * 50.0);
        float star = smoothstep(0.14, 0.0, sdist) * twinkle * smoothstep(uHorizon + 0.1, uHorizon + 0.4, uv.y);
        col += uSun * star * uNight * mix(0.5, 0.08, calm);
      }
    }
  } else {
    // Point on the water plane.
    float dy = max(uHorizon - uv.y, 1e-4);
    float z = CAM_H / dy;
    vec2 w = vec2((uv.x - 0.5) * aspect * z + uParallax.x * aspect * 0.5, z);

    // Small waves: the slope of a few drifting noise layers.
    float t = uTime;
    vec2 q = w * vec2(5.0, 9.0);
    float e = 0.04;
    float h0 = noise2(q + vec2(t * 0.25, t * 0.4)) + 0.5 * noise2(q * 2.3 - vec2(t * 0.35, t * 0.2));
    float hx = noise2(q + vec2(e, 0.0) + vec2(t * 0.25, t * 0.4)) + 0.5 * noise2((q + vec2(e, 0.0)) * 2.3 - vec2(t * 0.35, t * 0.2));
    float hz = noise2(q + vec2(0.0, e) + vec2(t * 0.25, t * 0.4)) + 0.5 * noise2((q + vec2(0.0, e)) * 2.3 - vec2(t * 0.35, t * 0.2));
    vec2 slope = vec2(hx - h0, hz - h0) / e * 0.012;

    // Ripples from taps: rings that spread and fade.
    for (int i = 0; i < 8; i++) {
      vec4 tap = uTaps[i];
      if (tap.w <= 0.0) continue;
      vec2 dv = w - tap.xy;
      float dist = length(dv * vec2(1.0, 0.6));
      float front = tap.z * 0.45;
      float x = dist - front;
      float ring = cos(x * 38.0) * exp(-x * x * 90.0) * exp(-tap.z * 0.7) * tap.w;
      slope += normalize(dv + 1e-5) * ring * 0.06;
    }

    // Reflection of the sky, mirrored at the horizon and bent by the waves.
    float near = smoothstep(0.0, 0.25, dy);
    vec2 r = vec2(uv.x + slope.x * 0.6, uHorizon + dy + slope.y * 0.5 * (0.3 + near));
    vec3 refl = sky(r);

    // A streak of light under the sun or moon, broken by the waves.
    float sx = (uv.x - sunPos.x + slope.x * 1.5) * aspect;
    float width = mix(0.012, 0.06, near);
    float streak = exp(-sx * sx / (width * width)) * (1.0 - near * 0.6);
    float glitter = smoothstep(0.55, 0.9, noise2(w * vec2(30.0, 60.0) + t * vec2(0.6, 1.1)));
    refl = mix(refl, uSun, streak * mix(0.35, 0.6, glitter) * mix(0.8, 1.0, uNight));

    // More reflection near the horizon, more water colour near the viewer.
    col = mix(refl, uWater, near * 0.72);
    // The waves catch the light: a little brighter where they face the sky.
    col += (slope.y - slope.x * 0.5) * mix(2.5, 1.2, uNight) * (0.4 + near);
    // A soft bright line at the far edge of the water.
    col = mix(col, uSkyLow, (1.0 - smoothstep(0.0, 2.5 / uRes.y, dy)) * 0.3);
  }

  outColor = vec4(dither(col, uTime), 1.0);
}
