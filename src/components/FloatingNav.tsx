import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownCircle, Layers, Search, Sparkles } from 'lucide-react';
import type { NavTab } from '../types/orbit';
import type { Translations } from '../i18n/translations';
import {
  computeBlobTransform,
  pointerXToTabPosition,
  resolveSnapTabIndex,
} from '../utils/storeLogic';

interface FloatingNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  t: Translations;
  isRtl: boolean;
  updatesCount: number;
}

const TABS: { id: NavTab; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', icon: Sparkles },
  { id: 'apps', icon: Layers },
  { id: 'updates', icon: ArrowDownCircle },
  { id: 'search', icon: Search },
];

export const FloatingNav: React.FC<FloatingNavProps> = ({
  activeTab,
  onSelectTab,
  t,
  isRtl,
  updatesCount,
}) => {
  const targetIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.id === activeTab)
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const blobElRef = useRef<HTMLDivElement | null>(null);

  const [previewTabIndex, setPreviewTabIndex] = useState<number | null>(null);
  const [isDraggingUi, setIsDraggingUi] = useState(false);

  // Physics refs driven directly in requestAnimationFrame for locked 60fps horizontal slide
  const posRef = useRef(targetIndex);
  const velRef = useRef(0);
  const targetPosRef = useRef(targetIndex);
  const isDraggingRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const gestureRef = useRef<{
    pointerId: number | null;
    startX: number;
    hasMoved: boolean;
    trackRect: DOMRect | null;
    lastFloatPos: number;
    lastTime: number;
    suppressNextClick: boolean;
  }>({
    pointerId: null,
    startX: 0,
    hasMoved: false,
    trackRect: null,
    lastFloatPos: targetIndex,
    lastTime: 0,
    suppressNextClick: false,
  });

  const applyBlobTransform = useCallback(
    (floatPos: number) => {
      const el = blobElRef.current;
      if (!el) return;
      const { offsetPercent } = computeBlobTransform(
        floatPos,
        TABS.length,
        0,
        isRtl
      );
      const tx = offsetPercent * TABS.length;
      el.style.transform = `translate3d(${tx}%, 0, 0)`;
    },
    [isRtl]
  );

  const ensurePhysicsLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.032);
      lastTime = now;

      const dragging = isDraggingRef.current;
      const stiffness = dragging ? 620 : 320;
      const damping = dragging ? 42 : 28;

      const displacement = targetPosRef.current - posRef.current;
      const accel = stiffness * displacement - damping * velRef.current;
      velRef.current += accel * dt;
      posRef.current += velRef.current * dt;

      applyBlobTransform(posRef.current);

      const settledPos =
        !dragging &&
        Math.abs(displacement) < 0.0015 &&
        Math.abs(velRef.current) < 0.004;

      if (settledPos) {
        posRef.current = targetPosRef.current;
        velRef.current = 0;
        applyBlobTransform(posRef.current);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [applyBlobTransform]);

  useEffect(() => {
    if (!isDraggingRef.current) {
      targetPosRef.current = targetIndex;
      ensurePhysicsLoop();
    }
  }, [targetIndex, ensurePhysicsLoop]);

  useEffect(() => {
    applyBlobTransform(posRef.current);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyBlobTransform]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const track = trackRef.current;
    if (!track) return;

    const rect = track.getBoundingClientRect();
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      hasMoved: false,
      trackRect: rect,
      lastFloatPos: posRef.current,
      lastTime: performance.now(),
      suppressNextClick: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (gesture.pointerId !== e.pointerId || !gesture.trackRect) return;

    const dx = Math.abs(e.clientX - gesture.startX);
    if (!gesture.hasMoved && dx < 5) {
      return;
    }

    if (!gesture.hasMoved) {
      gesture.hasMoved = true;
      isDraggingRef.current = true;
      setIsDraggingUi(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported in synthetic events
      }
    }

    const now = performance.now();
    const dt = Math.max((now - gesture.lastTime) / 1000, 0.008);
    const relativeX = e.clientX - gesture.trackRect.left;
    const floatPos = pointerXToTabPosition(
      relativeX,
      gesture.trackRect.width,
      TABS.length,
      isRtl,
      false
    );

    const instantVel = (floatPos - gesture.lastFloatPos) / dt;
    velRef.current = velRef.current * 0.55 + instantVel * 0.45;
    gesture.lastFloatPos = floatPos;
    gesture.lastTime = now;

    targetPosRef.current = floatPos;
    const clampedNearest = Math.max(0, Math.min(TABS.length - 1, Math.round(floatPos)));
    setPreviewTabIndex((prev) => (prev === clampedNearest ? prev : clampedNearest));
    ensurePhysicsLoop();
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, commitSelection: boolean) => {
    const gesture = gestureRef.current;
    if (gesture.pointerId !== e.pointerId) return;

    const wasDragging = gesture.hasMoved;
    gesture.pointerId = null;

    if (wasDragging) {
      isDraggingRef.current = false;
      setIsDraggingUi(false);
      setPreviewTabIndex(null);
      gesture.suppressNextClick = true;

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }

      const snapIdx = commitSelection
        ? resolveSnapTabIndex(posRef.current, velRef.current, TABS.length)
        : targetIndex;

      targetPosRef.current = snapIdx;
      ensurePhysicsLoop();

      if (commitSelection && TABS[snapIdx]) {
        onSelectTab(TABS[snapIdx].id);
      }
    }
  };

  const getTabLabel = (id: NavTab) => {
    switch (id) {
      case 'today':
        return t.today;
      case 'apps':
        return t.apps;
      case 'updates':
        return t.updates;
      case 'search':
        return t.search;
    }
  };

  const highlightedIndex = previewTabIndex ?? targetIndex;

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] sm:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[380px] sm:max-w-[440px] lg:max-w-[460px] transform-gpu"
    >
      <div
        role="tablist"
        data-testid="capsule-tablist"
        data-dragging={isDraggingUi ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, true)}
        onPointerCancel={(e) => finishDrag(e, false)}
        style={{
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        }}
        className="relative grid grid-cols-4 items-center p-1.5 rounded-full bg-[#1C1C1E]/85 shadow-[0_16px_42px_rgba(0,0,0,0.65)] touch-none select-none cursor-grab active:cursor-grabbing"
      >
        {/* Fixed-Size Sliding Pill Indicator */}
        <div
          ref={trackRef}
          aria-hidden="true"
          dir="ltr"
          className="pointer-events-none absolute inset-y-1.5 left-1.5 right-1.5 overflow-hidden rounded-full"
        >
          <div
            ref={blobElRef}
            data-testid="capsule-blob"
            style={{
              width: `${100 / TABS.length}%`,
            }}
            className="h-full will-change-transform transform-gpu"
          >
            <div className="w-full h-full rounded-full bg-gradient-to-b from-[#0A84FF]/40 via-[#0A84FF]/26 to-[#38BDF8]/32 shadow-[0_4px_14px_rgba(10,132,255,0.28)]" />
          </div>
        </div>

        {TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isHighlighted = highlightedIndex === idx;
          const label = getTabLabel(tab.id);

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={label}
              onClick={() => {
                if (gestureRef.current.suppressNextClick) {
                  gestureRef.current.suppressNextClick = false;
                  return;
                }
                onSelectTab(tab.id);
              }}
              className={`relative z-10 flex flex-col items-center justify-center min-h-[48px] sm:min-h-[52px] py-1.5 px-2 rounded-full transition-colors duration-150 whitespace-nowrap shrink-0 select-none ${
                isHighlighted
                  ? 'text-[#38BDF8]'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <div className="relative pointer-events-none">
                <Icon
                  className={`w-[21px] h-[21px] ${
                    isHighlighted ? 'stroke-[2.25]' : 'stroke-[1.9]'
                  }`}
                />
                {tab.id === 'updates' && updatesCount > 0 && (
                  <span
                    aria-label={`${updatesCount} تحديثات`}
                    className="absolute -top-1 -end-2 min-w-[16px] h-4 px-1 rounded-full bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm"
                  >
                    {updatesCount}
                  </span>
                )}
              </div>
              <span
                className={`mt-0.5 text-[11px] leading-none tracking-tight pointer-events-none ${
                  isHighlighted ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
