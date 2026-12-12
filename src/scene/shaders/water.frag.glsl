// A transparent specular pass. The masks protect the rowboat, ducks and shore.
uniform vec4 uTaps[8];
uniform int uCount;

void main() {
  vec2 p = vUv;
  float x = p.x;
  float y = p.y;
  float openWater = smoothstep(0.035, 0.15, x) * (1.0 - smoothstep(0.87, 0.97, x));
  openWater *= 1.0 - smoothstep(0.82, 0.97, y);
  openWater *= 1.0 - smoothstep(0.55, 0.60, x) * smoothstep(0.30, 0.42, y);
  openWater *= 1.0 - (1.0 - smoothstep(0.30, 0.34, x)) * (1.0 - smoothstep(0.03, 0.11, abs(y - 0.56)));
  openWater *= smoothstep(0.15, 0.36, x) + (1.0 - smoothstep(0.15, 0.36, x)) * smoothstep(0.18, 0.43, y);

  // Ripples move more slowly at the far shore. Crests break into glints.
  float t = uTime * 0.63;
  vec2 q = vec2(x * (uPortrait ? 12.0 : 26.0), y * (uPortrait ? 38.0 : 63.0));
  q.x += 0.65 * sin(q.y * 0.7 + t);
  float waves = noise2(q + vec2(t, -t)) * 0.58 + noise2(q * 1.68 - vec2(t, t)) * 0.42;
  float flash = smoothstep(0.72, 0.95, waves);
  float reflection = exp(-pow(abs(x - 0.39) * 8.0, 2.0));
  float glow = flash * (0.26 + 0.60 * reflection);
  // Short, broken reflections below the tip of the oar and the bow lantern.
  float oar = uPortrait ? 0.76 : 0.78;
  float streak = exp(-pow(abs(x - oar) * 31.0, 2.0));
  streak += uNight * exp(-pow(abs(x - 0.60) * 45.0, 2.0));
  glow += streak * smoothstep(0.51, 0.78, waves) * 0.33;

  for (int i = 0; i < uCount; i++) {
    vec4 tap = uTaps[i];
    vec2 d = (p - tap.xy) * vec2(uAspect, uPortrait ? 0.45 : 0.81);
    float r = length(d) - 0.10 * tap.z + (waves - 0.5) * 0.008;
    float ring = exp(-r * r * 850.0) * (0.5 + 0.5 * cos(r * 238.0));
    glow += ring * tap.w * tap.w * (0.20 + 0.43 * waves);
  }
  vec3 sun = mix(vec3(1.0, 0.98, 0.78), vec3(0.79, 0.92, 1.0), uNight);
  float trough = 0.15 * (1.0 - smoothstep(0.14, 0.41, waves));
  outColor = vec4(mix(vec3(0.06, 0.26, 0.36), sun, smoothstep(0.0, 0.09, glow)), openWater * (glow + trough));
}
