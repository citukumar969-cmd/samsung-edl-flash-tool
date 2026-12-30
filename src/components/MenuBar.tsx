import { useEffect, useRef, useState } from 'react';
import {
  Cpu,
  Minus,
  Square,
  RotateCcw,
  ChevronRight,
  Check,
} from 'lucide-react';

export interface MenuActionItem {
  label: string;
  shortcut?: string;
  checked?: boolean;
  danger?: boolean;
  disabled?: boolean;
  dividerAfter?: boolean;
  onClick: () => void;
}

export interface MenuGroup {
  id: string;
  label: string;
  items: MenuActionItem[];
}

interface MenuBarProps {
  menus: MenuGroup[];
  dryRun: boolean;
  onToggleDryRun: () => void;
  onMinimizeToast: () => void;
  onResetWorkspace: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function MenuBar({
  menus,
  dryRun,
  onToggleDryRun,
  onMinimizeToast,
  onResetWorkspace,
  isFullscreen,
  onToggleFullscreen,
}: MenuBarProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <div ref={barRef} className="shrink-0 bg-[#14171c] border-b border-[#252b35] select-none">
      {/* Windows 11 Style Title Bar */}
      <div className="flex items-center justify-between h-9 pl-3 pr-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-5 h-5 rounded bg-[#2563eb]/20 text-[#60a5fa] shrink-0">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <span className="text-[12px] font-semibold tracking-[0.01em] text-[#e5e8ee] truncate whitespace-nowrap">
            SAMSUNG EDL FLASH TOOL v4.2 (Qualcomm 9008)
          </span>
        </div>

        <div className="flex items-center h-full shrink-0">
          <button
            type="button"
            onClick={onToggleDryRun}
            title="Toggle Dry-Run Simulation Mode"
            className={`h-6 px-2.5 mr-2 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 border ${
              dryRun
                ? 'bg-amber-500/10 border-amber-500/35 text-amber-300 hover:bg-amber-500/18'
                : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/18'
            }`}
          >
            <span className="font-mono text-[10px]">{dryRun ? 'SIM' : 'HW'}</span>
            <span>{dryRun ? 'Dry-Run Mode' : 'Live Hardware'}</span>
          </button>

          <button
            type="button"
            onClick={onMinimizeToast}
            aria-label="Minimize window"
            className="w-11 h-9 flex items-center justify-center text-[#9aa3b2] hover:bg-[#232832] hover:text-white transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Restore window' : 'Maximize window'}
            className="w-11 h-9 flex items-center justify-center text-[#9aa3b2] hover:bg-[#232832] hover:text-white transition-colors"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onResetWorkspace}
            aria-label="Reset session"
            title="Reset workspace session"
            className="w-11 h-9 flex items-center justify-center text-[#9aa3b2] hover:bg-[#c42b1c] hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Menu Bar: File, Device, Firehose, Partitions, Tools, Settings, Help */}
      <nav
        aria-label="Application menu bar"
        className="flex items-center gap-0.5 px-2 h-7 border-t border-[#1e232c] bg-[#16191f]"
      >
        {menus.map((menu) => {
          const isOpen = openMenuId === menu.id;
          return (
            <div key={menu.id} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenuId(isOpen ? null : menu.id)}
                onMouseEnter={() => {
                  if (openMenuId !== null && openMenuId !== menu.id) {
                    setOpenMenuId(menu.id);
                  }
                }}
                className={`px-2.5 h-6 text-[12px] font-medium rounded-[4px] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#60a5fa] ${
                  isOpen
                    ? 'bg-[#2a313e] text-white'
                    : 'text-[#b5bdc9] hover:bg-[#222731] hover:text-white'
                }`}
              >
                {menu.label}
              </button>

              {isOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-[calc(100%+2px)] z-50 min-w-[238px] py-1 rounded-[6px] bg-[#1e222a] border border-[#323946] shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
                >
                  {menu.items.map((item, idx) => (
                    <div key={`${menu.id}-${item.label}-${idx}`}>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenMenuId(null);
                          item.onClick();
                        }}
                        className={`w-full flex items-center justify-between gap-4 px-3 py-1.5 text-[12px] text-left transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                          item.danger
                            ? 'text-red-300 hover:bg-red-500/15 hover:text-red-200'
                            : 'text-[#d8dde6] hover:bg-[#2b6be6] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className="w-3.5 inline-flex items-center justify-center shrink-0">
                            {item.checked ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-2.5 h-2.5 opacity-0" />
                            )}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {item.shortcut && (
                          <span className="text-[10.5px] font-mono text-[#7f899a] whitespace-nowrap">
                            {item.shortcut}
                          </span>
                        )}
                      </button>
                      {item.dividerAfter && (
                        <div className="my-1 border-t border-[#2d3340]" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
