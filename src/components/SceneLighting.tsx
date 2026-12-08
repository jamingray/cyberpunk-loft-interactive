import { Environment, Lightformer } from '@react-three/drei';
import { LightingMode } from '../scene/presets';

interface SceneLightingProps {
  lightingMode: LightingMode;
  neonOn: boolean;
  terrariumOn: boolean;
}

export function SceneLighting({ lightingMode, neonOn, terrariumOn }: SceneLightingProps) {
  const isCozy = lightingMode === 'cozy';

  return (
    <>
      <ambientLight intensity={isCozy ? 0.22 : 0.16} color="#1e293b" />

      {/* Cold cyan/magenta cyberpunk neon spill from outside the rain window */}
      <directionalLight
        position={[-5.5, 4.2, 1.5]}
        intensity={isCozy ? 1.8 : 2.9}
        color="#38bdf8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
      />

      <pointLight
        position={[-3.4, 2.1, -1.2]}
        intensity={isCozy ? 6.5 : 13.0}
        distance={10}
        decay={2}
        color="#ff2a85"
      />

      {/* Warm tungsten interior practical lights */}
      <pointLight
        position={[-1.91, 1.05, -1.65]}
        intensity={isCozy ? 4.8 : 1.0}
        distance={5.5}
        decay={2}
        color="#ff9e44"
      />

      <pointLight
        position={[1.38, 1.92, -1.55]}
        intensity={isCozy ? 4.2 : 1.6}
        distance={5.5}
        decay={2}
        color="#ff9b42"
      />

      <pointLight
        position={[0.82, 2.85, -0.72]}
        intensity={isCozy ? 3.5 : 1.2}
        distance={5.0}
        decay={2}
        color="#ffab5e"
      />

      {/* Neon Kanji Sign practical bounce */}
      <pointLight
        position={[1.45, 3.22, -2.02]}
        intensity={neonOn ? (isCozy ? 3.2 : 5.6) : 0}
        distance={4.8}
        decay={2}
        color="#ff2a85"
      />

      {/* Terrarium Purple Grow-Light */}
      <pointLight
        position={[1.72, 1.18, 0.92]}
        intensity={terrariumOn ? 3.8 : 0}
        distance={3.6}
        decay={2}
        color="#a855f7"
      />

      {/* Procedural IBL environment (no external HDRI network dependency) */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer
            form="rect"
            intensity={isCozy ? 1.8 : 3.0}
            color="#38bdf8"
            scale={[6, 4, 1]}
            position={[-5, 2, 0]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="rect"
            intensity={isCozy ? 1.4 : 2.6}
            color="#ff2a85"
            scale={[4, 3, 1]}
            position={[-4, 1, -3]}
            target={[0, 1, 0]}
          />
          <Lightformer
            form="circle"
            intensity={isCozy ? 1.6 : 0.6}
            color="#fb923c"
            scale={3}
            position={[2, 4, 2]}
            target={[0, 0, 0]}
          />
        </group>
      </Environment>
    </>
  );
}
