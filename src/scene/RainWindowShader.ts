import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uRainIntensity;
  uniform float uLightingMode;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  // Returns vec3(offsetX, offsetY, trailMask)
  vec3 rainLayer(vec2 uv, float t, float scale, float speed) {
    vec2 aspect = vec2(2.4, 1.0);
    vec2 st = uv * scale * aspect;
    st.y += t * speed;

    vec2 id = floor(st);
    vec2 gv = fract(st) - 0.5;

    float n = hash12(id);
    t += n * 6.2831;

    float w = uv.y * 10.0;
    float x = (n - 0.5) * 0.72;
    float sw = sin(w);
    float sw2 = sw * sw;
    x += (0.4 - abs(x)) * sin(3.0 * w) * (sw2 * sw2 * sw2) * 0.42;

    float y = -sin(t + sin(t + sin(t) * 0.5)) * 0.42;
    y -= (gv.x - x) * (gv.x - x);

    vec2 dropPos = (gv - vec2(x, y)) / aspect;
    float drop = smoothstep(0.055, 0.025, length(dropPos));

    vec2 trailPos = (gv - vec2(x, t * 0.25)) / aspect;
    trailPos.y = (fract(trailPos.y * 8.0) - 0.5) / 8.0;
    float trail = smoothstep(0.032, 0.012, length(trailPos));
    float fogTrail = smoothstep(-0.05, 0.05, dropPos.y);
    fogTrail *= smoothstep(0.5, y, gv.y);
    trail *= fogTrail;
    fogTrail *= smoothstep(0.055, 0.035, abs(dropPos.x));

    vec2 offs = drop * dropPos + trail * trailPos * 0.65;
    return vec3(offs, max(drop, fogTrail * 0.85));
  }

  float staticDrops(vec2 uv, float t) {
    vec2 st = uv * 38.0;
    vec2 id = floor(st);
    vec2 gv = fract(st) - 0.5;
    vec2 n = hash22(id);
    float fade = fract(t * 0.12 + n.x);
    float life = smoothstep(0.0, 0.2, fade) * smoothstep(1.0, 0.5, fade);
    float d = length(gv - (n - 0.5) * 0.55);
    return smoothstep(0.24, 0.06, d) * life * step(0.45, n.y);
  }

  vec3 cityBokeh(vec2 uv, float time) {
    vec3 col = vec3(0.02, 0.04, 0.09);

    // Horizon night glow
    float horizon = smoothstep(0.0, 0.55, uv.y) * smoothstep(1.0, 0.25, uv.y);
    col += mix(vec3(0.02, 0.08, 0.16), vec3(0.14, 0.03, 0.18), uLightingMode * 0.65) * horizon;

    // Procedural neon bokeh orbs behind glass
    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      vec2 rnd = hash22(vec2(fi * 1.7, fi * 3.1));
      vec2 pos = vec2(
        0.08 + rnd.x * 0.84,
        0.12 + rnd.y * 0.78 + sin(time * 0.35 + fi) * 0.012
      );
      float rad = mix(0.035, 0.105, hash12(vec2(fi, 9.2)));
      float d = length((uv - pos) * vec2(1.12, 1.0));
      float orb = smoothstep(rad, rad * 0.28, d);
      float ring = smoothstep(rad, rad * 0.7, d) * 0.35;

      vec3 bCol = (mod(fi, 3.0) < 1.0)
        ? vec3(0.05, 0.85, 1.0)
        : (mod(fi, 3.0) < 2.0)
          ? vec3(1.0, 0.14, 0.56)
          : vec3(1.0, 0.62, 0.16);

      col += bCol * (orb * 0.55 + ring) * mix(0.75, 1.25, uLightingMode);
    }
    return col;
  }

  void main() {
    float t = uTime * 0.85;

    // 2 layers of sliding rain streaks + static micro droplets
    vec3 l1 = rainLayer(vUv, t, 8.5, 0.28);
    vec3 l2 = rainLayer(vUv + vec2(0.37, 0.19), t * 1.25, 15.0, 0.42);
    float sd = staticDrops(vUv, uTime);

    vec2 refractOffset = (l1.xy * 1.55 + l2.xy * 0.95) * uRainIntensity;
    float trailClear = clamp(max(l1.z, l2.z * 0.8) + sd * 0.4, 0.0, 1.0);

    // Refracted city neon bokeh
    vec3 bokeh = cityBokeh(vUv + refractOffset * 2.2, uTime);

    // Subtle edge & bottom-sill condensation fog, wiped clear by falling drops
    float edgeFog = smoothstep(0.45, 0.0, vUv.y) * 0.32 + 0.14;
    float fog = clamp(edgeFog * (1.0 - trailClear * 0.88), 0.03, 0.46);
    vec3 fogColor = mix(vec3(0.14, 0.26, 0.36), vec3(0.24, 0.18, 0.34), uLightingMode * 0.5);

    // Crisp specular highlight on raindrop edges
    float dropSpec = pow(clamp(length(refractOffset) * 14.0, 0.0, 1.0), 1.6);

    // Fresnel glass sheen
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - abs(dot(viewDir, normalize(vNormalWorld))), 3.0);

    vec3 finalColor = mix(bokeh, fogColor, fog);
    finalColor += vec3(0.55, 0.92, 1.0) * dropSpec * 0.65;
    finalColor += vec3(0.22, 0.68, 0.95) * fresnel * 0.38;

    // Alpha: clear enough to see exterior 3D rain & skyscrapers, denser on fog/drops
    float alpha = clamp(0.24 + fog * 0.55 + trailClear * 0.22 + fresnel * 0.25, 0.22, 0.78);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export function createRainWindowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRainIntensity: { value: 1.0 },
      uLightingMode: { value: 0.0 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
