import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { LightingMode } from '../scene/presets';

interface ExteriorAtmosphereProps {
  lightingMode: LightingMode;
}

const RAIN_COUNT = 1200;

interface BuildingSpec {
  pos: [number, number, number];
  size: [number, number, number];
  accentColor: string;
  hasBillboard: boolean;
}

function createWindowFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#050814';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 8; y < 248; y += 10) {
    for (let x = 6; x < 122; x += 12) {
      const r = Math.random();
      if (r > 0.68) {
        ctx.fillStyle = r > 0.9 ? '#22d3ee' : r > 0.8 ? '#f43f5e' : '#fbbf24';
        ctx.fillRect(x, y, 7, 5);
      } else {
        ctx.fillStyle = '#0b1224';
        ctx.fillRect(x, y, 7, 5);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const shaftVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const shaftFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float fadeX = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.12, vUv.x);
    float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
    float alpha = fadeX * fadeY * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export function ExteriorAtmosphere({ lightingMode }: ExteriorAtmosphereProps) {
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const facadeTex = useMemo(() => createWindowFacadeTexture(), []);

  // Deterministic raindrop particles outside the window (X = -3.2 .. -12.5)
  const drops = useMemo(() => {
    const arr = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr.push({
        x: -3.2 - ((i * 73.1) % 9.5),
        y: -1.0 + ((i * 31.7) % 8.5),
        z: -5.5 + ((i * 19.3) % 11.0),
        speed: 7.5 + (i % 7) * 1.1,
        len: 0.26 + (i % 5) * 0.06,
      });
    }
    return arr;
  }, []);

  // Distant low-poly cyberpunk skyscraper silhouettes
  const buildings = useMemo<BuildingSpec[]>(() => {
    const list: BuildingSpec[] = [];
    const colors = ['#22d3ee', '#ff2a85', '#f59e0b', '#818cf8'];
    for (let i = 0; i < 24; i++) {
      const z = -15 + i * 1.35 + ((i % 3) - 1) * 0.4;
      const x = -15.5 - (i % 4) * 5.2 - (i % 2) * 2.5;
      const h = 10 + ((i * 5) % 16);
      const w = 1.8 + (i % 3) * 0.8;
      const d = 1.8 + ((i + 1) % 3) * 0.7;
      list.push({
        pos: [x, h * 0.5 - 4.0, z],
        size: [w, h, d],
        accentColor: colors[i % colors.length],
        hasBillboard: i % 3 === 0,
      });
    }
    return list;
  }, []);

  const cyanShaftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#22d3ee') },
          uOpacity: { value: 0.065 },
        },
        vertexShader: shaftVertexShader,
        fragmentShader: shaftFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const magentaShaftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#ff2a85') },
          uOpacity: { value: 0.05 },
        },
        vertexShader: shaftVertexShader,
        fragmentShader: shaftFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  useFrame((state, delta) => {
    if (rainMeshRef.current) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const d = drops[i];
        d.y -= d.speed * delta;
        d.z += 0.85 * delta; // slight wind slant
        if (d.y < -1.5) {
          d.y = 7.5;
          d.z = -5.5 + ((i * 19.3) % 11.0);
        }
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0.11, 0, 0);
        dummy.scale.set(1, d.len, 1);
        dummy.updateMatrix();
        rainMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    const pulse = 0.92 + Math.sin(state.clock.elapsedTime * 1.4) * 0.08;
    const modeBoost = lightingMode === 'neon' ? 1.45 : 1.0;
    cyanShaftMat.uniforms.uOpacity.value = 0.06 * pulse * modeBoost;
    magentaShaftMat.uniforms.uOpacity.value = 0.045 * pulse * modeBoost;
  });

  return (
    <group>
      {/* Instanced 3D Falling Rain outside the window */}
      <instancedMesh ref={rainMeshRef} args={[undefined, undefined, RAIN_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.004, 0.004, 1.0, 4]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>

      {/* Distant Cyberpunk Skyscraper Silhouettes */}
      <group>
        {buildings.map((b, idx) => (
          <group key={idx} position={b.pos}>
            <mesh>
              <boxGeometry args={b.size} />
              <meshStandardMaterial
                color="#040712"
                emissive="#ffffff"
                emissiveMap={facadeTex}
                emissiveIntensity={lightingMode === 'neon' ? 0.95 : 0.65}
                roughness={0.85}
              />
            </mesh>
            {b.hasBillboard && (
              <mesh position={[b.size[0] * 0.52, b.size[1] * 0.25, 0]}>
                <boxGeometry args={[0.08, 1.6, 0.9]} />
                <meshStandardMaterial
                  color="#000000"
                  emissive={b.accentColor}
                  emissiveIntensity={2.6}
                  toneMapped={false}
                />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Volumetric Light Shafts angling inward from window */}
      <mesh position={[-1.4, 1.85, 0.45]} rotation={[0, 0.18, -0.36]} material={cyanShaftMat}>
        <planeGeometry args={[3.4, 2.2]} />
      </mesh>
      <mesh position={[-1.5, 1.45, -0.85]} rotation={[0, -0.15, -0.32]} material={magentaShaftMat}>
        <planeGeometry args={[3.2, 2.0]} />
      </mesh>
    </group>
  );
}
