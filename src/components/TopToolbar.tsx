import React, { useRef, useState } from 'react';
import {
  MousePointer2,
  Eraser,
  PenLine,
  DoorOpen,
  AppWindow,
  Pentagon,
  Ruler,
  Upload,
  Download,
  FolderOpen,
  Undo2,
  Redo2,
  Sparkles,
  Trash2,
  Magnet,
  Wand2,
  RotateCcw,
  HelpCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import type { EditorTool, FloorPlanProject } from '../types/floorplan';
import { HelpGuideModal } from './HelpGuideModal';

const TOOLS: Array<{
  id: EditorTool;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: '선택', hint: '벽·방·문 선택 및 수정', icon: MousePointer2 },
  { id: 'eraser', label: '지우개', hint: '벽·문·창문 클릭해서 바로 삭제', icon: Eraser },
  { id: 'wall', label: '벽 그리기', hint: '직각/사선 벽 추가', icon: PenLine },
  { id: 'door', label: '문 배치', hint: '벽 위에 방문 추가', icon: DoorOpen },
  { id: 'window', label: '창문 배치', hint: '벽 위에 창문 추가', icon: AppWindow },
  { id: 'room', label: '방 구획', hint: '다각형 꼭짓점으로 방 지정', icon: Pentagon },
  { id: 'calibrate', label: '축척 보정', hint: '두 점 찍고 실제 길이(mm) 입력', icon: Ruler },
];

