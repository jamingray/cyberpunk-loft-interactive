import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { createRainWindowMaterial } from '../scene/RainWindowShader';
import { createCrtCanvasController } from '../scene/crtCanvas';
import { CrtVisualMode, LightingMode } from '../scene/presets';

interface CyberpunkLoftModelProps {
  lightingMode: LightingMode;
  crtMode: CrtVisualMode;
  neonOn: boolean;
  fanSpeed: number;
  terrariumOn: boolean;
  onCycleCrt: () => void;
  onToggleLighting: () => void;
  onToggleNeon: () => void;
  onCycleFan: () => void;
  onToggleTerrarium: () => void;
}

export function CyberpunkLoftModel({
  lightingMode,
  crtMode,
  neonOn,
  fanSpeed,
  terrariumOn,
  onCycleCrt,
  onToggleLighting,
  onToggleNeon,
  onCycleFan,
  onToggleTerrarium,
}: CyberpunkLoftModelProps) {
  const gltf = useGLTF('/models/cyberpunk_loft.glb', '/draco/');
  const rainMat = useMemo(() => createRainWindowMaterial(), []);
  const crtController = useMemo(() => createCrtCanvasController(), []);

  const fanRef = useRef<THREE.Object3D | null>(null);
  const holoRef = useRef<THREE.Object3D | null>(null);
  const neonSignMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const terrariumMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const deskBulbMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const lastCrtUpdateRef = useRef(0);

  useEffect(() => {
    const neonMats: THREE.MeshStandardMaterial[] = [];

    gltf.scene.traverse((child) => {
      // Mute Blender's exported KHR_lights_punctual (Watts -> candela is ~100x too bright in Three.js)
      if (child instanceof THREE.Light) {
        child.intensity = 0;
        child.visible = false;
        return;
      }

      if (!(child instanceof THREE.Mesh)) return;
      const name = child.name;

      // Override GLASS_RainWindow with custom GLSL Rain-on-Glass shader
      if (name === 'GLASS_RainWindow') {
        child.material = rainMat;
        child.castShadow = false;
        child.receiveShadow = false;
        return;
      }

      // Crisp architectural glass for terrarium & cyberdeck side panel
      if (name.startsWith('GLASS_')) {
        child.material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#ccecff'),
          transparent: true,
          opacity: 0.2,
          roughness: 0.05,
          metalness: 0.05,
          ior: 1.05,
          depthWrite: false,
        });
        child.castShadow = false;
        child.receiveShadow = false;
        return;
      }

      // Emissives: disable toneMapping & boost emissiveIntensity > 1.5 for selective Bloom
      if (name.startsWith('GLOW_') || name === 'ANIM_HologramRing') {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.toneMapped = false;
            m.emissiveIntensity = Math.max(m.emissiveIntensity || 1.0, 2.4);
            if (name === 'GLOW_NeonSign' || name === 'GLOW_NeonAccent') {
              m.emissiveIntensity = 4.2;
              neonMats.push(m);
            } else if (name === 'GLOW_TerrariumCore') {
              m.emissiveIntensity = 3.2;
              terrariumMatRef.current = m;
            } else if (name === 'GLOW_DeskLampBulb') {
              m.emissiveIntensity = 3.5;
              deskBulbMatRef.current = m;
            } else if (name === 'GLOW_CRTScreen') {
              m.map = crtController.texture;
              m.emissiveMap = crtController.texture;
              m.emissive = new THREE.Color('#ffffff');
              m.emissiveIntensity = 2.6;
              m.needsUpdate = true;
            }
          }
        });
        child.castShadow = false;
        child.receiveShadow = false;
      } else {
        // Baked PBR architecture & props
        child.castShadow = true;
        child.receiveShadow = true;
      }

      if (name === 'ANIM_CeilingFan') fanRef.current = child;
      if (name === 'ANIM_HologramRing') holoRef.current = child;
    });

    neonSignMatsRef.current = neonMats;

    return () => {
      rainMat.dispose();
      crtController.dispose();
    };
  }, [gltf.scene, rainMat, crtController]);

  // Sync interactive toggle states to materials
  useEffect(() => {
    rainMat.uniforms.uLightingMode.value = lightingMode === 'neon' ? 1.0 : 0.0;
    if (deskBulbMatRef.current) {
      deskBulbMatRef.current.emissiveIntensity = lightingMode === 'cozy' ? 3.8 : 0.6;
    }
  }, [lightingMode, rainMat]);

  useEffect(() => {
    neonSignMatsRef.current.forEach((m) => {
      m.emissiveIntensity = neonOn ? 4.2 : 0.08;
    });
  }, [neonOn]);

  useEffect(() => {
    if (terrariumMatRef.current) {
      terrariumMatRef.current.emissiveIntensity = terrariumOn ? 3.2 : 0.05;
    }
  }, [terrariumOn]);

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    rainMat.uniforms.uTime.value = elapsed;

    if (fanRef.current && fanSpeed > 0) {
      fanRef.current.rotation.y += delta * fanSpeed;
    }

    if (holoRef.current) {
      holoRef.current.rotation.y += delta * 0.9;
      holoRef.current.rotation.x = Math.sin(elapsed * 1.1) * 0.16;
      holoRef.current.position.y = 0.94 + Math.sin(elapsed * 2.2) * 0.015;
    }

    // Update CRT live CanvasTexture at ~30fps
    if (elapsed - lastCrtUpdateRef.current > 0.033) {
      lastCrtUpdateRef.current = elapsed;
      crtController.update(elapsed, crtMode);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    const name = e.object.name;
    if (name === 'PROP_CRTMonitor' || name === 'GLOW_CRTScreen') {
      e.stopPropagation();
      onCycleCrt();
    } else if (name === 'PROP_DeskLamp' || name === 'GLOW_DeskLampBulb') {
      e.stopPropagation();
      onToggleLighting();
    } else if (name === 'GLOW_NeonSign' || name === 'GLOW_NeonAccent' || name === 'PROP_NeonFrame') {
      e.stopPropagation();
      onToggleNeon();
    } else if (name === 'ANIM_CeilingFan') {
      e.stopPropagation();
      onCycleFan();
    } else if (name === 'PROP_TerrariumStand' || name === 'GLOW_TerrariumCore' || name === 'GLASS_Terrarium') {
      e.stopPropagation();
      onToggleTerrarium();
    }
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    const n = e.object.name;
    if (
      n === 'PROP_CRTMonitor' ||
      n === 'GLOW_CRTScreen' ||
      n === 'PROP_DeskLamp' ||
      n === 'GLOW_DeskLampBulb' ||
      n === 'GLOW_NeonSign' ||
      n === 'GLOW_NeonAccent' ||
      n === 'PROP_NeonFrame' ||
      n === 'ANIM_CeilingFan' ||
      n === 'PROP_TerrariumStand' ||
      n === 'GLOW_TerrariumCore' ||
      n === 'GLASS_Terrarium'
    ) {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  return (
    <primitive
      object={gltf.scene}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    />
  );
}

useGLTF.preload('/models/cyberpunk_loft.glb', '/draco/');
