// Each lamp is pinned to its painted wick, in the artwork's source pixels.
float lamp(vec2 pixel, vec2 wick, float phase) {
  vec2 d = pixel - wick;
  float flicker = 0.73 + 0.17 * sin(uTime * 6.7 + phase) + 0.10 * sin(uTime * 10.1 + phase * 2.0);
  d.y *= 0.9 + 0.24 * flicker;
  return flicker * exp(-dot(d, d) / (uPortrait ? 91.0 : 223.0));
}

void main() {
  vec2 p = vUv;
  float x = p.x;
  float y = p.y + (uPortrait ? 0.095 : 0.0);
  float valley = smoothstep(0.16, 0.31, x) * (1.0 - smoothstep(0.56, 0.77, x));
  float haze = valley * (1.0 - smoothstep(0.04, 0.25, abs(y - 0.64)));
  vec2 drift = vec2(x * 5.0 - uTime * 0.11 + uWind, y * 10.0 + 0.05 * sin(uTime * 0.6));
  // Skip the noise field outside the valley and the lamp calculations off the terrace.
  float fog = 0.0;
  if (haze > 0.0) fog = haze * smoothstep(0.27, 0.77, fbm2(drift)) * 0.31;
  vec3 mist = mix(vec3(1.0, 0.88, 0.79), vec3(0.52, 0.6, 0.85), uNight);

  vec2 pixel = vec2(x, 1.0 - p.y * (uPortrait ? 0.28 : 0.44));
  pixel *= uPortrait ? vec2(840,1493) : vec2(1672,941);
  float light = 0.0;
  if (x > 0.67 && x < 0.86 && p.y > 0.16 && p.y < 0.61) {
    light = lamp(pixel, uPortrait ? vec2(621,1361) : vec2(1302,771), 1.2)
          + lamp(pixel, uPortrait ? vec2(627,1351) : vec2(1313,756), 3.4)
          + lamp(pixel, uPortrait ? vec2(641,1362) : vec2(1339,772), 5.6);
    light *= mix(0.26, 0.56, uNight);
  }
  outColor = vec4(mix(mist, vec3(1.0, 0.72, 0.24), smoothstep(0.01, 0.20, light)), fog + light);
}
