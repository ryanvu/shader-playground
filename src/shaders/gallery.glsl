uniform sampler2D u_texture;
uniform sampler2D u_next_texture;
uniform float u_progress;
uniform vec2 u_resolution;
uniform float u_gridSize;
uniform sampler2D u_transition_mask;

varying vec2 vUv;

void main() {
  // Phase 2: Grid split (0.0 -> 0.66) 
  float gridPhase = smoothstep(0.0, 1.0, u_progress);
  
  // Phase 3: Collapse (0.66 -> 1.0)
  float collapsePhase = smoothstep(0.66, 1.0, u_progress);
  
  vec2 uv = vUv;
  vec2 gridUV = uv;
  float insideMask = 1.0; // Default to showing texture
  
  // Grid effect during phase 2
  if (gridPhase > 0.0) {
    // Get local coordinates within each grid cell (0 to 1)
    vec2 localUV = fract(uv * u_gridSize);
    vec2 gridCell = floor(uv * u_gridSize);
    
    // Calculate shrinking factor: 1.0 -> 0.5 -> 1.0
   float delay = (gridCell.x + gridCell.y) / 28.0;
float localGridPhase = max((gridPhase * 2.0) - delay, 0.0);
float shrinkFactor = 1. + 0.5 * sin(localGridPhase * 3.14159) * .90; 
    // float shrinkFactor = 1.0 + 0.5 * sin(gridPhase * 3.14159);
    // Calculate vector from center to current position
    vec2 centerOffset = localUV - 0.5;
    
    // Shrink the offset
    vec2 shrunkOffset = centerOffset * shrinkFactor;
    
    // Calculate final local position
    vec2 shrunkLocalUV = 0.5 + shrunkOffset;
    
    // Add border spacing by scaling down further
    shrunkLocalUV = shrunkLocalUV * 0.95 + 0.05; // 90% size with 5% border
    
    // Calculate border mask
    float insideX = step(0.0, shrunkLocalUV.x) * step(shrunkLocalUV.x, 1.0);
    float insideY = step(0.0, shrunkLocalUV.y) * step(shrunkLocalUV.y, 1.0);
    insideMask = insideX * insideY;
    
    // Convert back to global UV coordinates
    gridUV = (gridCell + shrunkLocalUV) / u_gridSize;
  }
  
  // Collapse back during phase 3
  // vec2 finalUV = mix(gridUV, uv, collapsePhase);
  
  vec2 finalUV = gridUV;
  // Sample both textures
  vec4 currentTexture = texture2D(u_texture, finalUV);
  vec4 nextTexture = texture2D(u_next_texture, finalUV);
  
  // Apply white borders to each texture individually
  vec4 whiteColor = vec4(1.0, 1.0, 1.0, 1.0);
  vec4 currentColor = mix(whiteColor, currentTexture, insideMask);
  vec4 nextColor = mix(whiteColor, nextTexture, insideMask);
  
  // Blend between textures starting at 50% progress
  float blendFactor = smoothstep(0.8, 1.0, u_progress);
  vec4 finalTexture = mix(currentColor, nextColor, blendFactor);
  
  gl_FragColor = finalTexture;
}
