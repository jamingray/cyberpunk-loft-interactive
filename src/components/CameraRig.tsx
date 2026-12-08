import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { CAMERA_PRESETS, CameraPresetId } from '../scene/presets';

interface CameraRigProps {
  activePreset: CameraPresetId;
}

export function CameraRig({ activePreset }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const isFirstMount = useRef(true);

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
    const controls = controlsRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isFirstMount.current || reducedMotion) {
      isFirstMount.current = false;
      camera.position.set(...preset.position);
      if (controls) {
        controls.target.set(...preset.target);
        controls.update();
      }
      return;
    }

    gsap.killTweensOf(camera.position);
    gsap.to(camera.position, {
      x: preset.position[0],
      y: preset.position[1],
      z: preset.position[2],
      duration: 1.3,
      ease: 'power3.inOut',
    });

    if (controls) {
      gsap.killTweensOf(controls.target);
      gsap.to(controls.target, {
        x: preset.target[0],
        y: preset.target[1],
        z: preset.target[2],
        duration: 1.3,
        ease: 'power3.inOut',
        onUpdate: () => controls.update(),
      });
    }
  }, [activePreset, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minDistance={1.0}
      maxDistance={12.0}
      maxPolarAngle={Math.PI * 0.49}
    />
  );
}
