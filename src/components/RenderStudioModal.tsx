import React, { useState } from 'react';
import {
  Camera,
  Download,
  Loader2,
  Sparkles,
  X,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';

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
    ai,
    closeRenderStudio,
    setActiveRenderId,
    runPhotorealRender,
  } = useFloorPlanStore();

  const [styleMemo, setStyleMemo] = useState(STYLE_PRESETS[0]);
  const [pin, setPin] = useState('');
  const [splitPercent, setSplitPercent] = useState(50);

  if (!renderStudioOpen) return null;

  const activeItem =
    renderHistory.find((r) => r.id === activeRenderId) ?? renderHistory[0] ?? null;

  // 현재 방금 찍은 스냅샷과 activeItem이 다르면 방금 찍은 3D 스냅샷을 미리보기로 보여줌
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
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* 상단 헤더 */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-600 to-violet-600 flex items-center justify-center text-white shadow">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                4단계 · AI 사진급 실사 렌더링 & 전후 비교 스튜디오
              </h2>
              <p className="text-[11px] text-slate-400">
                3D 구도와 배치한 가구·마감재를 그대로 유지한 채 실사 인테리어 사진으로 변환해 줘
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] text-slate-300">
              오늘 남은 렌더링:{' '}
              <b className="text-emerald-300 font-mono">
                {ai.dailyRenderRemaining} / {ai.dailyRenderLimit}회
              </b>
            </span>
            <button
              type="button"
              onClick={closeRenderStudio}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 본문: 좌측 비교 뷰어 + 우측 프롬프트/실행 컨트롤 */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* 메인 뷰어 영역 */}
          <div className="flex-1 bg-slate-950 p-4 flex flex-col gap-3 min-w-0">
            <div className="relative flex-1 min-h-[340px] rounded-xl overflow-hidden border border-slate-800 bg-slate-900 flex items-center justify-center select-none">
              {showingRendered ? (
                <>
                  {/* 바탕: AI 실사 결과 이미지 (오른쪽 영역) */}
                  <img
                    src={showingRendered.renderedImageUrl}
                    alt="AI 실사 렌더링 결과"
                    className="w-full h-full object-contain"
                  />

                  {/* 위쪽 레이어: 3D 원본 스냅샷 (왼쪽 splitPercent% 만큼 잘라서 표시) */}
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

                  {/* 좌우 분할 세로선 */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.8)] pointer-events-none"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center">
                      <SlidersHorizontal className="w-4 h-4" />
                    </div>
                  </div>

                  {/* 좌/우 라벨 배지 */}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700 text-xs font-bold text-slate-200 pointer-events-none">
                    3D 원본
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-fuchsia-700/90 border border-fuchsia-400 text-xs font-bold text-white pointer-events-none">
                    ✨ AI 실사 결과
                  </span>

                  {/* 투명 전체 범위 슬라이더 */}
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
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>생성된 실사 버전 갤러리 ({renderHistory.length}장)</span>
                  {showingRendered && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload(
                          showingRendered.renderedImageUrl,
                          `AI_인테리어_실사_${showingRendered.createdAt.replace(/:/g, '')}`
                        )
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> 실사 PNG 저장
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
                          isSel ? 'border-fuchsia-400 scale-[1.03]' : 'border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={item.renderedImageUrl}
                          alt={`버전 ${renderHistory.length - idx}`}
                          className="w-full h-full object-cover"
                        />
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

          {/* 우측 스타일 메모 & 렌더링 실행 패널 */}
          <div className="w-72 border-l border-slate-800 p-4 flex flex-col justify-between gap-4 bg-slate-900 overflow-y-auto shrink-0">
            <div className="space-y-4">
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

            <div className="space-y-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                disabled={isRenderingPhotoreal || !pendingSnapshotUrl}
                onClick={() => void runPhotorealRender(styleMemo, pin)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 text-xs font-bold text-white shadow-lg flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {isRenderingPhotoreal ? '실사 생성 중...' : 'AI 사진급 실사 렌더링 시작'}
              </button>
              <p className="text-[10px] text-slate-400 text-center">
                결과가 나오면 이미지 위를 좌우로 밀어 3D 원본과 바로 비교할 수 있어!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
