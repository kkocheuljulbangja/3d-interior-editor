import React, { useEffect, useState } from 'react';

interface TooltipState {
  text: string;
  x: number;
  y: number;
  placeAbove: boolean;
}

/**
 * 전역 커스텀 빠른 말풍선 툴팁
 * - 앱 내 title 속성이 있는 모든 버튼/도구에 마우스를 올리면 0.15초 만에
 *   화면 밖으로 잘리지 않는 깔끔한 한글 설명 말풍선을 즉시 표시합니다.
 * - 브라우저 기본 느린 툴팁과 겹치지 않도록 hover 시 data-tooltip으로 자동 이관합니다.
 */
export const GlobalTooltip: React.FC = () => {
  const [tip, setTip] = useState<TooltipState | null>(null);

  useEffect(() => {
    let showTimer: number | null = null;
    let activeEl: HTMLElement | null = null;

    const clearTimer = () => {
      if (showTimer !== null) {
        window.clearTimeout(showTimer);
        showTimer = null;
      }
    };

    const findTipTarget = (start: EventTarget | null): HTMLElement | null => {
      let node = start instanceof HTMLElement ? start : null;
      while (node && node !== document.body) {
        if (node.hasAttribute('title') || node.hasAttribute('data-tooltip')) {
          return node;
        }
        node = node.parentElement;
      }
      return null;
    };

    const getTipText = (el: HTMLElement): string => {
      const existing = el.getAttribute('title');
      if (existing && existing.trim()) {
        el.setAttribute('data-tooltip', existing.trim());
        el.removeAttribute('title');
        return existing.trim();
      }
      return (el.getAttribute('data-tooltip') || '').trim();
    };

    const handlePointerOver = (e: PointerEvent) => {
      // 터치(손가락/펜슬) 탭에서는 말풍선이 화면을 가리지 않도록 마우스 호버에서만 표시
      if (e.pointerType !== 'mouse') return;

      const target = findTipTarget(e.target);
      if (!target) {
        if (activeEl) {
          activeEl = null;
          clearTimer();
          setTip(null);
        }
        return;
      }

      if (target === activeEl) return;
      activeEl = target;
      clearTimer();

      const text = getTipText(target);
      if (!text) {
        setTip(null);
        return;
      }

      showTimer = window.setTimeout(() => {
        if (activeEl !== target) return;
        const rect = target.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        // 화면 상단 가까이면 아래쪽, 그 외엔 위쪽에 표시
        const placeAbove = rect.top > 72;
        const y = placeAbove ? rect.top - 8 : rect.bottom + 8;
        // 좌우 화면 끝 잘림 방지 (최소 120px 여유)
        const clampedX = Math.max(120, Math.min(window.innerWidth - 120, centerX));
        setTip({ text, x: clampedX, y, placeAbove });
      }, 150);
    };

    const handleHide = () => {
      activeEl = null;
      clearTimer();
      setTip(null);
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerdown', handleHide, true);
    window.addEventListener('scroll', handleHide, true);
    window.addEventListener('blur', handleHide);

    return () => {
      clearTimer();
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerdown', handleHide, true);
      window.removeEventListener('scroll', handleHide, true);
      window.removeEventListener('blur', handleHide);
    };
  }, []);

  if (!tip) return null;

  return (
    <div
      role="tooltip"
      style={{
        left: `${tip.x}px`,
        top: `${tip.y}px`,
        transform: tip.placeAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
      }}
      className="fixed z-[9999] pointer-events-none max-w-[280px] px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-violet-400/60 text-[11px] font-medium text-slate-100 leading-snug shadow-2xl text-center backdrop-blur-sm whitespace-pre-line"
    >
      {tip.text}
    </div>
  );
};
