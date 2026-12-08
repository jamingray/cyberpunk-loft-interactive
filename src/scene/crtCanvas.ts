import * as THREE from 'three';
import { CrtVisualMode } from './presets';

export interface CrtCanvasController {
  texture: THREE.CanvasTexture;
  update: (time: number, mode: CrtVisualMode) => void;
  dispose: () => void;
}

export function createCrtCanvasController(): CrtCanvasController {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const update = (time: number, mode: CrtVisualMode) => {
    const w = canvas.width;
    const h = canvas.height;

    // Background phosphor persistence
    ctx.fillStyle = mode === 0 ? '#031209' : mode === 1 ? '#031018' : '#120612';
    ctx.fillRect(0, 0, w, h);

    // Subtle CRT grid
    ctx.strokeStyle =
      mode === 0
        ? 'rgba(34, 255, 110, 0.14)'
        : mode === 1
          ? 'rgba(34, 211, 238, 0.14)'
          : 'rgba(244, 63, 94, 0.15)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (mode === 0) {
      // Mode 0: Phosphor Green Oscilloscope
      ctx.save();
      ctx.strokeStyle = '#34ff85';
      ctx.shadowColor = '#22ff77';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const nx = x / w;
        const y =
          h * 0.5 +
          Math.sin(nx * Math.PI * 6 + time * 4.5) * 95 +
          Math.sin(nx * Math.PI * 14 - time * 7.2) * 34;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    } else if (mode === 1) {
      // Mode 1: Cyan Audio Spectrum Analyzer
      const bars = 24;
      const bw = (w - 64) / bars;
      for (let i = 0; i < bars; i++) {
        const val =
          0.2 +
          0.68 *
            Math.abs(
              Math.sin(time * 3.8 + i * 0.45) * Math.cos(time * 1.9 - i * 0.22)
            );
        const bh = val * (h - 110);
        const bx = 32 + i * bw;
        const by = h - 48 - bh;
        ctx.fillStyle = i % 4 === 0 ? '#f43f5e' : '#22d3ee';
        ctx.fillRect(bx + 3, by, bw - 6, bh);
      }
    } else {
      // Mode 2: Amber/Magenta Cyber Radar Sweep
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 2;
      for (const r of [60, 120, 180]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const ang = time * 1.6;
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 190, cy + Math.sin(ang) * 190);
      ctx.stroke();

      // Radar blips
      for (let b = 0; b < 4; b++) {
        const ba = b * 1.55 + 0.4;
        const br = 55 + b * 34;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle horizontal scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }

    texture.needsUpdate = true;
  };

  update(0, 0);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}