export const TopToolbar: React.FC = () => {
  const {
    project,
    activeTool,
    orthoSnap,
    history,
    future,
    ai,
    setActiveTool,
    toggleOrthoSnap,
    setProjectName,
    setCeilingHeightMm,
    setUnderlayImage,
    analyzeFloorPlanImage,
    loadProject,
    loadSampleProject,
    resetEmptyProject,
    triggerViewReset,
    viewLayout,
    leftSidebarOpen,
    rightSidebarOpen,
    setViewLayout,
    toggleFocusMode,
    undo,
    redo,
  } = useFloorPlanStore();
  const isFocusMode = !leftSidebarOpen && !rightSidebarOpen;

  const aiImageInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const handleAiFloorplanUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
    e.target.value = '';
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        setUnderlayImage(dataUrl, img.naturalWidth, img.naturalHeight);
        setActiveTool('calibrate');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (project.meta.name || '인테리어_도면').replace(/[\\/:*?"<>|]/g, '_');
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as FloorPlanProject;
        if (!parsed || !Array.isArray(parsed.walls) || !Array.isArray(parsed.rooms)) {
          alert('올바른 3D 인테리어 도면 JSON 파일이 아니야.');
          return;
        }
        loadProject(parsed);
      } catch {
        alert('JSON 파일을 읽는 중 오류가 발생했어. 파일 형식을 확인해 줘.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <header className="h-12 bg-slate-900 border-b border-slate-800 px-2.5 flex items-center justify-between gap-1.5 shrink-0 select-none overflow-x-auto">
      {/* 좌측: 앱 타이틀 & 프로젝트명 & 천장고 & 화면 모드 전환 */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center font-bold text-xs text-white shadow">
            3D
          </div>
          <div className="leading-tight hidden 2xl:block">
            <div className="text-xs font-bold text-slate-100">3D 인테리어 에디터</div>
            <div className="text-[10px] text-fuchsia-300">4단계 · AI 실사 렌더링</div>
          </div>
        </div>

        <input
          type="text"
          value={project.meta.name}
          onChange={(e) => setProjectName(e.target.value)}
          className="bg-slate-800/80 border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-100 w-24 xl:w-32 focus:outline-none focus:border-violet-500"
          title="프로젝트 이름"
        />

        <div
          className="flex items-center gap-1 bg-slate-800/80 border border-slate-700 rounded-md px-1.5 py-1 shrink-0"
          title="집 전체 천장 높이(mm) 설정"
        >
          <span className="text-[10px] text-slate-400">천장</span>
          <input
            type="number"
            min={1800}
            max={5000}
            step={50}
            value={project.meta.ceilingHeightMm}
            onChange={(e) => setCeilingHeightMm(Number(e.target.value))}
            className="w-12 bg-transparent text-xs text-right font-mono text-amber-300 focus:outline-none"
          />
          <span className="text-[10px] text-slate-400">mm</span>
        </div>

        {/* FHD·노트북용 화면 모드 원클릭 전환 (2D만 / 반반 / 3D만) + 넓게 보기 */}
        <div className="flex items-center bg-slate-950/80 border border-slate-800 rounded-md p-0.5 gap-0.5 shrink-0">
          {(
            [
              ['2d', '2D만', '2D 평면도만 화면 가득 넓게 보기'],
              ['split', '반반', '2D 평면도와 3D 모델하우스 함께 보기'],
              ['3d', '3D만', '3D 모델하우스만 화면 가득 넓게 보기'],
            ] as const
          ).map(([mode, label, hint]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewLayout(mode)}
              title={hint}
              className={`px-2 py-1 rounded text-[11px] font-bold transition whitespace-nowrap ${
                viewLayout === mode
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleFocusMode}
          title={
            isFocusMode
              ? '접어둔 좌측 가구창과 우측 속성창을 다시 펼치기'
              : '좌측 가구창과 우측 속성창을 한 번에 접어 작업 화면을 최대한 넓게 보기'
          }
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold border transition whitespace-nowrap shrink-0 ${
            isFocusMode
              ? 'bg-emerald-600/80 border-emerald-400 text-white shadow'
              : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {isFocusMode ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
          <span>{isFocusMode ? '패널 펼침' : '넓게 보기'}</span>
        </button>
      </div>

      {/* 중앙: 편집 도구 */}
      <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-lg border border-slate-800">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveTool(tool.id)}
              title={tool.hint}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition ${
                isActive
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{tool.label}</span>
            </button>
          );
        })}

        <div className="w-px h-5 bg-slate-800 mx-1" />

        <button
          type="button"
          onClick={toggleOrthoSnap}
          title="켜면 수평·수직 벽을 쉽게 그리고, 끄면 사선 외벽을 자유롭게 그릴 수 있어"
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition ${
            orthoSnap
              ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
          <span>{orthoSnap ? '직각 스냅 켜짐' : '사선 자유 모드'}</span>
        </button>
      </div>

      {/* 우측: AI 자동 3D 변환 & 파일 관리 */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={ai.isAnalyzing}
          onClick={() => aiImageInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-xs font-bold text-white shadow-md whitespace-nowrap shrink-0 disabled:opacity-50"
          title="평면도 이미지를 올리면 AI가 자동으로 3D 입체화면을 만들어 줘"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>{ai.isAnalyzing ? 'AI 분석 중...' : 'AI 도면 자동 3D'}</span>
        </button>
        <input
          ref={aiImageInputRef}
          type="file"
          accept="image/*"
          onChange={handleAiFloorplanUpload}
          className="hidden"
        />

        <button
          type="button"
          onClick={undo}
          disabled={history.length === 0}
          title="되돌리기 (Ctrl+Z)"
          className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-slate-800 text-xs text-slate-200 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">되돌리기</span>
        </button>

        <button
          type="button"
          onClick={redo}
          disabled={future.length === 0}
          title="다시 실행 (Ctrl+Y)"
          className="p-1.5 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 whitespace-nowrap shrink-0"
          title="수동 보정용 밑그림만 올리기"
        >
          <Upload className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden xl:inline">밑그림</span>
        </button>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        <button
          type="button"
          onClick={handleExportJson}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
          title="현재 도면을 JSON 파일로 저장"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden lg:inline">JSON 저장</span>
        </button>

        <button
          type="button"
          onClick={() => jsonInputRef.current?.click()}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
          title="저장한 JSON 도면 불러오기"
        >
          <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden lg:inline">불러오기</span>
        </button>
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJson}
          className="hidden"
        />

        <button
          type="button"
          onClick={loadSampleProject}
          title="기본 아파트 샘플 도면 다시 불러오기 (비우기 후 예시 도면 복원용)"
          className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-violet-300"
        >
          <Sparkles className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={triggerViewReset}
          title="2D/3D 분할 비율(50:50), 2D 도면 위치, 3D 시점을 처음 상태로 되돌려"
          className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-sky-300 hover:text-white whitespace-nowrap shrink-0 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>화면 원복</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (confirm('이전 도면 밑그림과 모든 벽·방·가구를 전부 비우고 처음부터 시작할까?')) {
              resetEmptyProject();
            }
          }}
          title="이전 도면과 모든 내용을 싹 비우고 초기화"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-rose-950/70 hover:bg-rose-600 border border-rose-500/40 text-xs font-semibold text-rose-200 hover:text-white whitespace-nowrap shrink-0 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>비우기</span>
        </button>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          title="전체 기능 및 단축키 사용 설명서 보기"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-violet-950/80 hover:bg-violet-600 border border-violet-400/50 text-xs font-bold text-violet-200 hover:text-white whitespace-nowrap shrink-0 transition"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>설명서</span>
        </button>
      </div>

      <HelpGuideModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </header>
  );
};
