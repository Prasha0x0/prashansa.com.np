// Meadow sky: a soft gradient to a hazy horizon, a low sun (a moon and stars in dark mode).
// common.glsl comes first. The grass is drawn over it.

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
uniform float uNight;
uniform float uHorizon;
uniform vec3 uGrassBase;
uniform vec3 uGrassTip;

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float calm = calmMask(uv, uCalm, uLayout);

  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(uHorizon, 0.9, uv.y));

  // On portrait screens the sun sits on the horizon, below the text.
  vec2 sunPos = mix(vec2(0.8, 0.5), vec2(0.78, uHorizon), uLayout) + uParallax * 0.1;
  vec2 sd = (uv - sunPos) * vec2(aspect, 1.0);
  float d = length(sd);
  float glow = exp(-d * mix(5.0, 6.5, uNight)) * mix(0.7, 0.55, uNight) + exp(-d * 28.0) * 0.3 * uNight;
  col = mix(col, uGlow, min(glow, 1.0) * (1.0 - calm * mix(0.6, 0.85, uNight)));
  float r = mix(mix(0.042, 0.027, uNight), mix(0.028, 0.02, uNight), uLayout);
  col = mix(col, uSun * (1.0 - uNight * 0.08 * smoothstep(r * 0.35, r, d)), smoothstep(r, r - 3.0 / uRes.y, d));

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

  // The ground under the blades: grass colour near the viewer, haze at the horizon.
  if (uv.y < uHorizon) {
    float g = smoothstep(0.0, uHorizon, uv.y);
    col = mix(mix(uGrassBase, uGrassTip, 0.35), uSkyLow, g * g);
  }

  outColor = vec4(dither(col, uTime), 1.0);
}
