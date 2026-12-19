import React from 'react';
import { TopToolbar } from './components/TopToolbar';
import { Canvas2D } from './components/Canvas2D';
import { Viewport3D } from './components/Viewport3D';
import { InspectorPanel } from './components/InspectorPanel';

export const App: React.FC = () => {
  return (
    <div className="w-screen h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <TopToolbar />
      <main className="flex-1 flex min-h-0">
        {/* 좌측: 2D 도면 편집기 */}
        <section className="flex-1 min-w-0 border-r border-slate-800">
          <Canvas2D />
        </section>

        {/* 우측: 실시간 3D 미리보기 */}
        <section className="flex-1 min-w-0">
          <Viewport3D />
        </section>

        {/* 최우측: 치수·속성 편집 패널 */}
        <InspectorPanel />
      </main>
    </div>
  );
};

export default App;
