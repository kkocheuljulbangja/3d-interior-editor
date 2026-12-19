import React, { useEffect, useRef, useState } from 'react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import type { Point2D } from '../types/floorplan';
import {
  distanceMm,
  findNearestEndpoint,
  polygonAreaSqm,
  polygonCentroid,
  projectPointOnWall,
  snapOrthogonal,
  snapToGrid,
  wallAngleDeg,
  wallLengthMm,
} from '../utils/geometry';
import { Check, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

const FLOOR_FILL_MAP: Record<string, string> = {
  'beige-porcelain': 'rgba(226, 214, 196, 0.25)',
  'natural-wood': 'rgba(217, 179, 130, 0.25)',
  'walnut-wood': 'rgba(139, 98, 66, 0.28)',
  herringbone: 'rgba(196, 154, 108, 0.28)',
};

export const Canvas2D: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);

  const {
    project,
    activeTool,
    orthoSnap,
    gridSnapMm,
    selection,
    underlay,
    setSelection,
    addWall,
    addOpening,
    addRoom,
    applyCalibration,
  } = useFloorPlanStore();

  // 뷰포트 변환 (화면 픽셀 기준 pan & zoom: pxPerMm)
  const [scale, setScale] = useState(0.044); // 1000mm = 44px
  const [pan, setPan] = useState({ x: 55, y: 75 });
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  // 그리기 진행 상태
  const [cursorMm, setCursorMm] = useState<Point2D | null>(null);
  const [wallStart, setWallStart] = useState<Point2D | null>(null);
  const [roomPoints, setRoomPoints] = useState<Point2D[]>([]);
  const [calibPoints, setCalibPoints] = useState<Point2D[]>([]);
  const [calibInputMm, setCalibInputMm] = useState('4800');
  const [shiftPressed, setShiftPressed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftPressed(true);
      if (e.key === 'Escape') {
        setWallStart(null);
        setRoomPoints([]);
        setCalibPoints([]);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftPressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // 도구가 바뀌면 진행 중인 임시 점 초기화
  useEffect(() => {
    setWallStart(null);
    setRoomPoints([]);
    setCalibPoints([]);
  }, [activeTool]);

  const screenToMm = (clientX: number, clientY: number): Point2D => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / scale,
      y: (clientY - rect.top - pan.y) / scale,
    };
  };

  const getSnappedPoint = (raw: Point2D, referenceStart?: Point2D | null): Point2D => {
    // 축척 보정은 이미지 위 정확한 점을 찍어야 하므로 스냅하지 않음
    if (activeTool === 'calibrate') {
      return { x: Math.round(raw.x), y: Math.round(raw.y) };
    }
    // 1순위: 기존 벽 끝점 자석 스냅
    const endpoint = findNearestEndpoint(raw, project.walls, 180 / Math.max(scale / 0.055, 0.5));
    if (endpoint) return endpoint;

    // 2순위: 격자 스냅 + 직각 스냅 (Shift 누르면 임시 반전)
    let pt = snapToGrid(raw, gridSnapMm);
    const useOrtho = shiftPressed ? !orthoSnap : orthoSnap;
    if (referenceStart && useOrtho) {
      pt = snapOrthogonal(referenceStart, pt);
    }
    return pt;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(0.015, Math.min(0.35, scale * factor));
    const ratio = nextScale / scale;
    setPan({
      x: mx - (mx - pan.x) * ratio,
      y: my - (my - pan.y) * ratio,
    });
    setScale(nextScale);
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    // 휠 클릭 또는 우클릭은 화면 이동(팬)
    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      setIsPanning(true);
      panOriginRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
      return;
    }

    if (e.button !== 0) return;

    const raw = screenToMm(e.clientX, e.clientY);

    if (activeTool === 'calibrate') {
      if (calibPoints.length === 0) {
        setCalibPoints([raw]);
      } else if (calibPoints.length === 1) {
        setCalibPoints([calibPoints[0], raw]);
      } else {
        setCalibPoints([raw]);
      }
      return;
    }

    if (activeTool === 'wall') {
      const snapped = getSnappedPoint(raw, wallStart);
      if (!wallStart) {
        setWallStart(snapped);
      } else {
        if (distanceMm(wallStart, snapped) >= 100) {
          addWall(wallStart, snapped, 150);
          // 연속 그리기를 위해 방금 끝점을 다음 시작점으로 이어줌
          setWallStart(snapped);
        }
      }
      return;
    }

    if (activeTool === 'room') {
      const snapped = getSnappedPoint(raw, roomPoints[roomPoints.length - 1] ?? null);
      // 시작점 근처를 다시 클릭하면 다각형 완성
      if (roomPoints.length >= 3 && distanceMm(roomPoints[0], snapped) < 220) {
        addRoom(roomPoints);
        setRoomPoints([]);
      } else {
        setRoomPoints([...roomPoints, snapped]);
      }
      return;
    }

    if (activeTool === 'door' || activeTool === 'window') {
      // 가장 가까운 벽 찾기
      let closestWallId: string | null = null;
      let closestDist = 320;
      let bestOffset = 0;

      for (const wall of project.walls) {
        const proj = projectPointOnWall(raw, wall);
        if (proj.distance < closestDist) {
          closestDist = proj.distance;
          closestWallId = wall.id;
          bestOffset = proj.offsetMm;
        }
      }

      if (closestWallId) {
        addOpening(closestWallId, activeTool, bestOffset);
      }
      return;
    }

    // 선택 도구: 빈 배경 클릭 시 팬 시작 + 선택 해제
    if (activeTool === 'select') {
      // 먼저 벽 클릭 여부 확인
      let hitWallId: string | null = null;
      let minDist = 200;
      for (const w of project.walls) {
        const proj = projectPointOnWall(raw, w);
        if (proj.distance < minDist) {
          minDist = proj.distance;
          hitWallId = w.id;
        }
      }
      if (hitWallId) {
        setSelection({ type: 'wall', id: hitWallId });
        return;
      }

      setSelection(null);
      setIsPanning(true);
      panOriginRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isPanning) {
      const dx = e.clientX - panOriginRef.current.mx;
      const dy = e.clientY - panOriginRef.current.my;
      setPan({ x: panOriginRef.current.px + dx, y: panOriginRef.current.py + dy });
      return;
    }
    const raw = screenToMm(e.clientX, e.clientY);
    const refStart =
      activeTool === 'wall'
        ? wallStart
        : activeTool === 'room'
          ? roomPoints[roomPoints.length - 1] ?? null
          : null;
    setCursorMm(getSnappedPoint(raw, refStart));
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleFinishRoom = () => {
    if (roomPoints.length >= 3) {
      addRoom(roomPoints);
      setRoomPoints([]);
    }
  };

  const handleConfirmCalibration = () => {
    if (calibPoints.length !== 2) return;
    const realMm = Number(calibInputMm);
    if (!Number.isFinite(realMm) || realMm < 100) {
      alert('실제 길이를 100mm 이상 숫자로 입력해 줘.');
      return;
    }
    // 현재 화면상의 mm 거리를 기존 pixelsPerMm로 픽셀 거리 환산
    const currentDistMm = distanceMm(calibPoints[0], calibPoints[1]);
    const pixelDistance = currentDistMm * underlay.pixelsPerMm;
    applyCalibration(pixelDistance, realMm);
    setCalibPoints([]);
  };

  const resetView = () => {
    setScale(0.044);
    setPan({ x: 55, y: 75 });
  };

  // 밑그림 이미지의 mm 크기
  const underlayWidthMm =
    underlay.naturalWidth > 0 ? underlay.naturalWidth / underlay.pixelsPerMm : 0;
  const underlayHeightMm =
    underlay.naturalHeight > 0 ? underlay.naturalHeight / underlay.pixelsPerMm : 0;

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden select-none">
      {/* 상단 안내 배지 */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 pointer-events-none">
        <span className="px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-xs font-semibold text-slate-200 shadow">
          2D 평면도 편집기 (mm)
        </span>
        {activeTool === 'wall' && (
          <span className="px-2.5 py-1 rounded-md bg-violet-950/90 border border-violet-500/40 text-xs text-violet-200">
            {wallStart
              ? '끝점을 클릭해 벽을 완성해 (ESC로 끊기, Shift로 사선/직각 전환)'
              : '벽 시작점을 클릭해'}
          </span>
        )}
        {activeTool === 'door' && (
          <span className="px-2.5 py-1 rounded-md bg-sky-950/90 border border-sky-500/40 text-xs text-sky-200">
            문을 놓을 벽 위를 클릭해
          </span>
        )}
        {activeTool === 'window' && (
          <span className="px-2.5 py-1 rounded-md bg-cyan-950/90 border border-cyan-500/40 text-xs text-cyan-200">
            창문을 놓을 벽 위를 클릭해
          </span>
        )}
        {activeTool === 'room' && (
          <span className="px-2.5 py-1 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-xs text-emerald-200">
            방 꼭짓점을 순서대로 찍고 시작점을 다시 눌러 완성해 ({roomPoints.length}개 점)
          </span>
        )}
        {activeTool === 'calibrate' && (
          <span className="px-2.5 py-1 rounded-md bg-amber-950/90 border border-amber-500/40 text-xs text-amber-200">
            {calibPoints.length === 0
              ? '축척 기준이 될 첫 번째 점을 찍어 (예: 거실 벽 시작점)'
              : calibPoints.length === 1
                ? '두 번째 점을 찍어 (예: 거실 벽 끝점)'
                : '아래에서 실제 길이(mm)를 입력하고 적용해'}
          </span>
        )}
      </div>

      {/* 방 그리기 완성 버튼 */}
      {activeTool === 'room' && roomPoints.length >= 3 && (
        <div className="absolute top-12 left-3 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={handleFinishRoom}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-lg"
          >
            <Check className="w-3.5 h-3.5" />방 구획 완성하기
          </button>
          <button
            type="button"
            onClick={() => setRoomPoints([])}
            className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
          >
            취소
          </button>
        </div>
      )}

      {/* 축척 보정 실제 길이 입력 바 */}
      {activeTool === 'calibrate' && calibPoints.length === 2 && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 bg-slate-900 border border-amber-500/60 rounded-xl px-4 py-3 shadow-2xl flex items-center gap-3">
          <span className="text-xs font-semibold text-amber-300">
            찍은 두 점 사이의 실제 길이:
          </span>
          <input
            type="number"
            value={calibInputMm}
            onChange={(e) => setCalibInputMm(e.target.value)}
            className="w-24 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs text-right font-mono text-white focus:outline-none focus:border-amber-400"
            placeholder="4800"
          />
          <span className="text-xs text-slate-400">mm</span>
          <button
            type="button"
            onClick={handleConfirmCalibration}
            className="px-3 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
          >
            축척 적용
          </button>
          <button
            type="button"
            onClick={() => setCalibPoints([])}
            className="px-2 py-1 rounded-md bg-slate-800 text-xs text-slate-300 hover:bg-slate-700"
          >
            다시 찍기
          </button>
        </div>
      )}

      {/* 우하단 줌 & 좌표 표시 */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 text-[11px] font-mono text-slate-400 bg-slate-900/85 border border-slate-800 px-2.5 py-1 rounded-md">
        <span>
          X: {cursorMm ? Math.round(cursorMm.x) : 0}mm · Y:{' '}
          {cursorMm ? Math.round(cursorMm.y) : 0}mm
        </span>
      </div>

      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-slate-900/90 border border-slate-800 p-1 rounded-lg">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(0.35, s * 1.2))}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
          title="확대"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.015, s / 1.2))}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
          title="축소"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
          title="화면 가운데로 맞춤"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* 메인 SVG 캔버스 */}
      <svg
        ref={svgRef}
        className={`w-full h-full ${
          isPanning
            ? 'cursor-grabbing'
            : activeTool === 'select'
              ? 'cursor-default'
              : 'cursor-crosshair'
        }`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <defs>
          {/* 500mm / 1000mm 기준 격자 패턴 */}
          <pattern
            id="grid-minor"
            width={500 * scale}
            height={500 * scale}
            patternUnits="userSpaceOnUse"
            x={pan.x % (500 * scale)}
            y={pan.y % (500 * scale)}
          >
            <path
              d={`M ${500 * scale} 0 L 0 0 0 ${500 * scale}`}
              fill="none"
              stroke="rgba(148, 163, 184, 0.08)"
              strokeWidth="1"
            />
          </pattern>
          <pattern
            id="grid-major"
            width={1000 * scale}
            height={1000 * scale}
            patternUnits="userSpaceOnUse"
            x={pan.x % (1000 * scale)}
            y={pan.y % (1000 * scale)}
          >
            <path
              d={`M ${1000 * scale} 0 L 0 0 0 ${1000 * scale}`}
              fill="none"
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#grid-minor)" />
        <rect width="100%" height="100%" fill="url(#grid-major)" />

        {/* 월드 좌표계 (mm) 그룹 */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
          {/* 원점 십자선 */}
          <line x1={-500} y1={0} x2={500} y2={0} stroke="#475569" strokeWidth={2 / scale} />
          <line x1={0} y1={-500} x2={0} y2={500} stroke="#475569" strokeWidth={2 / scale} />

          {/* 도면 밑그림 이미지 */}
          {underlay.dataUrl && underlay.visible && (
            <image
              href={underlay.dataUrl}
              x={underlay.offsetXMm}
              y={underlay.offsetYMm}
              width={underlayWidthMm}
              height={underlayHeightMm}
              opacity={underlay.opacity}
              preserveAspectRatio="none"
              style={{ pointerEvents: 'none' }}
            />
          )}

          {/* 방 다각형 (Rooms) */}
          {project.rooms.map((room) => {
            const isSelected = selection?.type === 'room' && selection.id === room.id;
            const pointsStr = room.polygon.map((p) => `${p.x},${p.y}`).join(' ');
            const center = polygonCentroid(room.polygon);
            const sqm = polygonAreaSqm(room.polygon);
            const pyeong = sqm / 3.305785;

            return (
              <g
                key={room.id}
                onClick={(e) => {
                  if (activeTool === 'select') {
                    e.stopPropagation();
                    setSelection({ type: 'room', id: room.id });
                  }
                }}
                className={activeTool === 'select' ? 'cursor-pointer' : ''}
              >
                <polygon
                  points={pointsStr}
                  fill={FLOOR_FILL_MAP[room.floorMaterialId] ?? 'rgba(139, 92, 246, 0.2)'}
                  stroke={isSelected ? '#a78bfa' : 'rgba(148, 163, 184, 0.35)'}
                  strokeWidth={(isSelected ? 3 : 1.5) / scale}
                  strokeDasharray={isSelected ? undefined : `${6 / scale} ${4 / scale}`}
                />
                <text
                  x={center.x}
                  y={center.y - 8 / scale}
                  textAnchor="middle"
                  fill={isSelected ? '#ede9fe' : '#e2e8f0'}
                  fontSize={13 / scale}
                  fontWeight="700"
                  style={{ pointerEvents: 'none' }}
                >
                  {room.name}
                </text>
                <text
                  x={center.x}
                  y={center.y + 10 / scale}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={11 / scale}
                  style={{ pointerEvents: 'none' }}
                >
                  {sqm.toFixed(1)}㎡ ({pyeong.toFixed(1)}평)
                </text>
              </g>
            );
          })}

          {/* 벽체 (Walls) 및 개구부 (Openings) */}
          {project.walls.map((wall) => {
            const isSelected =
              (selection?.type === 'wall' && selection.id === wall.id) ||
              (selection?.type === 'opening' && selection.wallId === wall.id);
            const len = wallLengthMm(wall);
            const midX = (wall.start.x + wall.end.x) / 2;
            const midY = (wall.start.y + wall.end.y) / 2;
            const dx = wall.end.x - wall.start.x;
            const dy = wall.end.y - wall.start.y;
            const ux = len > 0 ? dx / len : 1;
            const uy = len > 0 ? dy / len : 0;
            // 법선 벡터 (치수 라벨 살짝 띄우기)
            const nx = -uy;
            const ny = ux;

            return (
              <g key={wall.id}>
                {/* 벽 몸통 */}
                <line
                  x1={wall.start.x}
                  y1={wall.start.y}
                  x2={wall.end.x}
                  y2={wall.end.y}
                  stroke={isSelected ? '#a78bfa' : '#f1f5f9'}
                  strokeWidth={Math.max(wall.thicknessMm, 80)}
                  strokeLinecap="square"
                />

                {/* 개구부(문/창문) 표시 */}
                {wall.openings.map((op) => {
                  const halfW = op.widthMm / 2;
                  const p1x = wall.start.x + ux * (op.offsetMm - halfW);
                  const p1y = wall.start.y + uy * (op.offsetMm - halfW);
                  const p2x = wall.start.x + ux * (op.offsetMm + halfW);
                  const p2y = wall.start.y + uy * (op.offsetMm + halfW);
                  const isOpSelected =
                    selection?.type === 'opening' && selection.openingId === op.id;

                  const opColor =
                    op.type === 'window'
                      ? '#38bdf8'
                      : op.type === 'sliding_door'
                        ? '#f59e0b'
                        : '#34d399';

                  return (
                    <g
                      key={op.id}
                      onClick={(e) => {
                        if (activeTool === 'select') {
                          e.stopPropagation();
                          setSelection({
                            type: 'opening',
                            wallId: wall.id,
                            openingId: op.id,
                          });
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {/* 개구부 구간 표시 */}
                      <line
                        x1={p1x}
                        y1={p1y}
                        x2={p2x}
                        y2={p2y}
                        stroke="#0f172a"
                        strokeWidth={Math.max(wall.thicknessMm, 80) + 20}
                      />
                      <line
                        x1={p1x}
                        y1={p1y}
                        x2={p2x}
                        y2={p2y}
                        stroke={isOpSelected ? '#f472b6' : opColor}
                        strokeWidth={Math.max(wall.thicknessMm * 0.55, 60)}
                      />
                      {/* 방문 열림 반경 호(간단 표시) */}
                      {op.type === 'door' && (
                        <circle
                          cx={p1x}
                          cy={p1y}
                          r={op.widthMm}
                          fill="none"
                          stroke="rgba(52, 211, 153, 0.28)"
                          strokeWidth={1.5 / scale}
                          strokeDasharray={`${5 / scale} ${4 / scale}`}
                          style={{ pointerEvents: 'none' }}
                        />
                      )}
                    </g>
                  );
                })}

                {/* 벽 끝점 핸들 */}
                <circle
                  cx={wall.start.x}
                  cy={wall.start.y}
                  r={4.5 / scale}
                  fill={isSelected ? '#c4b5fd' : '#64748b'}
                />
                <circle
                  cx={wall.end.x}
                  cy={wall.end.y}
                  r={4.5 / scale}
                  fill={isSelected ? '#c4b5fd' : '#64748b'}
                />

                {/* 벽 길이(mm) 치수 라벨 */}
                <g
                  transform={`translate(${midX + nx * (18 / scale)}, ${midY + ny * (18 / scale)})`}
                  style={{ pointerEvents: 'none' }}
                >
                  <rect
                    x={-28 / scale}
                    y={-9 / scale}
                    width={56 / scale}
                    height={17 / scale}
                    rx={4 / scale}
                    fill={isSelected ? 'rgba(109, 40, 217, 0.92)' : 'rgba(15, 23, 42, 0.85)'}
                    stroke={isSelected ? '#c4b5fd' : '#334155'}
                    strokeWidth={1 / scale}
                  />
                  <text
                    x={0}
                    y={3.5 / scale}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize={10.5 / scale}
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {len}
                  </text>
                </g>
              </g>
            );
          })}

          {/* 벽 그리기 미리보기 */}
          {activeTool === 'wall' && wallStart && cursorMm && (
            <g style={{ pointerEvents: 'none' }}>
              <line
                x1={wallStart.x}
                y1={wallStart.y}
                x2={cursorMm.x}
                y2={cursorMm.y}
                stroke="#a78bfa"
                strokeWidth={150}
                strokeOpacity={0.65}
                strokeDasharray={`${10 / scale} ${6 / scale}`}
              />
              <circle cx={wallStart.x} cy={wallStart.y} r={6 / scale} fill="#a78bfa" />
              <circle cx={cursorMm.x} cy={cursorMm.y} r={6 / scale} fill="#c4b5fd" />
              <text
                x={(wallStart.x + cursorMm.x) / 2}
                y={(wallStart.y + cursorMm.y) / 2 - 14 / scale}
                textAnchor="middle"
                fill="#ede9fe"
                fontSize={12 / scale}
                fontWeight="700"
                fontFamily="monospace"
              >
                {Math.round(distanceMm(wallStart, cursorMm))}mm (
                {wallAngleDeg({ start: wallStart, end: cursorMm })}°)
              </text>
            </g>
          )}

          {/* 방 다각형 그리기 미리보기 */}
          {activeTool === 'room' && roomPoints.length > 0 && (
            <g style={{ pointerEvents: 'none' }}>
              <polyline
                points={[...roomPoints, ...(cursorMm ? [cursorMm] : [])]
                  .map((p) => `${p.x},${p.y}`)
                  .join(' ')}
                fill="rgba(52, 211, 153, 0.18)"
                stroke="#34d399"
                strokeWidth={2.5 / scale}
                strokeDasharray={`${6 / scale} ${4 / scale}`}
              />
              {roomPoints.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  r={(idx === 0 ? 7 : 5) / scale}
                  fill={idx === 0 ? '#10b981' : '#6ee7b7'}
                  stroke="#022c22"
                  strokeWidth={1.5 / scale}
                />
              ))}
            </g>
          )}

          {/* 축척 보정 기준선 미리보기 */}
          {activeTool === 'calibrate' && calibPoints.length > 0 && (
            <g style={{ pointerEvents: 'none' }}>
              <circle
                cx={calibPoints[0].x}
                cy={calibPoints[0].y}
                r={7 / scale}
                fill="#f59e0b"
              />
              {(calibPoints[1] ?? cursorMm) && (
                <>
                  <line
                    x1={calibPoints[0].x}
                    y1={calibPoints[0].y}
                    x2={(calibPoints[1] ?? cursorMm)!.x}
                    y2={(calibPoints[1] ?? cursorMm)!.y}
                    stroke="#f59e0b"
                    strokeWidth={3 / scale}
                    strokeDasharray={`${8 / scale} ${5 / scale}`}
                  />
                  <circle
                    cx={(calibPoints[1] ?? cursorMm)!.x}
                    cy={(calibPoints[1] ?? cursorMm)!.y}
                    r={7 / scale}
                    fill="#fbbf24"
                  />
                </>
              )}
            </g>
          )}

          {/* 스냅 커서 점 */}
          {cursorMm && activeTool !== 'select' && (
            <circle
              cx={cursorMm.x}
              cy={cursorMm.y}
              r={5 / scale}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2 / scale}
              style={{ pointerEvents: 'none' }}
            />
          )}
        </g>
      </svg>
    </div>
  );
};
