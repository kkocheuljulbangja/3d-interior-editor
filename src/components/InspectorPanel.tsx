import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Trash2,
  Plus,
  Wand2,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Sun,
  Moon,
  Palette,
  RotateCw,
  FlipHorizontal2,
  Copy,
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import { polygonAreaSqm, wallAngleDeg, wallLengthMm } from '../utils/geometry';
import { ALL_OPENING_PRESETS, getPresetForOpening } from '../data/openingCatalog';
import {
  FLOOR_MATERIALS,
  LIGHTING_PRESETS,
  WALL_MATERIALS,
} from '../data/materialCatalog';
import {
  FURNITURE_COLORS,
  FURNITURE_MATERIALS,
  LIGHT_KELVIN_SWATCHES,
  getFurnitureMinElevationMm,
  isFurnitureResizable,
  isLightFixture,
} from '../data/furnitureCatalog';
import { evaluateFurnitureClearance } from '../utils/clearance';
import type { FurnitureItem, OpeningStyle } from '../types/floorplan';

export const InspectorPanel: React.FC = () => {
  const {
    project,
    selection,
    underlay,
    ai,
    lightingPreset,
    lightingIntensity,
    nightMoodMode,
    focalLengthMm,
    showCameraIn2D,
    liveCameraPose,
    setSelection,
    updateWall,
    updateWallLength,
    rescaleEntireProjectByWall,
    deleteWall,
    addOpening,
    updateOpening,
    deleteOpening,
    updateRoom,
    deleteRoom,
    setUnderlayOpacity,
    toggleUnderlayVisible,
    clearUnderlayImage,
    setAiQuestionAnswer,
    analyzeFloorPlanImage,
    clearAiError,
    setLightingPreset,
    setLightingIntensity,
    toggleNightMoodMode,
    setFocalLengthMm,
    toggleShowCameraIn2D,
    setManualCameraPose,
    updateFurniture,
    rotateFurniture,
    toggleFlipFurniture,
    duplicateFurniture,
    deleteFurniture,
    rightSidebarOpen,
    setRightSidebarOpen,
  } = useFloorPlanStore();

  const [materialHint, setMaterialHint] = useState<string | null>(null);

  const selectedWall =
    selection?.type === 'wall'
      ? project.walls.find((w) => w.id === selection.id)
      : selection?.type === 'opening'
        ? project.walls.find((w) => w.id === selection.wallId)
        : null;

  const selectedWallSide: 'front' | 'back' | 'both' =
    selection?.type === 'wall' ? selection.side ?? 'both' : 'both';

  const selectedOpening =
    selection?.type === 'opening' && selectedWall
      ? selectedWall.openings.find((o) => o.id === selection.openingId)
      : null;

  const selectedRoom =
    selection?.type === 'room'
      ? project.rooms.find((r) => r.id === selection.id)
      : null;

  const selectedFurniture =
    selection?.type === 'furniture'
      ? project.furniture.find((f) => f.id === selection.id)
      : null;

  const furnitureCheck = selectedFurniture
    ? evaluateFurnitureClearance(selectedFurniture, project.walls, project.furniture)
    : null;

  // 발코니·욕실·현관·거실·주방·드레스룸·확장부 등을 제외하고 실제 '방 공간(침실·서재)'만 집계
  const bedroomRooms = project.rooms.filter((r) => {
    const n = r.name.replace(/\s+/g, '');
    if (/(발코니|베란다|욕실|화장실|현관|거실|주방|부엌|복도|다용도|세탁|드레스|팬트리|확장|창고)/.test(n)) {
      return false;
    }
    return /(안방|침실|방\d*|서재|작은방|큰방|아이방|알파룸|게스트|룸)/.test(n);
  });
  const bedroomCount = bedroomRooms.length;
  const bedroomNamesTitle =
    bedroomCount > 0
      ? `방공간 ${bedroomCount}개 (${bedroomRooms.map((r) => r.name.replace(/\s*\(추정\)/g, '')).join(', ')}) / 전체 구획 ${project.rooms.length}개`
      : `전체 구획 ${project.rooms.length}개 (거실·주방·욕실 등 포함)`;

  if (!rightSidebarOpen) {
    return (
      <aside className="w-9 bg-slate-900 border-l border-slate-800 flex flex-col items-center py-2.5 gap-3 shrink-0 select-none">
        <button
          type="button"
          onClick={() => setRightSidebarOpen(true)}
          title="속성·마감재·카메라 패널 펼치기"
          className="p-1.5 rounded-md bg-slate-800 hover:bg-violet-600 text-slate-200"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <SlidersHorizontal className="w-4 h-4 text-amber-300" />
        <span className="text-[10px] text-slate-400 [writing-mode:vertical-rl]">
          속성 · 카메라
        </span>
      </aside>
    );
  }

  return (
    <aside className="w-64 2xl:w-72 bg-slate-900 border-l border-slate-800 flex flex-col shrink-0 overflow-y-auto">
      <div className="p-2.5 border-b border-slate-800 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-bold text-slate-200 tracking-wide">속성 및 치수 입력</h2>
          <p
            className="text-[11px] text-slate-400 mt-0.5"
            title={bedroomNamesTitle}
          >
            벽 {project.walls.length}개 · 방공간 {bedroomCount}개(추정) · 가구 {project.furniture.length}개
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRightSidebarOpen(false)}
          title="우측 속성 패널 접기 (FHD·태블릿 넓은 화면용)"
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 space-y-4 flex-1">
        {/* AI 자동 3D 변환 상태 & 추정 치수 질문 카드 */}
        <section className="bg-gradient-to-b from-violet-950/60 to-slate-950/80 border border-violet-500/35 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
              <Wand2 className="w-3.5 h-3.5 text-fuchsia-400" />
              AI 도면 자동 3D 변환
            </span>
            {ai.serverHasApiKey === true && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-300">
                <CheckCircle2 className="w-3 h-3" /> 준비됨
              </span>
            )}
            {ai.serverHasApiKey === false && (
              <span className="flex items-center gap-1 text-[10px] text-amber-300">
                <AlertCircle className="w-3 h-3" /> 키 필요
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            평면도 이미지를 화면에 끌어다 놓거나 상단 <b>AI 도면 자동 3D</b> 버튼을 누르면 벽·방·창문을 읽어 바로 3D로 세워줘.
          </p>

          {ai.serverHasApiKey === false && (
            <div className="bg-amber-950/50 border border-amber-500/40 rounded p-2 text-[11px] text-amber-200 leading-relaxed">
              <b>API 키 1줄 설정 필요:</b> 폴더 안의 <code className="bg-slate-900 px-1 rounded">.env</code> 파일에{' '}
              <code className="bg-slate-900 px-1 rounded">GEMINI_API_KEY=키값</code>을 넣으면 바로 자동 변환이 작동해!
            </div>
          )}

          {ai.error && (
            <div className="bg-rose-950/60 border border-rose-500/50 rounded p-2 text-[11px] text-rose-200 space-y-1">
              <div>{ai.error}</div>
              <button
                type="button"
                onClick={clearAiError}
                className="text-[10px] underline text-rose-300 hover:text-white"
              >
                닫기
              </button>
            </div>
          )}

          {ai.summary && (
            <div className="bg-emerald-950/40 border border-emerald-500/30 rounded p-2 text-[11px] text-emerald-200">
              {ai.summary}
            </div>
          )}

          {ai.questions.length > 0 && (
            <div className="space-y-2 pt-1 border-t border-violet-500/25">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                <HelpCircle className="w-3.5 h-3.5" />
                확인이 필요한 추정 치수 ({ai.questions.length})
              </div>
              {ai.questions.map((q) => (
                <div key={q.id} className="bg-slate-900/90 border border-slate-800 rounded p-2 space-y-1.5">
                  <div className="text-[11px] text-slate-200 leading-snug">{q.question}</div>
                  {q.estimatedText && (
                    <div className="text-[10px] text-slate-400">현재 추정: {q.estimatedText}</div>
                  )}
                  <input
                    type="text"
                    value={q.answer}
                    onChange={(e) => setAiQuestionAnswer(q.id, e.target.value)}
                    placeholder="실제 치수 입력 (모르면 비워둬도 돼)"
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-white focus:border-violet-400 focus:outline-none"
                  />
                </div>
              ))}
              {ai.lastImage && (
                <button
                  type="button"
                  disabled={ai.isAnalyzing}
                  onClick={() =>
                    ai.lastImage &&
                    void analyzeFloorPlanImage(ai.lastImage, { includeAnswers: true })
                  }
                  className="w-full py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white disabled:opacity-50"
                >
                  {ai.isAnalyzing ? '3D 다시 맞추는 중...' : '입력한 치수로 3D 다시 맞추기'}
                </button>
              )}
            </div>
          )}
        </section>

        {/* ★ 카메라 렌즈(12mm·16mm 광각~50mm) & 카메라/타겟 위치 정밀 설정 */}
        <section className="bg-slate-950/75 border border-sky-500/35 rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <Camera className="w-3.5 h-3.5" />
              카메라 · 광각 렌즈 설정
            </span>
            <button
              type="button"
              onClick={toggleShowCameraIn2D}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                showCameraIn2D
                  ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              title="2D 평면도에 카메라와 타겟 드래그 아이콘 표시"
            >
              2D 카메라 {showCameraIn2D ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* 렌즈 초점거리 (풀프레임 환산 12mm ~ 50mm) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>렌즈 초점거리</span>
              <span className="font-mono font-bold text-sky-300">
                {focalLengthMm}mm{' '}
                <span className="text-[10px] text-slate-400 font-normal">
                  ({focalLengthMm <= 16 ? '초광각' : focalLengthMm <= 24 ? '광각' : '표준'})
                </span>
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[12, 16, 24, 35, 50].map((mm) => (
                <button
                  key={mm}
                  type="button"
                  onClick={() => setFocalLengthMm(mm)}
                  className={`py-1 rounded text-[10px] font-mono font-bold border transition ${
                    focalLengthMm === mm
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {mm}mm
                </button>
              ))}
            </div>
            <input
              type="range"
              min={12}
              max={50}
              step={1}
              value={focalLengthMm}
              onChange={(e) => setFocalLengthMm(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>

          {/* 카메라 위치 (X, Y, 높이 Z mm) */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="font-semibold text-sky-200">카메라 위치 (mm)</span>
              <div className="flex gap-1">
                {[
                  { label: '앉은눈', z: 1100 },
                  { label: '눈높이', z: 1600 },
                  { label: '높게', z: 2050 },
                ].map((p) => (
                  <button
                    key={p.z}
                    type="button"
                    onClick={() => setManualCameraPose({ position: { z: p.z } }, true)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-sky-700/50 border border-slate-700 text-[9px] text-slate-300 hover:text-white"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block">X</span>
                <input
                  type="number"
                  step={100}
                  value={liveCameraPose.position.x}
                  onChange={(e) =>
                    setManualCameraPose({ position: { x: Number(e.target.value) || 0 } }, true)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block">Y</span>
                <input
                  type="number"
                  step={100}
                  value={liveCameraPose.position.y}
                  onChange={(e) =>
                    setManualCameraPose({ position: { y: Number(e.target.value) || 0 } }, true)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block">높이 Z</span>
                <input
                  type="number"
                  step={50}
                  min={200}
                  max={25000}
                  value={liveCameraPose.position.z}
                  onChange={(e) =>
                    setManualCameraPose({ position: { z: Number(e.target.value) || 1600 } }, true)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-sky-300"
                />
              </label>
            </div>
          </div>

          {/* 타겟(바라보는 지점) 위치 (X, Y, 높이 Z mm) */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="font-semibold text-amber-200">타겟(바라보는 곳) (mm)</span>
              <span className="text-[9px] text-slate-400">2D에서 드래그 가능</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block">X</span>
                <input
                  type="number"
                  step={100}
                  value={liveCameraPose.target.x}
                  onChange={(e) =>
                    setManualCameraPose({ target: { x: Number(e.target.value) || 0 } }, true)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block">Y</span>
                <input
                  type="number"
                  step={100}
                  value={liveCameraPose.target.y}
                  onChange={(e) =>
                    setManualCameraPose({ target: { y: Number(e.target.value) || 0 } }, true)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-slate-400 block">높이 Z</span>
                <input
                  type="number"
                  step={50}
                  min={0}
                  max={10000}
                  value={liveCameraPose.target.z}
                  onChange={(e) =>
                    setManualCameraPose({ target: { z: Number(e.target.value) || 1400 } }, true)
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-amber-300"
                />
              </label>
            </div>
          </div>
        </section>

        {/* ★ 2단계: 마감재(벽면 개별 벽지 · 공간별 바닥재) & 조명 시뮬레이터 */}
        <section className="bg-slate-950/75 border border-slate-800 rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Palette className="w-3.5 h-3.5" />
              마감재 · 조명 시뮬레이터
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-950/80 border border-violet-500/40 text-violet-200">
              개별 적용 모드
            </span>
          </div>

          {materialHint && (
            <div className="bg-amber-950/60 border border-amber-500/40 rounded px-2 py-1.5 text-[11px] text-amber-200 flex items-center justify-between gap-2">
              <span>{materialHint}</span>
              <button
                type="button"
                onClick={() => setMaterialHint(null)}
                className="text-[10px] underline shrink-0"
              >
                닫기
              </button>
            </div>
          )}

          {/* 조명 색온도 & 밝기 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Sun className="w-3 h-3 text-amber-300" /> 조명 색온도
              </span>
              <span className="font-mono text-slate-300">
                밝기 {Math.round(lightingIntensity * 100)}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {LIGHTING_PRESETS.map((lp) => (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => setLightingPreset(lp.id)}
                  className={`py-1 rounded text-[11px] font-semibold border transition ${
                    lightingPreset === lp.id
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lp.label}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0.5}
              max={1.4}
              step={0.05}
              value={lightingIntensity}
              onChange={(e) => setLightingIntensity(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
            <button
              type="button"
              onClick={toggleNightMoodMode}
              className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md border text-[11px] font-bold transition ${
                nightMoodMode
                  ? 'bg-indigo-600 border-indigo-300 text-white shadow'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-200'
              }`}
              title="전체 기본 빛을 낮추고 내가 설치한 다운라이트·T5 간접조명의 실제 야간 분위기를 미리 봐!"
            >
              <Moon className="w-3.5 h-3.5" />
              {nightMoodMode ? '🌙 야간 무드 모드 켜짐 (간접조명 강조)' : '🌙 야간 무드 모드 (설치 조명 느낌 보기)'}
            </button>
          </div>

          {/* 벽면별 개별 벽지 팔레트 (앞면 / 뒷면 / 양면) */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-slate-300 flex items-center justify-between">
              <span className="font-semibold">벽면 벽지 교체</span>
              <span className="text-[10px] text-violet-300">
                {selectedWall
                  ? selectedWallSide === 'front'
                    ? '선택된 벽 · 앞면만'
                    : selectedWallSide === 'back'
                      ? '선택된 벽 · 뒷면만'
                      : '선택된 벽 · 양면'
                  : '3D/2D에서 벽면 클릭'}
              </span>
            </div>

            {selectedWall && (
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'front', label: '앞면만' },
                    { id: 'back', label: '뒷면만' },
                    { id: 'both', label: '양면' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setSelection({ type: 'wall', id: selectedWall.id, side: opt.id })
                    }
                    className={`py-0.5 rounded text-[10px] font-semibold border transition ${
                      selectedWallSide === opt.id
                        ? 'bg-violet-600 border-violet-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              {WALL_MATERIALS.map((wm) => {
                const currentWallMatId = selectedWall
                  ? selectedWallSide === 'front'
                    ? selectedWall.materialIdFront ?? selectedWall.materialId
                    : selectedWallSide === 'back'
                      ? selectedWall.materialIdBack ?? selectedWall.materialId
                      : selectedWall.materialId
                  : null;
                const isCurrent = currentWallMatId === wm.id;
                return (
                  <button
                    key={wm.id}
                    type="button"
                    onClick={() => {
                      if (!selectedWall) {
                        setMaterialHint('먼저 3D나 2D 화면에서 벽지를 바꿀 벽면을 클릭해 줘!');
                        return;
                      }
                      setMaterialHint(null);
                      if (selectedWallSide === 'front') {
                        updateWall(selectedWall.id, { materialIdFront: wm.id });
                      } else if (selectedWallSide === 'back') {
                        updateWall(selectedWall.id, { materialIdBack: wm.id });
                      } else {
                        updateWall(selectedWall.id, {
                          materialId: wm.id,
                          materialIdFront: wm.id,
                          materialIdBack: wm.id,
                        });
                      }
                    }}
                    className={`flex items-center gap-1.5 px-1.5 py-1 rounded border text-[10px] transition ${
                      isCurrent
                        ? 'border-violet-400 bg-violet-950/60 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm border border-slate-500 shrink-0"
                      style={{ backgroundColor: wm.color }}
                    />
                    <span className="truncate">{wm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 공간(방)별 개별 바닥재 팔레트 */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-slate-300 flex items-center justify-between">
              <span className="font-semibold">공간별 바닥재 교체</span>
              <span className="text-[10px] text-emerald-300">
                {selectedRoom
                  ? `${selectedRoom.name.replace(/\s*\(추정\)/g, '')}만 적용`
                  : '바꿀 방 바닥 클릭'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FLOOR_MATERIALS.map((fm) => {
                const isCurrent = selectedRoom?.floorMaterialId === fm.id;
                return (
                  <button
                    key={fm.id}
                    type="button"
                    onClick={() => {
                      if (!selectedRoom) {
                        setMaterialHint('먼저 3D나 2D 화면에서 바닥재를 바꿀 방 바닥을 클릭해 줘!');
                        return;
                      }
                      setMaterialHint(null);
                      updateRoom(selectedRoom.id, { floorMaterialId: fm.id });
                    }}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[10px] transition ${
                      isCurrent
                        ? 'border-emerald-400 bg-emerald-950/50 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-slate-500 shrink-0"
                      style={{ backgroundColor: fm.baseColor }}
                    />
                    <span className="truncate">{fm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 밑그림 이미지 설정 */}
        {underlay.dataUrl && (
          <section className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-sky-300">도면 밑그림 설정</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleUnderlayVisible}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300"
                  title={underlay.visible ? '밑그림 숨기기' : '밑그림 보이기'}
                >
                  {underlay.visible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={clearUnderlayImage}
                  className="p-1 rounded hover:bg-rose-900/50 text-slate-400 hover:text-rose-300"
                  title="밑그림 제거"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>투명도</span>
                <span>{Math.round(underlay.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={underlay.opacity}
                onChange={(e) => setUnderlayOpacity(Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>
            <div className="text-[11px] text-slate-400">
              축척 비율: <span className="font-mono text-slate-200">{underlay.pixelsPerMm.toFixed(4)}</span> px/mm
            </div>
          </section>
        )}

        {/* 선택된 가구 편집 */}
        {selectedFurniture && (
          <section className="bg-slate-950/80 border border-sky-500/50 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-300">선택된 가구</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => duplicateFurniture(selectedFurniture.id)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600/25 hover:bg-emerald-600/45 border border-emerald-500/40 text-[11px] font-semibold text-emerald-200 transition"
                  title="같은 가구·조명 복제 (단축키: Ctrl+C 복사 / Ctrl+V 연속 붙여넣기 / Ctrl+D 바로 복제)"
                >
                  <Copy className="w-3 h-3" /> 복제 (Ctrl+D)
                </button>
                <button
                  type="button"
                  onClick={() => deleteFurniture(selectedFurniture.id)}
                  className="flex items-center gap-0.5 text-[11px] text-rose-400 hover:text-rose-200"
                >
                  <Trash2 className="w-3 h-3" /> 삭제
                </button>
              </div>
            </div>

            {/* 방문 간섭 경고 및 동선 남은 거리 */}
            {furnitureCheck && (
              <div className="space-y-1.5">
                {furnitureCheck.doorConflict && (
                  <div className="flex items-start gap-1.5 bg-rose-950/70 border border-rose-500/60 rounded p-2 text-[11px] text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <b>방문 열림 간섭 경고!</b>
                      <div className="text-[10px] text-rose-300">
                        {furnitureCheck.conflictDoorLabels.join(', ')} 열림 반경과 겹쳐 있어.
                      </div>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <div className="bg-slate-900 border border-slate-800 rounded p-1.5">
                    <div className="text-slate-400">가장 가까운 벽</div>
                    <div className="font-mono font-bold text-sky-300">
                      {furnitureCheck.nearestWallGuide
                        ? `${furnitureCheck.nearestWallGuide.distanceMm}mm`
                        : '-'}
                    </div>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded p-1.5">
                    <div className="text-slate-400">인접 가구 통로</div>
                    <div
                      className={`font-mono font-bold ${
                        furnitureCheck.nearestFurnitureGuide &&
                        furnitureCheck.nearestFurnitureGuide.distanceMm < 600
                          ? 'text-amber-400'
                          : 'text-emerald-300'
                      }`}
                    >
                      {furnitureCheck.nearestFurnitureGuide
                        ? `${furnitureCheck.nearestFurnitureGuide.distanceMm}mm`
                        : '-'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <label className="space-y-1 block">
              <span className="text-[11px] text-slate-400 block">가구 이름</span>
              <input
                type="text"
                value={selectedFurniture.name}
                onChange={(e) => updateFurniture(selectedFurniture.id, { name: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
            </label>

            {/* 가로/세로/높이 mm + 벽부착 바닥 높이(mm) */}
            {isFurnitureResizable(selectedFurniture.category) ? (
              <div className="grid grid-cols-3 gap-1.5">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 block">가로(mm)</span>
                  <input
                    type="number"
                    step={50}
                    min={100}
                    value={selectedFurniture.dimensionsMm.width}
                    onChange={(e) =>
                      updateFurniture(selectedFurniture.id, {
                        dimensionsMm: {
                          ...selectedFurniture.dimensionsMm,
                          width: Math.max(100, Number(e.target.value) || 500),
                        },
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-mono text-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 block">세로(mm)</span>
                  <input
                    type="number"
                    step={50}
                    min={40}
                    value={selectedFurniture.dimensionsMm.depth}
                    onChange={(e) =>
                      updateFurniture(selectedFurniture.id, {
                        dimensionsMm: {
                          ...selectedFurniture.dimensionsMm,
                          depth: Math.max(40, Number(e.target.value) || 500),
                        },
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-mono text-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 block">높이(mm)</span>
                  <input
                    type="number"
                    step={50}
                    min={100}
                    value={selectedFurniture.dimensionsMm.height}
                    onChange={(e) =>
                      updateFurniture(selectedFurniture.id, {
                        dimensionsMm: {
                          ...selectedFurniture.dimensionsMm,
                          height: Math.max(100, Number(e.target.value) || 500),
                        },
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-[11px] font-mono text-white"
                  />
                </label>
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 bg-slate-900/80 border border-slate-800 rounded px-2 py-1.5">
                표준 고정 크기 ({selectedFurniture.dimensionsMm.width}×
                {selectedFurniture.dimensionsMm.depth}×{selectedFurniture.dimensionsMm.height}mm)
              </div>
            )}

            <label className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                바닥에서 띄운 높이
                {getFurnitureMinElevationMm(selectedFurniture.category) > 0 && (
                  <b className="text-amber-300 ml-1">(상단 전용)</b>
                )}
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={50}
                  min={getFurnitureMinElevationMm(selectedFurniture.category)}
                  max={2200}
                  value={selectedFurniture.position.z}
                  onChange={(e) => {
                    const minZ = getFurnitureMinElevationMm(selectedFurniture.category);
                    updateFurniture(selectedFurniture.id, {
                      position: {
                        ...selectedFurniture.position,
                        z: Math.max(minZ, Math.min(2200, Number(e.target.value) || minZ)),
                      },
                    });
                  }}
                  className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-right text-white"
                />
                <span>mm</span>
              </div>
            </label>

            {/* 회전 (15도 / 90도 단위) & 좌우 반전 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <RotateCw className="w-3 h-3" /> 회전 · 반전
                </span>
                <span className="font-mono text-white">
                  {selectedFurniture.rotationDeg}°{selectedFurniture.flippedX ? ' (반전됨)' : ''}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[-90, -15, 15, 90].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => rotateFurniture(selectedFurniture.id, deg)}
                    className="py-1 rounded bg-slate-900 hover:bg-violet-600/40 border border-slate-700 text-[11px] font-mono text-slate-200"
                  >
                    {deg > 0 ? `+${deg}°` : `${deg}°`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => toggleFlipFurniture(selectedFurniture.id)}
                className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded border text-[11px] font-semibold transition ${
                  selectedFurniture.flippedX
                    ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                좌우 반전 {selectedFurniture.category === 'sofa_l' ? '(L자 카우치 방향)' : ''}
              </button>
            </div>

            {/* 조명 기구 전용: 색온도(3000K/4000K/6000K) & 밝기 조절 */}
            {isLightFixture(selectedFurniture.category) && (
              <div className="bg-amber-950/35 border border-amber-500/40 rounded-lg p-2 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-amber-200 font-semibold">
                  <span>💡 개별 조명 색온도 · 밝기</span>
                  <span className="font-mono">
                    {Math.round((selectedFurniture.lightIntensity ?? 1.4) * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {LIGHT_KELVIN_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => updateFurniture(selectedFurniture.id, { color: sw.hex })}
                      className={`py-1 rounded text-[10px] font-semibold border transition ${
                        selectedFurniture.color === sw.hex
                          ? 'bg-amber-500/30 border-amber-300 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {sw.label.split(' ')[1]}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={3.0}
                  step={0.1}
                  value={selectedFurniture.lightIntensity ?? 1.4}
                  onChange={(e) =>
                    updateFurniture(selectedFurniture.id, {
                      lightIntensity: Number(e.target.value),
                    })
                  }
                  className="w-full accent-amber-400"
                />
              </div>
            )}

            {/* 색상 & 재질 */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-slate-400 block">색상</span>
              <div className="flex flex-wrap gap-1.5">
                {FURNITURE_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => updateFurniture(selectedFurniture.id, { color: c.hex })}
                    className={`w-5 h-5 rounded-full border-2 transition ${
                      selectedFurniture.color === c.hex
                        ? 'border-sky-400 scale-110'
                        : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 block">재질</span>
              <div className="grid grid-cols-5 gap-1">
                {FURNITURE_MATERIALS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateFurniture(selectedFurniture.id, {
                        material: m.id as FurnitureItem['material'],
                      })
                    }
                    className={`py-1 rounded text-[10px] border ${
                      selectedFurniture.material === m.id
                        ? 'bg-sky-600/30 border-sky-400 text-white font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 선택된 벽 편집 */}
        {selectedWall && (
          <section className="bg-slate-950/70 border border-violet-500/40 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-violet-300">선택된 벽</span>
              <button
                type="button"
                onClick={() => deleteWall(selectedWall.id)}
                className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" /> 삭제
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400 block">벽 길이 (mm)</span>
                <input
                  type="number"
                  step={50}
                  min={100}
                  value={wallLengthMm(selectedWall)}
                  onChange={(e) => updateWallLength(selectedWall.id, Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-white focus:border-violet-500 focus:outline-none"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400 block">벽 두께 (mm)</span>
                <input
                  type="number"
                  step={10}
                  min={50}
                  max={500}
                  value={selectedWall.thicknessMm}
                  onChange={(e) =>
                    updateWall(selectedWall.id, { thicknessMm: Number(e.target.value) || 150 })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-white focus:border-violet-500 focus:outline-none"
                />
              </label>
            </div>

            <div className="text-[11px] text-slate-400 flex justify-between">
              <span>각도: {wallAngleDeg(selectedWall)}°</span>
              <span>
                ({selectedWall.start.x}, {selectedWall.start.y}) → ({selectedWall.end.x},{' '}
                {selectedWall.end.y})
              </span>
            </div>

            {/* ★ 이 벽의 실제 길이를 기준으로 집 전체 축척 1:1 원클릭 보정 */}
            <button
              type="button"
              onClick={() => {
                const cur = wallLengthMm(selectedWall);
                const input = prompt(
                  `이 벽의 실제 길이(mm)를 입력하면 집 전체 도면 비율이 1:1로 자동 보정돼!\n(현재: ${cur}mm)`,
                  String(cur)
                );
                if (!input) return;
                const val = Number(input.replace(/[^0-9.]/g, ''));
                if (!Number.isFinite(val) || val < 300) {
                  alert('300mm 이상의 숫자를 입력해 줘.');
                  return;
                }
                rescaleEntireProjectByWall(selectedWall.id, val);
              }}
              className="w-full py-1.5 rounded-md bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-[11px] font-semibold text-amber-200 transition"
            >
              📏 이 벽 기준으로 전체 도면 치수 맞추기
            </button>

            {/* 이 벽 위의 개구부(문/창문) 목록 */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-300">
                  문·창문 ({selectedWall.openings.length})
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      addOpening(selectedWall.id, 'door', Math.round(wallLengthMm(selectedWall) / 2))
                    }
                    className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600/20 text-emerald-300 text-[10px] hover:bg-emerald-600/30"
                  >
                    <Plus className="w-3 h-3" /> 문
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addOpening(
                        selectedWall.id,
                        'window',
                        Math.round(wallLengthMm(selectedWall) / 2)
                      )
                    }
                    className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-600/20 text-sky-300 text-[10px] hover:bg-sky-600/30"
                  >
                    <Plus className="w-3 h-3" /> 창문
                  </button>
                </div>
              </div>

              {selectedWall.openings.map((op) => {
                const isOpSel = selectedOpening?.id === op.id;
                const preset = getPresetForOpening(op.type, op.style);
                return (
                  <div
                    key={op.id}
                    onClick={() =>
                      setSelection({ type: 'opening', wallId: selectedWall.id, openingId: op.id })
                    }
                    className={`p-2 rounded border text-xs space-y-2 cursor-pointer ${
                      isOpSel
                        ? 'bg-slate-900 border-pink-500/60'
                        : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <select
                        value={preset.style}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const nextStyle = e.target.value as OpeningStyle;
                          const nextPreset = ALL_OPENING_PRESETS.find((p) => p.style === nextStyle);
                          if (!nextPreset) return;
                          updateOpening(selectedWall.id, op.id, {
                            type: nextPreset.baseType,
                            style: nextPreset.style,
                            heightMm: nextPreset.defaultHeightMm,
                            sillHeightMm: nextPreset.defaultSillHeightMm,
                          });
                        }}
                        className="flex-1 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-semibold text-slate-100 focus:border-violet-400 focus:outline-none"
                      >
                        {ALL_OPENING_PRESETS.map((p) => (
                          <option key={p.style} value={p.style}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteOpening(selectedWall.id, op.id);
                        }}
                        title="이 문/창문 삭제"
                        className="p-1 rounded hover:bg-rose-900/50 text-rose-400 hover:text-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 block">시작점 거리</span>
                        <input
                          type="number"
                          step={50}
                          value={op.offsetMm}
                          onChange={(e) =>
                            updateOpening(selectedWall.id, op.id, {
                              offsetMm: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 block">폭 (mm)</span>
                        <input
                          type="number"
                          step={50}
                          value={op.widthMm}
                          onChange={(e) =>
                            updateOpening(selectedWall.id, op.id, {
                              widthMm: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 block">높이 (mm)</span>
                        <input
                          type="number"
                          step={50}
                          value={op.heightMm}
                          onChange={(e) =>
                            updateOpening(selectedWall.id, op.id, {
                              heightMm: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-slate-400 block">창틀 하단</span>
                        <input
                          type="number"
                          step={50}
                          value={op.sillHeightMm}
                          onChange={(e) =>
                            updateOpening(selectedWall.id, op.id, {
                              sillHeightMm: Number(e.target.value),
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] font-mono text-white"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 선택된 방 편집 */}
        {selectedRoom && (
          <section className="bg-slate-950/70 border border-emerald-500/40 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300">선택된 방</span>
              <button
                type="button"
                onClick={() => deleteRoom(selectedRoom.id)}
                className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" /> 삭제
              </button>
            </div>

            <label className="space-y-1 block">
              <span className="text-[11px] text-slate-400 block">방 이름</span>
              <input
                type="text"
                value={selectedRoom.name}
                onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>

            <div className="text-xs text-slate-300 bg-slate-900 rounded p-2 flex justify-between">
              <span>면적</span>
              <span className="font-mono text-emerald-300">
                {polygonAreaSqm(selectedRoom.polygon).toFixed(2)}㎡ (
                {(polygonAreaSqm(selectedRoom.polygon) / 3.305785).toFixed(1)}평)
              </span>
            </div>
          </section>
        )}

        {/* 아무것도 선택되지 않았을 때 안내 */}
        {!selectedWall && !selectedRoom && !selectedFurniture && (
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3 text-xs text-slate-400 space-y-2 leading-relaxed">
            <div className="font-semibold text-slate-200">1단계 빠른 사용법</div>
            <ul className="list-disc pl-4 space-y-1 text-[11px]">
              <li>
                <b>도면 이미지</b>를 올린 뒤 <b>축척 보정</b>으로 두 점을 찍고 실제 길이(예: 4800mm)를 입력해 비율을 맞춰.
              </li>
              <li>
                <b>벽 그리기</b>에서 직각 스냅을 끄거나 <kbd className="px-1 bg-slate-800 rounded">Shift</kbd>를 누르면 사선 외벽도 자유롭게 그릴 수 있어.
              </li>
              <li>
                벽이나 방을 클릭하면 여기서 치수(mm)와 문·창문을 정확하게 숫자로 고칠 수 있어.
              </li>
              <li>
                상단 <b>JSON 저장 / 불러오기</b>로 언제든 작업 상태를 파일로 보관하고 복원할 수 있어.
              </li>
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
};
