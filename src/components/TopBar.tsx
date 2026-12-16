import React, { useEffect, useRef, useState } from 'react';
import { Code2 } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  t: Translations;
  onOpenAdmin: () => void;
  onOpenDeveloper: () => void;
}

const LONG_PRESS_MS = 600;

export const TopBar: React.FC<TopBarProps> = ({ t, onOpenAdmin, onOpenDeveloper }) => {
  const pressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const [pressing, setPressing] = useState(false);

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    setPressing(false);
  };

  useEffect(() => {
    return () => {
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    longPressedRef.current = false;
    setPressing(true);
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
    }
    pressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      pressTimerRef.current = null;
      setPressing(false);
      onOpenAdmin();
    }, LONG_PRESS_MS);
  };

  const handleClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-black/82 backdrop-blur-xl transform-gpu">
      <div className="max-w-6xl mx-auto h-full px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="orbit-brand-trigger"
          onPointerDown={handlePointerDown}
          onPointerUp={clearPressTimer}
          onPointerLeave={clearPressTimer}
          onPointerCancel={clearPressTimer}
          onContextMenu={(e) => e.preventDefault()}
          onClick={handleClick}
          style={{ WebkitTouchCallout: 'none' }}
          className={`flex items-center gap-2 text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 select-none transition-transform duration-150 transform-gpu cursor-pointer ${
            pressing ? 'scale-[0.95] opacity-85' : 'scale-100'
          }`}
        >
          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-[9px] sm:rounded-[10px] bg-gradient-to-br from-[#0A84FF] to-[#1E1B4B] flex items-center justify-center shadow-sm">
            <span className="w-3 h-3 rounded-full border-2 border-white/95" />
          </span>
          <span>{t.brand}</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton t={t} />

          <button
            type="button"
            onClick={onOpenDeveloper}
            aria-label={t.developerInfo}
            className="h-9 sm:h-10 px-3 sm:px-3.5 rounded-full bg-[#1C1C1E] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 hover:bg-[#2C2C2E] active:scale-[0.96] transition-transform duration-150 transform-gpu whitespace-nowrap shrink-0"
          >
            <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{t.developerInfo}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
