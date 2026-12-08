import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { CyberpunkLoftModel } from './components/CyberpunkLoftModel';
import { ExteriorAtmosphere } from './components/ExteriorAtmosphere';
import { SceneLighting } from './components/SceneLighting';
import { CameraRig } from './components/CameraRig';
import { PostProcessing } from './components/PostProcessing';
import { HudOverlay } from './components/HudOverlay';
import { ambientAudio } from './scene/audioEngine';
import {
  CameraPresetId,
  CRT_MODE_LABELS,
  CrtVisualMode,
  LightingMode,
} from './scene/presets';

function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#040711]/95 text-slate-100">
      <div className="w-64">
        <div className="mb-2 flex justify-between text-[13px] text-slate-300">
          <span>Loading cyberpunk loft</span>
          <span className="tabular-nums">{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-cyan-400 transition-[width] duration-200"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function App() {
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [lightingMode, setLightingMode] = useState<LightingMode>('cozy');
  const [crtMode, setCrtMode] = useState<CrtVisualMode>(0);
  const [neonOn, setNeonOn] = useState(true);
  const [fanSpeed, setFanSpeed] = useState(2.2);
  const [terrariumOn, setTerrariumOn] = useState(true);
  const [audioOn, setAudioOn] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const announce = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      ambientAudio.dispose();
    };
  }, []);

  const handleCycleCrt = useCallback(() => {
    setCrtMode((prev) => {
      const next = ((prev + 1) % 3) as CrtVisualMode;
      announce(`CRT monitor: ${CRT_MODE_LABELS[next]}`);
      return next;
    });
  }, [announce]);

  const handleToggleLighting = useCallback(() => {
    setLightingMode((prev) => {
      const next = prev === 'cozy' ? 'neon' : 'cozy';
      announce(`Lighting: ${next === 'cozy' ? 'Cozy tungsten' : 'Neon overdrive'}`);
      return next;
    });
  }, [announce]);

  const handleChangeLighting = useCallback(
    (mode: LightingMode) => {
      setLightingMode(mode);
      announce(`Lighting: ${mode === 'cozy' ? 'Cozy tungsten' : 'Neon overdrive'}`);
    },
    [announce]
  );

  const handleToggleNeon = useCallback(() => {
    setNeonOn((prev) => {
      const next = !prev;
      announce(`Neon kanji sign: ${next ? 'On' : 'Off'}`);
      return next;
    });
  }, [announce]);

  const handleCycleFan = useCallback(() => {
    setFanSpeed((prev) => {
      const next = prev === 0 ? 2.2 : prev < 4 ? 5.0 : 0;
      const label = next === 0 ? 'Off' : next < 4 ? 'Low' : 'High';
      announce(`Ceiling fan: ${label}`);
      return next;
    });
  }, [announce]);

  const handleToggleTerrarium = useCallback(() => {
    setTerrariumOn((prev) => {
      const next = !prev;
      announce(`Terrarium grow-light: ${next ? 'On' : 'Off'}`);
      return next;
    });
  }, [announce]);

  const handleToggleAudio = useCallback(() => {
    const playing = ambientAudio.toggle();
    setAudioOn(playing);
    announce(playing ? 'Ambient rain & lo-fi synth enabled' : 'Audio muted');
  }, [announce]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#040711]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.08, far: 90, position: [5.35, 4.15, 5.05] }}
        gl={{
          antialias: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          powerPreference: 'high-performance',
        }}
      >
        <color attach="background" args={['#040711']} />
        <fogExp2 attach="fog" args={['#060b1a', 0.028]} />

        <Suspense fallback={null}>
          <SceneLighting
            lightingMode={lightingMode}
            neonOn={neonOn}
            terrariumOn={terrariumOn}
          />
          <ExteriorAtmosphere lightingMode={lightingMode} />
          <CyberpunkLoftModel
            lightingMode={lightingMode}
            crtMode={crtMode}
            neonOn={neonOn}
            fanSpeed={fanSpeed}
            terrariumOn={terrariumOn}
            onCycleCrt={handleCycleCrt}
            onToggleLighting={handleToggleLighting}
            onToggleNeon={handleToggleNeon}
            onCycleFan={handleCycleFan}
            onToggleTerrarium={handleToggleTerrarium}
          />
          <PostProcessing />
        </Suspense>

        <CameraRig activePreset={activePreset} />
      </Canvas>

      <LoadingOverlay />
      <HudOverlay
        activePreset={activePreset}
        lightingMode={lightingMode}
        audioOn={audioOn}
        statusMessage={statusMessage}
        onSelectPreset={setActivePreset}
        onChangeLighting={handleChangeLighting}
        onToggleAudio={handleToggleAudio}
      />
    </main>
  );
}

export default App;
