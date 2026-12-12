precision highp float;
in vec4 vDetail;
out vec4 outColor;
uniform vec3 uGrassBase;
uniform vec3 uGrassTip;
uniform vec3 uGrassAlt;

void main() {
  float t = vDetail.x;
  vec3 tip = mix(uGrassTip, uGrassAlt, smoothstep(0.6, 1.0, vDetail.y));
  vec3 col = mix(uGrassBase, tip, t * (0.65 + 0.35 * vDetail.y) + vDetail.z * 0.15);
  outColor = vec4(col, smoothstep(0.0, 0.55, t) * 0.76);
}
