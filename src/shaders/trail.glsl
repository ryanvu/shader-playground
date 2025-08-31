uniform sampler2D u_previousTexture;
uniform vec3 u_mouse; // x, y, velocity
uniform float u_decay;
uniform float u_time;
uniform float u_rAmp;
uniform float u_gAmp;
uniform float u_bAmp;
uniform vec3 u_trailColor;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;

  vec2 normalizedMouse =
      (u_mouse.xy + 1.0) * 0.5; // Use .xy since u_mouse is now vec3

  vec3 previousTrail = texture2D(u_previousTexture, uv).rgb * (u_decay);

  // Create velocity-based brush intensity
  float brushIntensity = clamp(u_mouse.z * 20.0, 0.0, 1.0);

  float mouseInfluence =
      1.0 - smoothstep(0.0, 0.05, distance(normalizedMouse, uv));

  vec3 newTrail = vec3(mouseInfluence) * u_trailColor;
  float centerDistance = distance(uv, normalizedMouse);
  float radialFade = 1.0 - smoothstep(0.4, .9, centerDistance);
  float edgeFade = smoothstep(0.1, 0.4, distance(uv, normalizedMouse));
  vec2 gridUV = fract(uv) * 20.0;
  float r =
      (sin((uv.x + (uv.y * .75) + radialFade) * 3.14159 * 3.0 + u_time * 0.5) +
       1.0) *
      0.5;
  float g =
      (sin((uv.x + (uv.x * .75) + radialFade) * 3.14159 * 1.0 + u_time * 0.5) +
       1.0) *
      0.5;

  vec3 bgColor = vec3(r * (1.0 - uv.y) * radialFade * u_rAmp,
                      g * edgeFade * u_gAmp, r * edgeFade * u_bAmp);
  // Apply brush intensity to new input (no u_decay on new trail)
  vec3 finalColor =
      bgColor + previousTrail + newTrail * mouseInfluence * brushIntensity;
  gl_FragColor = vec4(finalColor, 1.0);
}
