uniform sampler2D u_trailTexture;
varying vec2 vUv;

void main() {

  vec2 uv = vUv;

  vec3 color = texture2D(u_trailTexture, uv).rgb;
  gl_FragColor = vec4(color, 1.0);
}
