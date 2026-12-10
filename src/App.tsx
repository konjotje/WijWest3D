import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, DoorOpen, Eye, MousePointer } from 'lucide-react';
import { VIEWPOINT_PRESETS, WalkthroughEngine } from './scene/WalkthroughEngine';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WalkthroughEngine | null>(null);

  const [isLocked, setIsLocked] = useState(false);
  const [currentZone, setCurrentZone] = useState('Entrance · Welkom');
  const [activePreset, setActivePreset] = useState('entrance');
  const [nearDoorPrompt, setNearDoorPrompt] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: WalkthroughEngine | null = null;
    try {
      engine = new WalkthroughEngine(container, {
        onLockChange: setIsLocked,
        onZoneChange: setCurrentZone,
        onNearDoorChange: setNearDoorPrompt,
        onContextLostChange: setContextLost,
      });
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleCanvasClick = () => {
    if (!isLocked) {
      engineRef.current?.lockPointer();
    }
  };

  const handleTeleport = (presetId: string) => {
    setActivePreset(presetId);
    engineRef.current?.teleportTo(presetId);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-neutral-950 text-neutral-100">
      {/* Dedicated WebGL Canvas Container */}
      <div
        ref={mountRef}
        onClick={handleCanvasClick}
        className="w-full h-full cursor-crosshair"
        aria-label="WIJ WEST Delft interactive 3D walkthrough viewport"
      />

      {/* Fallback when WebGL is unavailable or context lost */}
      {(webglError || contextLost) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-neutral-950/95 p-6">
          <div className="max-w-lg rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
            <img
              src="/assets/aistudio/Warm_WijWest-kantoor_met_zwart_plafond-grid_4058ad60.png"
              alt="WIJ WEST Delft interior"
              className="mb-4 h-52 w-full rounded-lg object-cover"
            />
            <h2 className="font-display text-lg font-semibold text-white">
              WIJ WEST - Gelijke kansen in Delft
            </h2>
            <p className="mt-2 text-sm text-neutral-300">
              {contextLost
                ? 'Graphics context interrupted. Restoring the 3D walkthrough...'
                : 'Hardware-accelerated WebGL is unavailable in this browser.'}
            </p>
          </div>
        </div>
      )}

      {/* Top-Left Minimal Brand & Location Header */}
      <header className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-3 rounded-lg border border-white/10 bg-[#141519]/88 px-3.5 py-2 shadow-lg">
        <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          WIJ WEST
        </span>
        <span className="text-neutral-500" aria-hidden="true">
          ·
        </span>
        <span className="text-xs font-medium text-amber-300/95 whitespace-nowrap shrink-0">
          {currentZone}
        </span>
      </header>

      {/* Top-Right Compact Controls Instruction Card */}
      <aside className="pointer-events-auto absolute top-4 right-4 z-10 flex items-center gap-3 rounded-lg border border-white/10 bg-[#141519]/88 px-3.5 py-2 text-xs text-neutral-200 shadow-lg">
        {isLocked ? (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Eye className="h-3.5 w-3.5 text-amber-300" />
            <span>WASD Walk · Shift Sprint · Mouse Look · ESC Exit</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => engineRef.current?.lockPointer()}
            className="flex items-center gap-2 text-left text-xs text-neutral-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <MousePointer className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Click to explore · WASD to Walk · Mouse to Look · ESC to exit</span>
          </button>
        )}
      </aside>

      {/* Center Reticle (visible when PointerLock is active) */}
      {isLocked && (
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          aria-hidden="true"
        >
          <div className="h-1.5 w-1.5 rounded-full bg-white/85 ring-2 ring-black/40" />
        </div>
      )}

      {/* Interactive Cubicle Door Prompt */}
      {nearDoorPrompt && (
        <div className="pointer-events-auto absolute bottom-28 left-1/2 z-10 -translate-x-1/2">
          <button
            type="button"
            onClick={() => engineRef.current?.toggleNearestDoor()}
            className="flex items-center gap-2 rounded-lg border border-amber-300/30 bg-[#141519]/92 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg hover:bg-[#1e2026] transition-colors cursor-pointer whitespace-nowrap"
          >
            <DoorOpen className="h-3.5 w-3.5 shrink-0" />
            <span>{nearDoorPrompt}</span>
          </button>
        </div>
      )}

      {/* Collapsible Bottom Viewpoint Dock */}
      <div
        className={`pointer-events-auto fixed left-1/2 z-20 -translate-x-1/2 transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%+20px)]' : 'translate-y-0'
        }`}
        style={{ bottom: '20px', maxWidth: 'min(920px, 94vw)' }}
      >
        {/* Collapse / Expand Toggle Attached to Dock Top Edge */}
        <div className="mb-1.5 flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#141519]/90 px-3 py-1 text-[11px] font-medium text-neutral-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Toggle viewpoints bar (H)"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3 w-3" />
                <span>Show Viewpoints (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>
        </div>

        <nav
          aria-label="Room viewpoints"
          className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#141519]/92 p-1.5 shadow-2xl"
        >
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 text-xs font-medium text-neutral-400 whitespace-nowrap shrink-0">
            <Compass className="h-3.5 w-3.5 text-amber-300" />
            <span>Zones</span>
          </div>
          {VIEWPOINT_PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleTeleport(preset.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-300 text-neutral-950'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Expand tab when dock is collapsed */}
      {dockCollapsed && (
        <button
          type="button"
          onClick={() => setDockCollapsed(false)}
          className="pointer-events-auto fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-white/10 bg-[#141519]/90 px-3 py-1 text-[11px] font-medium text-neutral-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <ChevronUp className="h-3 w-3" />
          <span>Show Viewpoints (H)</span>
        </button>
      )}
    </div>
  );
}
