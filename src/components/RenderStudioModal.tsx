import React, { useEffect, useState } from 'react';
import {
  Camera,
  Download,
  Loader2,
  Sparkles,
  X,
  Lock,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import type { RenderQuality } from '../types/floorplan';

const STYLE_PRESETS = [
  '화이트 우드 모던 미니멀, 따뜻한 자연채광과 매립 LED 조명',
  '고급 호텔식 인테리어, 간접조명과 차분한 베이지 톤',
  '북유럽 내추럴 스타일, 밝은 햇살과 포근한 패브릭 질감',
  '세련된 모던 그레이 & 월넛, 고급 포세린 타일 질감',
];

export const RenderStudioModal: React.FC = () => {
  const {
    renderStudioOpen,
    pendingSnapshotUrl,
    isRenderingPhotoreal,
    renderError,
    renderHistory,
    activeRenderId,
    cameraMode,
    ai,
    closeRenderStudio,
    setActiveRenderId,
    runPhotorealRender,
  } = useFloorPlanStore();

  const [styleMemo, setStyleMemo] = useState(STYLE_PRESETS[0]);
  const [renderQuality, setRenderQuality] = useState<RenderQuality>('draft');
  const [pin, setPin] = useState('');
  const [splitPercent, setSplitPercent] = useState(50);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [compareMode, setCompareMode] = useState<'split' | 'rendered_only'>('split');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanningImg, setIsPanningImg] = useState(false);
  const [panStart, setPanStart] = useState({ mx: 0, my: 0, px: 0, py: 0 });

  const resetImgView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!renderStudioOpen) {
      setIsFullscreen(false);
      resetImgView();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else closeRenderStudio();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [renderStudioOpen, isFullscreen, closeRenderStudio]);

  if (!renderStudioOpen) return null;

  const activeItem =
    renderHistory.find((r) => r.id === activeRenderId) ?? renderHistory[0] ?? null;

  const showingRendered =
    activeItem && activeItem.originalSnapshotUrl === pendingSnapshotUrl
      ? activeItem
      : activeItem && !pendingSnapshotUrl
        ? activeItem
        : activeItem && activeRenderId === activeItem.id
          ? activeItem
          : null;

  const handleDownload = (dataUrl: string, name: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${name}.png`;
    a.click();
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-4'
      }`}
    >
      <div
        className={`bg-slate-900 border-slate-700 shadow-2xl flex flex-col overflow-hidden transition-all ${
          isFullscreen
            ? 'w-screen h-screen rounded-none border-0'
            : 'w-full max-w-5xl max-h-[92vh] rounded-2xl border'
        }`}
      >
        {/* 상단 헤더 */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-600 to-violet-600 flex items-center justify-center text-white shadow shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                AI 사진급 실사 렌더링 & 전후 비교 스튜디오
              </h2>
              {!isFullscreen && (
                <p className="text-[11px] text-slate-400 truncate">
                  3D 구도와 배치한 가구·마감재를 그대로 유지한 채 실사 인테리어 사진으로 변환해 줘
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* 실사 결과 있을 때: 실사만 보기 / 전후 비교 전환 */}
            {showingRendered && (
              <div className="flex rounded-lg overflow-hidden border border-slate-700 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCompareMode('split')}
                  className={`flex items-center gap-1 px-2.5 py-1 font-semibold transition ${
                    compareMode === 'split'
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" /> 전후 비교
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode('rendered_only')}
                  className={`flex items-center gap-1 px-2.5 py-1 font-semibold transition ${
                    compareMode === 'rendered_only'
                      ? 'bg-fuchsia-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" /> 실사만 보기
                </button>
              </div>
            )}

            {/* ★ 전체화면 감상 / 원래 크기로 원복 버튼 */}
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                isFullscreen
                  ? 'bg-amber-600 hover:bg-amber-500 border-amber-400 text-white'
                  : 'bg-slate-800 hover:bg-violet-600 border-slate-700 text-slate-100'
              }`}
              title={isFullscreen ? '원래 스튜디오 크기로 되돌리기 (ESC)' : '렌더링 결과 전체화면으로 감상하기'}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" /> 원래 크기로
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" /> 전체화면 감상
                </>
              )}
            </button>

            {!isFullscreen && (
              <span className="hidden md:inline-block px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] text-slate-300">
                남은 횟수:{' '}
                <b className="text-emerald-300 font-mono">
                  {ai.dailyRenderRemaining}/{ai.dailyRenderLimit}
                </b>
              </span>
            )}

            <button
              type="button"
              onClick={closeRenderStudio}
              title="스튜디오 닫기"
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 본문: 좌측 비교 뷰어 + 우측 프롬프트 컨트롤(전체화면 시 숨김) */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* 메인 뷰어 영역 */}
          <div className={`flex-1 bg-slate-950 flex flex-col gap-3 min-w-0 ${isFullscreen ? 'p-2' : 'p-4'}`}>
            <div
              className={`relative flex-1 min-h-[340px] rounded-xl overflow-hidden border border-slate-800 bg-black flex items-center justify-center select-none touch-none ${
                compareMode === 'rendered_only' && showingRendered
                  ? isPanningImg
                    ? 'cursor-grabbing'
                    : zoom > 1
                      ? 'cursor-grab'
                      : 'cursor-zoom-in'
                  : ''
              }`}
              onWheel={(e) => {
                if (compareMode !== 'rendered_only' || !showingRendered) return;
                e.preventDefault();
                const factor = e.deltaY < 0 ? 1.15 : 0.87;
                setZoom((z) => {
                  const next = Math.max(1, Math.min(4, Number((z * factor).toFixed(2))));
                  if (next === 1) setPan({ x: 0, y: 0 });
                  return next;
                });
              }}
              onPointerDown={(e) => {
                if (compareMode !== 'rendered_only' || !showingRendered || e.button !== 0) return;
                setIsPanningImg(true);
                setPanStart({ mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y });
              }}
              onPointerMove={(e) => {
                if (!isPanningImg) return;
                setPan({
                  x: panStart.px + (e.clientX - panStart.mx),
                  y: panStart.py + (e.clientY - panStart.my),
                });
              }}
              onPointerUp={() => setIsPanningImg(false)}
              onPointerCancel={() => setIsPanningImg(false)}
              onPointerLeave={() => setIsPanningImg(false)}
            >
              {showingRendered ? (
                <>
                  {/* 바탕: AI 실사 결과 이미지 (실사만 보기 모드 시 확대/축소 & 상하좌우 드래그 이동 지원) */}
                  <img
                    src={showingRendered.renderedImageUrl}
                    alt="AI 실사 렌더링 결과"
                    draggable={false}
                    style={
                      compareMode === 'rendered_only'
                        ? {
                            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                            transition: isPanningImg ? 'none' : 'transform 120ms ease-out',
                          }
                        : undefined
                    }
                    className="w-full h-full object-contain"
                  />

                  {/* 실사만 보기 확대/축소 컨트롤 */}
                  {compareMode === 'rendered_only' && (
                    <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 bg-slate-900/90 border border-slate-700 rounded-lg p-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.min(4, Number((z + 0.35).toFixed(2))))}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-200"
                        title="확대"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                      <span className="text-[11px] font-mono text-slate-300 px-1">
                        {Math.round(zoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => {
                            const next = Math.max(1, Number((z - 0.35).toFixed(2)));
                            if (next === 1) setPan({ x: 0, y: 0 });
                            return next;
                          })
                        }
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-200"
                        title="축소"
                      >
                        <ZoomOut className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={resetImgView}
                        className="p-1.5 rounded hover:bg-slate-800 text-sky-300"
                        title="원래 배율로"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* 전후 비교 모드일 때만 3D 원본 오버레이 + 슬라이더 표시 */}
                  {compareMode === 'split' && (
                    <>
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                      >
                        <img
                          src={showingRendered.originalSnapshotUrl}
                          alt="3D 원본 스냅샷"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.8)] pointer-events-none"
                        style={{ left: `${splitPercent}%` }}
                      >
                        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center">
                          <SlidersHorizontal className="w-4 h-4" />
                        </div>
                      </div>

                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700 text-xs font-bold text-slate-200 pointer-events-none">
                        3D 원본
                      </span>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-fuchsia-700/90 border border-fuchsia-400 text-xs font-bold text-white pointer-events-none">
                        ✨ AI 실사 결과
                      </span>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={splitPercent}
                        onChange={(e) => setSplitPercent(Number(e.target.value))}
                        aria-label="전후 비교 슬라이더"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                      />
                    </>
                  )}
                </>
              ) : pendingSnapshotUrl ? (
                <>
                  <img
                    src={pendingSnapshotUrl}
                    alt="캡처된 3D 스냅샷"
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700 text-xs font-bold text-sky-300">
                    캡처된 3D 구도 (렌더링 대기)
                  </span>
                </>
              ) : (
                <div className="text-sm text-slate-500">3D 화면을 먼저 캡처해 줘.</div>
              )}

              {isRenderingPhotoreal && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-20">
                  <Loader2 className="w-10 h-10 text-fuchsia-400 animate-spin" />
                  <div className="text-sm font-bold text-white">
                    AI가 사진급 실사 인테리어를 렌더링하는 중...
                  </div>
                  <div className="text-xs text-slate-300">
                    선택한 벽지·바닥재·조명과 3D 구도를 유지해서 10~20초 안에 완성돼!
                  </div>
                </div>
              )}
            </div>

            {/* 하단: 버전별 갤러리 */}
            {renderHistory.length > 0 && (
              <div className="space-y-1.5 px-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>생성된 실사 버전 갤러리 ({renderHistory.length}장)</span>
                  {showingRendered && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload(
                          showingRendered.renderedImageUrl,
                          `AI_인테리어_${showingRendered.quality === 'final' ? '16x9_FHD' : '테스트저화질'}_${showingRendered.createdAt.replace(/:/g, '')}`
                        )
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />{' '}
                      {showingRendered.quality === 'final' ? '16:9 Full HD 저장' : '저화질 PNG 저장'}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {renderHistory.map((item, idx) => {
                    const isSel = showingRendered?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveRenderId(item.id)}
                        className={`relative w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition ${
                          isSel
                            ? 'border-fuchsia-400 scale-[1.03]'
                            : 'border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={item.renderedImageUrl}
                          alt={`버전 ${renderHistory.length - idx}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-0.5 left-1 px-1 rounded bg-slate-950/85 text-[8px] font-bold text-amber-300">
                          {item.quality === 'final' ? 'FHD' : '저화질'}
                        </span>
                        <span className="absolute bottom-0.5 right-1 px-1 rounded bg-slate-950/80 text-[9px] font-mono text-white">
                          v{renderHistory.length - idx}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 우측 스타일 메모 & 렌더링 실행 패널 (전체화면 감상 시 자동 숨김) */}
          {!isFullscreen && (
            <div className="w-72 border-l border-slate-800 p-4 flex flex-col justify-between gap-4 bg-slate-900 overflow-y-auto shrink-0">
              <div className="space-y-4">
                <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-300 leading-relaxed">
                  {cameraMode === 'eye_level' ? (
                    <span>
                      📸 현재 <b className="text-emerald-300">눈높이(1600mm) 실내 시점</b>으로 찍혔어! 실제 아파트 방 안 사진처럼 실사 렌더링돼.
                    </span>
                  ) : (
                    <span>
                      🏠 현재 <b className="text-sky-300">조감도(위에서 본 시점)</b>야! 깔끔한 건축 카탈로그 투시도로 렌더링돼. 실제 방 안 사진을 원하면 3D에서 <b>눈높이(1600mm) + 천장 켜짐</b> 후 찍어 봐!
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    원하는 인테리어 스타일 메모
                  </label>
                  <textarea
                    rows={4}
                    value={styleMemo}
                    onChange={(e) => setStyleMemo(e.target.value)}
                    placeholder="예: 화이트 우드 미니멀, 따뜻한 간접조명, 리넨 커튼 느낌..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:border-fuchsia-400 focus:outline-none resize-none leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 block">
                    추천 스타일 원클릭 선택
                  </span>
                  <div className="space-y-1">
                    {STYLE_PRESETS.map((preset, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setStyleMemo(preset)}
                        className="w-full text-left px-2.5 py-1.5 rounded-md bg-slate-950/80 hover:bg-violet-950/60 border border-slate-800 hover:border-violet-500/50 text-[11px] text-slate-300 hover:text-white transition"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {ai.pinRequired && (
                  <div className="space-y-1">
                    <label className="flex items-center gap-1 text-xs font-semibold text-amber-300">
                      <Lock className="w-3.5 h-3.5" /> 접속 PIN 번호
                    </label>
                    <input
                      type="password"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="PIN 입력"
                      className="w-full bg-slate-950 border border-amber-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                )}

                {renderError && (
                  <div className="bg-rose-950/60 border border-rose-500/50 rounded-lg p-2.5 text-xs text-rose-200 leading-relaxed">
                    {renderError}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-3 border-t border-slate-800">
                {/* ★ 렌더링 품질 선택: 저화질 테스트(크레딧 최소화) vs 최종 16:9 Full HD */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300 block">
                    렌더링 해상도 · 품질 (16:9)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRenderQuality('draft')}
                      title="가벼운 Flash 엔진(512px)으로 빠르게 구도·분위기를 먼저 확인해 크레딧을 절약해"
                      className={`p-2 rounded-lg border text-left transition ${
                        renderQuality === 'draft'
                          ? 'bg-emerald-950/60 border-emerald-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-emerald-300">⚡ 테스트 저화질</div>
                      <div className="text-[9px] text-slate-400 mt-0.5">512px · Flash 절약</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenderQuality('final')}
                      title="상위 Pro 엔진(2K)으로 빛·그림자·마감재 질감을 전문가급 고화질로 렌더링해"
                      className={`p-2 rounded-lg border text-left transition ${
                        renderQuality === 'final'
                          ? 'bg-fuchsia-950/60 border-fuchsia-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-fuchsia-300">✨ 최종 Full HD</div>
                      <div className="text-[9px] text-slate-400 mt-0.5">2K · Pro 고화질</div>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isRenderingPhotoreal || !pendingSnapshotUrl}
                  onClick={() => void runPhotorealRender(styleMemo, renderQuality, pin)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold text-white shadow-lg flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                    renderQuality === 'final'
                      ? 'bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {isRenderingPhotoreal
                    ? '실사 생성 중...'
                    : renderQuality === 'final'
                      ? '최종 16:9 Full HD 렌더링'
                      : '저화질 테스트 렌더링 (크레딧 절약)'}
                </button>
                <p className="text-[10px] text-slate-400 text-center">
                  먼저 <b>저화질</b>로 구도·분위기를 확인하고, 마음에 들면 <b>최종 Full HD</b>로 뽑아봐!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
