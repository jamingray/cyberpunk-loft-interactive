export type CameraPresetId = 'overview' | 'desk' | 'mezzanine' | 'window' | 'synth';
export type LightingMode = 'cozy' | 'neon';
export type CrtVisualMode = 0 | 1 | 2;

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Isometric Overview',
    position: [5.35, 4.15, 5.05],
    target: [-0.15, 1.55, -0.25],
  },
  {
    id: 'desk',
    label: 'Hacker Desk',
    position: [-0.25, 1.52, 1.32],
    target: [-1.78, 0.96, -0.78],
  },
  {
    id: 'mezzanine',
    label: 'Cozy Mezzanine',
    position: [-0.58, 3.28, 0.88],
    target: [1.38, 2.78, -1.55],
  },
  {
    id: 'window',
    label: 'Rainy Window',
    position: [0.55, 1.72, 0.35],
    target: [-2.75, 1.92, -0.15],
  },
  {
    id: 'synth',
    label: 'CRT & Synth',
    position: [0.35, 1.38, 0.92],
    target: [1.28, 0.98, -1.72],
  },
];

export const CRT_MODE_LABELS: Record<CrtVisualMode, string> = {
  0: 'Oscilloscope',
  1: 'Spectrum Analyzer',
  2: 'Cyber Radar',
};
