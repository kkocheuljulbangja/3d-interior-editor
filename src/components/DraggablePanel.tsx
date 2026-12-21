import React, { useEffect, useRef, useState } from 'react';
import { GripHorizontal } from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';

/**
 * 3D 뷰포트 위 플로팅 패널(시선 높이, 타겟 높이, WASD, 방별 시점, AI 명령창 등)을
 * 마우스·터치로 원하는 위치로 자유롭게 드래그해 옮길 수 있게 해주는 래퍼 컴포넌트.
 * panelResetTick 또는 viewResetTick이 올라가면 원래 위치(0, 0)로 즉시 복귀합니다.
 */
export const DraggablePanel: React.FC<{
  className?: string;
  handlePosition?: 'top' | 'left';
  handleTitle?: string;
  children: React.ReactNode;
}> = ({
  className = '',
  handlePosition = 'top',
  handleTitle = '여기를 잡고 마우스로 끌면 패널 위치를 자유롭게 옮길 수 있어',
  children,
}) => {
  const panelResetTick = useFloorPlanStore((s) => s.panelResetTick);
  const viewResetTick = useFloorPlanStore((s) => s.viewResetTick);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    setOffset({ x: 0, y: 0 });
  }, [panelResetTick, viewResetTick]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      setOffset({
        x: dragRef.current.origX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (ev.clientY - dragRef.current.startY),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className={`${className} ${handlePosition === 'left' ? 'flex items-center' : 'flex flex-col'}`}
    >
      {handlePosition === 'top' ? (
        <div
          onPointerDown={handlePointerDown}
          title={handleTitle}
          className="flex items-center justify-center h-3.5 cursor-grab active:cursor-grabbing text-slate-500 hover:text-violet-300 transition touch-none"
        >
          <GripHorizontal className="w-4 h-3.5" />
        </div>
      ) : (
        <div
          onPointerDown={handlePointerDown}
          title={handleTitle}
          className="flex items-center justify-center px-1 py-1.5 cursor-grab active:cursor-grabbing text-slate-400 hover:text-violet-300 transition touch-none shrink-0"
        >
          <GripHorizontal className="w-4 h-4 rotate-90" />
        </div>
      )}
      {children}
    </div>
  );
};
