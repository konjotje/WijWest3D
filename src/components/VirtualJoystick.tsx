import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onMove: (strafe: number, forward: number) => void;
  className?: string;
}

const PAD_SIZE = 112;
const KNOB_SIZE = 44;
const MAX_RADIUS = 36;
const DEADZONE = 0.1;

export function VirtualJoystick({ onMove, className = '' }: VirtualJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);

    const cx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const cy = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setOffset({ x: cx, y: cy });

    const normMag = clampedDist / MAX_RADIUS;
    if (normMag < DEADZONE) {
      onMove(0, 0);
      return;
    }

    const scaled = (normMag - DEADZONE) / (1 - DEADZONE);
    const dirX = dist > 0 ? dx / dist : 0;
    const dirY = dist > 0 ? dy / dist : 0;
    // Screen +X is strafe right, Screen -Y (up) is forward
    onMove(dirX * scaled, -dirY * scaled);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;

    pointerIdRef.current = e.pointerId;
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    reset();
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Bewegingsjoystick voor lopen"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ width: PAD_SIZE, height: PAD_SIZE, touchAction: 'none' }}
      className={`relative flex items-center justify-center rounded-full border transition-colors select-none ${
        active
          ? 'border-amber-300/60 bg-[#141519]/85 shadow-xl'
          : 'border-white/20 bg-[#141519]/72 shadow-lg'
      } ${className}`}
    >
      {/* Subtle inner cross guide */}
      <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
      <span className="pointer-events-none absolute top-2 text-[9px] font-semibold tracking-wider text-neutral-400">
        ▲
      </span>
      <span className="pointer-events-none absolute bottom-2 text-[9px] font-semibold tracking-wider text-neutral-400">
        ▼
      </span>
      <span className="pointer-events-none absolute left-2.5 text-[9px] font-semibold text-neutral-400">
        ◀
      </span>
      <span className="pointer-events-none absolute right-2.5 text-[9px] font-semibold text-neutral-400">
        ▶
      </span>

      {/* Movable thumb stick */}
      <div
        style={{
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        }}
        className={`pointer-events-none rounded-full border shadow-md transition-colors ${
          active
            ? 'border-amber-100 bg-amber-300'
            : 'border-amber-200/70 bg-amber-300/85'
        }`}
      />
    </div>
  );
}
