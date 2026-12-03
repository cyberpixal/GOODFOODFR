import React, { useRef, useState } from 'react';

export interface DockNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface MagneticSidebarDockProps {
  items: DockNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

const SLOT_H = 52;

export const MagneticSidebarDock: React.FC<MagneticSidebarDockProps> = ({
  items,
  activeId,
  onSelect,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointerY(e.clientY - rect.top);
  };

  const scaleFor = (index: number) => {
    if (pointerY === null) return 1;
    const center = index * SLOT_H + SLOT_H / 2;
    const dist = Math.abs(pointerY - center);
    const t = Math.max(0, Math.min(1, 1 - dist / (SLOT_H * 2.2)));
    const smooth = t * t * (3 - 2 * t);
    return 1 + 0.34 * smooth;
  };

  return (
    <nav
      ref={containerRef}
      aria-label="Workspace navigation"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointerY(null)}
      className="flex flex-col"
    >
      {items.map((item, idx) => {
        const active = item.id === activeId;
        const sc = scaleFor(idx);
        const shiftX = (sc - 1) * 18;
        return (
          <div key={item.id} style={{ height: SLOT_H }} className="flex items-center">
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              style={{
                transform: `translateX(${shiftX.toFixed(1)}px)`,
              }}
              className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-full text-left transition-transform duration-100 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5297F] ${
                active
                  ? 'bg-[#071C46] text-white dark:bg-[#F5297F] dark:text-white'
                  : 'text-[#071C46] dark:text-[#E2E8F0] hover:bg-[#FAE3EB]/80 dark:hover:bg-[#262632]'
              }`}
            >
              <span
                style={{ transform: `scale(${sc.toFixed(3)})` }}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform duration-100 ease-out ${
                  active
                    ? 'bg-[#FB9CBE] text-[#071C46] dark:bg-white/20 dark:text-white'
                    : 'bg-[#FAE3EB] text-[#071C46] dark:bg-[#262632] dark:text-[#FB9CBE]'
                }`}
              >
                {item.icon}
              </span>
              <span className="text-sm font-semibold truncate flex-1 whitespace-nowrap">
                {item.label}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold tabular-nums rounded-full bg-[#F5297F] text-white">
                  {item.badge}
                </span>
              )}
            </button>
          </div>
        );
      })}
    </nav>
  );
};

interface MagneticBottomDockProps {
  items: DockNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export const MagneticBottomDock: React.FC<MagneticBottomDockProps> = ({
  items,
  activeId,
  onSelect,
}) => {
  const dockRef = useRef<HTMLDivElement>(null);
  const [pointerX, setPointerX] = useState<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = dockRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPointerX(e.clientX - rect.left);
  };

  const scaleFor = (index: number) => {
    if (pointerX === null || !dockRef.current) return 1;
    const slotW = dockRef.current.clientWidth / Math.max(1, items.length);
    const center = index * slotW + slotW / 2;
    const dist = Math.abs(pointerX - center);
    const t = Math.max(0, Math.min(1, 1 - dist / (slotW * 1.8)));
    const smooth = t * t * (3 - 2 * t);
    return 1 + 0.36 * smooth;
  };

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 flex justify-center px-3 pointer-events-none">
      <nav
        ref={dockRef}
        aria-label="Customer bottom magnetic dock"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setPointerX(null)}
        className="pointer-events-auto flex items-center justify-between gap-0.5 sm:gap-2 px-2 sm:px-3 py-2 rounded-full bg-white/95 dark:bg-[#1C1C24]/95 backdrop-blur-md border border-[#FABFD7] dark:border-[#2D2D3A] shadow-xl w-full max-w-[580px]"
      >
        {items.map((item, idx) => {
          const active = item.id === activeId;
          const sc = scaleFor(idx);
          const liftY = -(sc - 1) * 18;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              style={{
                transform: `translateY(${liftY.toFixed(1)}px) scale(${sc.toFixed(3)})`,
              }}
              className={`relative flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 px-1 sm:px-2.5 rounded-full transition-transform duration-100 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5297F] ${
                active
                  ? 'bg-[#F5297F] text-white shadow-md'
                  : 'text-[#5D6581] dark:text-[#A1A1AA] hover:text-[#071C46] dark:hover:text-white'
              }`}
            >
              <span className="relative flex items-center justify-center">
                {item.icon}
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#071C46] dark:bg-[#FB9CBE] text-white dark:text-[#071C46] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
