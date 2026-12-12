// Wisps rise between the ledges. A second layer crosses the distant ridges slowly.
void main() {
  float x = vUv.x;
  float y = vUv.y;
  float gap = smoothstep(0.22, 0.45, x) * (1.0 - smoothstep(0.56, 0.75, x));
  float bank = 1.0 - smoothstep(0.09, 0.37, abs(y - 0.49));
  float mask = gap * bank;
  vec2 drift = vec2(x * 6.0 + uWind, y * 4.0);
  float far = fbm2(drift * vec2(1.0, 1.6) + vec2(uTime * 0.042, 4.0));
  float near = fbm2(drift + vec2(-uTime * 0.08, -uTime * 0.048));
  float cover = smoothstep(0.32, 0.73, near + 0.18 * (far - 0.5));
  vec3 shadow = mix(vec3(0.62, 0.74, 0.96), vec3(0.10, 0.16, 0.42), uNight);
  vec3 rim = mix(vec3(1.0, 0.99, 0.90), vec3(0.65, 0.72, 0.98), uNight);
  vec3 color = mix(shadow, rim, smoothstep(0.2, 0.72, near));
  outColor = vec4(color, mask * (0.42 * cover + 0.17 * far));
}
