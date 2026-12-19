import React, { useEffect, useState } from 'react';
import { Wand2, Loader2 } from 'lucide-react';
import { TopToolbar } from './components/TopToolbar';
import { FurnitureSidebar } from './components/FurnitureSidebar';
import { Canvas2D } from './components/Canvas2D';
import { Viewport3D } from './components/Viewport3D';
import { InspectorPanel } from './components/InspectorPanel';
import { RenderStudioModal } from './components/RenderStudioModal';
import { useFloorPlanStore } from './store/useFloorPlanStore';

export const App: React.FC = () => {
  const { ai, checkAiServerHealth, analyzeFloorPlanImage } = useFloorPlanStore();
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  useEffect(() => {
    void checkAiServerHealth();
  }, [checkAiServerHealth]);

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
      className="relative w-screen h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <TopToolbar />
      <main className="flex-1 flex min-h-0">
        {/* 최좌측: 3단계 가구 15종 라이브러리 & 안 A/B/C 비교 */}
        <FurnitureSidebar />

        {/* 좌측: 2D 도면 편집기 */}
        <section className="flex-1 min-w-0 border-r border-slate-800">
          <Canvas2D />
        </section>

        {/* 우측: 실시간 3D 미리보기 */}
        <section className="flex-1 min-w-0">
          <Viewport3D />
        </section>

        {/* 최우측: AI 자동 변환 질문 + 치수·속성 편집 패널 */}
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
