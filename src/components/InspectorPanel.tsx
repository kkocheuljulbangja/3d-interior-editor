import React from 'react';
import { Eye, EyeOff, Trash2, Plus } from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import { polygonAreaSqm, wallAngleDeg, wallLengthMm } from '../utils/geometry';
import type { OpeningType } from '../types/floorplan';

const OPENING_LABELS: Record<OpeningType, string> = {
  door: '방문',
  window: '창문',
  sliding_door: '미닫이문',
};

export const InspectorPanel: React.FC = () => {
  const {
    project,
    selection,
    underlay,
    setSelection,
    updateWall,
    updateWallLength,
    deleteWall,
    addOpening,
    updateOpening,
    deleteOpening,
    updateRoom,
    deleteRoom,
    setUnderlayOpacity,
    toggleUnderlayVisible,
    clearUnderlayImage,
  } = useFloorPlanStore();

  const selectedWall =
    selection?.type === 'wall'
      ? project.walls.find((w) => w.id === selection.id)
      : selection?.type === 'opening'
        ? project.walls.find((w) => w.id === selection.wallId)
        : null;

  const selectedOpening =
    selection?.type === 'opening' && selectedWall
      ? selectedWall.openings.find((o) => o.id === selection.openingId)
      : null;

  const selectedRoom =
    selection?.type === 'room'
      ? project.rooms.find((r) => r.id === selection.id)
      : null;

  return (
    <aside className="w-72 bg-slate-900 border-l border-slate-800 flex flex-col shrink-0 overflow-y-auto">
      <div className="p-3 border-b border-slate-800">
        <h2 className="text-xs font-bold text-slate-200 tracking-wide">속성 및 치수 입력</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">
          벽 {project.walls.length}개 · 방 {project.rooms.length}개
        </p>
      </div>

      <div className="p-3 space-y-4 flex-1">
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
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200">
                        {OPENING_LABELS[op.type]}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteOpening(selectedWall.id, op.id);
                        }}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3 h-3" />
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
        {!selectedWall && !selectedRoom && (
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
