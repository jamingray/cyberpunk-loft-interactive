import { Volume2, VolumeX, Sun, Sparkles, Camera } from 'lucide-react';
import { CAMERA_PRESETS, CameraPresetId, LightingMode } from '../scene/presets';

interface HudOverlayProps {
  activePreset: CameraPresetId;
  lightingMode: LightingMode;
  audioOn: boolean;
  statusMessage: string | null;
  onSelectPreset: (id: CameraPresetId) => void;
  onChangeLighting: (mode: LightingMode) => void;
  onToggleAudio: () => void;
}

export function HudOverlay({
  activePreset,
  lightingMode,
  audioOn,
  statusMessage,
  onSelectPreset,
  onChangeLighting,
  onToggleAudio,
}: HudOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 backdrop-blur-md">
          <h1 className="text-lg font-semibold tracking-tight text-slate-100 sm:text-xl">
            Neon Rain Loft
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-300/90">
            Click the CRT monitor, desk lamp, neon sign, terrarium, or ceiling fan to interact.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Connected Segmented Lighting Toggle */}
          <div
            role="group"
            aria-label="Lighting mode"
            className="flex items-center rounded-xl border border-white/10 bg-slate-950/60 p-1 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => onChangeLighting('cozy')}
              aria-pressed={lightingMode === 'cozy'}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                lightingMode === 'cozy'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              Cozy
            </button>
            <button
              type="button"
              onClick={() => onChangeLighting('neon')}
              aria-pressed={lightingMode === 'neon'}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                lightingMode === 'neon'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-300 hover:text-white border border-transparent'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Neon
            </button>
          </div>

          {/* Ambient Rain + Lo-Fi Synth Audio Toggle */}
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioOn}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-medium backdrop-blur-md transition-colors duration-200 ${
              audioOn
                ? 'border-cyan-400/40 bg-cyan-950/70 text-cyan-100'
                : 'border-white/10 bg-slate-950/60 text-slate-200 hover:bg-slate-900/75'
            }`}
          >
            {audioOn ? (
              <Volume2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
            )}
            <span>{audioOn ? 'Audio on' : 'Rain & synth'}</span>
          </button>
        </div>
      </header>

      {/* Bottom Camera Navigation & Live Status Toast */}
      <div className="flex flex-col items-center gap-3">
        <div aria-live="polite" className="min-h-[28px]">
          {statusMessage && (
            <div className="rounded-full border border-white/10 bg-slate-950/75 px-3.5 py-1 text-[13px] text-cyan-200 backdrop-blur-md">
              {statusMessage}
            </div>
          )}
        </div>

        <nav
          aria-label="Camera views"
          className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/65 p-1.5 backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <span className="hidden items-center pl-2.5 pr-1 text-slate-400 sm:flex" aria-hidden="true">
            <Camera className="h-4 w-4" />
          </span>
          {CAMERA_PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                aria-pressed={active}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-medium transition-colors duration-200 ${
                  active
                    ? 'bg-white/15 text-white border border-white/20'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
