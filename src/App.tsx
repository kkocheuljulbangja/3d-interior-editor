import React, { useEffect, useRef, useState } from 'react';
import { Wand2, Loader2 } from 'lucide-react';
import { TopToolbar } from './components/TopToolbar';
import { FurnitureSidebar } from './components/FurnitureSidebar';
import { Canvas2D } from './components/Canvas2D';
import { Viewport3D } from './components/Viewport3D';
import { InspectorPanel } from './components/InspectorPanel';
import { RenderStudioModal } from './components/RenderStudioModal';
import { useFloorPlanStore } from './store/useFloorPlanStore';

export const App: React.FC = () => {
  const { ai, viewResetTick, checkAiServerHealth, analyzeFloorPlanImage, undo, redo } =
    useFloorPlanStore();
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // 전역 Ctrl+Z (되돌리기) / Ctrl+Y, Ctrl+Shift+Z (다시 실행) 단축키
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  // 2D / 3D 화면 분할 비율 (기본 50%, 15% ~ 85% 조절 가능)
  const [splitPercent, setSplitPercent] = useState(50);
  const [isResizingSplit, setIsResizingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void checkAiServerHealth();
  }, [checkAiServerHealth]);

  useEffect(() => {
    if (viewResetTick > 0) {
      setSplitPercent(50);
    }
  }, [viewResetTick]);

  useEffect(() => {
    if (!isResizingSplit) return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(15, Math.min(85, pct)));
    };

    const handlePointerUp = () => {
      setIsResizingSplit(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizingSplit]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        void analyzeFloorPlanImage({
          dataUrl,
          mimeType: file.type || 'image/jpeg',
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className={`relative w-screen h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden ${
        isResizingSplit ? 'select-none cursor-col-resize' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <TopToolbar />
      <main className="flex-1 flex min-h-0">
        {/* 최좌측: 3단계 가구·욕실 라이브러리 & 안 A/B/C 비교 */}
        <FurnitureSidebar />

        {/* 중앙: 2D 평면도 <-> 3D 모델하우스 가변 분할 영역 */}
        <div ref={splitContainerRef} className="flex-1 flex min-w-0 min-h-0">
          {/* 좌측: 2D 도면 편집기 */}
          <section
            style={{ width: `${splitPercent}%` }}
            className="h-full min-w-0 shrink-0"
          >
            <Canvas2D />
          </section>

          {/* 드래그 가능한 경계선(스플릿 핸들 - 마우스/터치/펜슬 모두 지원) */}
          <div
            role="separator"
            aria-orientation="vertical"
            title="좌우로 드래그해 2D/3D 화면 크기 조절 (더블클릭 시 50:50 초기화)"
            onPointerDown={(e) => {
              e.preventDefault();
              setIsResizingSplit(true);
            }}
            onDoubleClick={() => setSplitPercent(50)}
            className={`w-2.5 shrink-0 cursor-col-resize touch-none flex items-center justify-center transition-colors z-20 ${
              isResizingSplit
                ? 'bg-violet-500'
                : 'bg-slate-800 hover:bg-violet-500/80'
            }`}
          >
            <div className="w-0.5 h-10 rounded-full bg-slate-400/80 pointer-events-none" />
          </div>

          {/* 우측: 실시간 3D 모델하우스 */}
          <section className="flex-1 h-full min-w-0">
            <Viewport3D />
          </section>
        </div>

        {/* 최우측: AI 자동 변환 질문 + 마감재·치수 편집 패널 */}
        <InspectorPanel />
      </main>

      {/* 도면 이미지 드래그&드롭 안내 오버레이 */}
      {isDraggingFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6"
          onDragLeave={() => setIsDraggingFile(false)}
        >
          <div className="border-2 border-dashed border-violet-400 rounded-2xl bg-violet-950/40 px-12 py-10 text-center space-y-3 shadow-2xl pointer-events-none">
            <Wand2 className="w-12 h-12 text-fuchsia-400 mx-auto" />
            <div className="text-xl font-bold text-white">
              여기에 평면도 이미지를 놓아줘!
            </div>
            <div className="text-sm text-violet-200">
              안나가 벽·사선 외벽·방·문·창문을 자동으로 읽어서 바로 3D로 세워줄게 💜
            </div>
          </div>
        </div>
      )}

      {/* AI 분석 진행 중 오버레이 */}
      {ai.isAnalyzing && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-violet-500/50 rounded-2xl px-8 py-6 text-center space-y-3 shadow-2xl max-w-sm">
            <Loader2 className="w-10 h-10 text-violet-400 animate-spin mx-auto" />
            <div className="text-base font-bold text-white">
              평면도를 3D로 자동 변환하는 중...
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">
              도면의 벽, 방 구획, 문·창문과 치수를 읽고 있어. 가려진 치수는 비율로 먼저 추정해서 세워둘게!
            </div>
          </div>
        </div>
      )}

      {/* 4단계: AI 사진급 실사 렌더링 & 전후 비교 스튜디오 모달 */}
      <RenderStudioModal />
    </div>
  );
};

export default App;
