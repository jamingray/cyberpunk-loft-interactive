# Neon Rain Loft — Interactive 3D Cyberpunk Experience

A photorealistic, interactive 3D cutaway of a cozy cyberpunk loft on a rainy night, built with **Blender 5.3** (Cycles 2K PBR + ORM texture atlases & Draco-compressed glTF) and **React Three Fiber** (`Three.js`, `@react-three/drei`, `@react-three/postprocessing`, `GSAP`, Tailwind CSS).

## Highlights

- **Blender → Three.js PBR Pipeline (`blender/`)**
  - Modular `bpy` build scripts (`m1_shell.py`, `m2_props.py`, `m3_bake_export.py`) with `0.004m` 3-segment bevels and weighted normals on all hard-edged geometry.
  - Procedural materials baked on Cycles GPU into 2048×2048 PBR + ORM (`AO / Roughness / Metallic`) atlases and exported as a 3.76 MB Draco-compressed `.glb` (`public/models/cyberpunk_loft.glb`) with local decoders (`public/draco/`).
- **Custom GLSL & Exterior Atmosphere (`src/scene/`, `src/components/`)**
  - Custom `RainWindowShader` on `GLASS_RainWindow` featuring dual-layer sliding raindrop trails, static condensation droplets, analytic refraction of city neon bokeh, and Fresnel glass sheen.
  - Instanced 3D falling rain, distant emissive skyscraper silhouettes, and additive volumetric light shafts.
- **Post-Processing & Interactive Controls**
  - `ACESFilmicToneMapping`, `<N8AO>` contact shadows, selective `<Bloom luminanceThreshold={1.1} />`, and `<Vignette>`.
  - Smooth GSAP camera transitions between **Isometric Overview**, **Hacker Desk**, **Cozy Mezzanine**, **Rainy Window**, and **CRT & Synth**.
  - Clickable 3D hotspots on the **CRT monitor** (Oscilloscope / Spectrum Analyzer / Cyber Radar), **desk lamp** (Cozy / Neon lighting modes), **neon kanji sign**, **terrarium**, and **ceiling fan**, plus a synthesized Web Audio API rain & lo-fi synth soundscape.

## Getting Started

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```
