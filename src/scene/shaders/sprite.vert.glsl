// Camera-facing quads for the flowers and the fireflies, instanced.
precision highp float;

in vec3 position;     // quad corner, -0.5 to 0.5
in vec4 aPos;         // x, y, z, size
in vec4 aParams;      // colour index, phase, drift, unused

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uDrift; // 0 for flowers (sway only), 1 for fireflies (float about)

out vec2 vQuad;
out float vIndex;
out float vPhase;
out float vDist;

void main() {
  vec3 c = aPos.xyz;
  float ph = aParams.y;
  // Flowers sway a little; fireflies wander slowly.
  c.x += sin(uTime * 0.7 + ph) * mix(0.015, 0.35, uDrift);
  // The flowers nod with the same front as the surrounding grass.
  c.x += (1.0 - uDrift) * smoothstep(0.0, 2.0, uTime) * 0.035
    * sin(1.7 * aPos.x + 0.83 * aPos.z - 1.9 * uTime);
  c.y += sin(uTime * 0.5 + ph * 1.7) * mix(0.004, 0.12, uDrift);
  c.z += cos(uTime * 0.4 + ph * 0.6) * 0.3 * uDrift;
  vec4 mv = modelViewMatrix * vec4(c, 1.0);
  mv.xy += position.xy * aPos.w;
  vQuad = position.xy * 2.0;
  vIndex = aParams.x;
  vPhase = ph;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
