// The mist sits behind the two overlooks. Small lights flicker in the valley below.
void main() {
  vec2 p = vUv;
  float x = p.x;
  float y = p.y + (uPortrait ? 0.095 : 0.0);
  float valley = smoothstep(0.16, 0.31, x) * (1.0 - smoothstep(0.56, 0.77, x));
  float haze = valley * (1.0 - smoothstep(0.04, 0.25, abs(y - 0.64)));
  vec2 drift = vec2(x * 5.0 - uTime * 0.11 + uWind, y * 10.0 + 0.05 * sin(uTime * 0.6));
  float fog = haze * smoothstep(0.27, 0.77, fbm2(drift)) * 0.42;
  vec3 mist = mix(vec3(1.0, 0.88, 0.79), vec3(0.52, 0.6, 0.85), uNight);

  vec2 grid = vec2(x, y) * vec2(uPortrait ? 27.0 : 57.0, 19.0);
  float seed = hash12(floor(grid));
  vec2 delta = fract(grid) - 0.5;
  float light = exp(-dot(delta, delta) * 82.0) * step(0.81, seed);
  light *= valley * smoothstep(0.12, 0.35, y) * (1.0 - smoothstep(0.46, 0.68, y));
  light *= 0.55 + 0.45 * sin(seed * 183.0 + uTime * (1.0 + seed));
  light *= mix(0.45, 1.0, uNight);

  // Two butter lamps on the terrace cast a warm, uneven glow.
  vec2 lamp = uPortrait ? vec2(0.75, 0.33) : vec2(0.79, 0.42);
  vec2 d = (p - lamp) * vec2(uAspect, uPortrait ? 0.28 : 0.44);
  float flicker = 0.76 + 0.14 * sin(uTime * 8.0) + 0.10 * sin(uTime * 13.0);
  light += 0.55 * flicker * exp(-dot(d, d) * (uPortrait ? 4300.0 : 860.0));
  outColor = vec4(mix(mist, vec3(1.0, 0.72, 0.24), smoothstep(0.01, 0.20, light)), fog + light);
}
