import React, { useEffect, useRef, useState } from 'react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import {
  DOOR_PRESETS,
  WINDOW_PRESETS,
  getPresetForOpening,
} from '../data/openingCatalog';
import { isFurnitureResizable } from '../data/furnitureCatalog';
import type { Point2D } from '../types/floorplan';
import {
  distanceMm,
  findNearestEndpoint,
  isPointInPolygon,
  polygonAreaSqm,
  polygonCentroid,
  projectPointOnWall,
  snapOrthogonal,
  snapToGrid,
  wallAngleDeg,
  wallLengthMm,
} from '../utils/geometry';
import {
  evaluateFurnitureClearance,
  getConflictingFurnitureIds,
  isPointInFurniture,
} from '../utils/clearance';
import { Check, Copy, FlipHorizontal2, RotateCcw, RotateCw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';

const FLOOR_FILL_MAP: Record<string, string> = {
  'beige-porcelain': 'rgba(226, 214, 196, 0.25)',
  'natural-wood': 'rgba(217, 179, 130, 0.25)',
  'walnut-wood': 'rgba(139, 98, 66, 0.28)',
  herringbone: 'rgba(196, 154, 108, 0.28)',
  'light-marble': 'rgba(238, 240, 243, 0.28)',
  'gray-tile': 'rgba(185, 192, 201, 0.28)',
  'black-porcelain': 'rgba(45, 49, 56, 0.45)',
  'terrazzo-tile': 'rgba(229, 226, 220, 0.28)',
  'wood-tile': 'rgba(185, 143, 100, 0.28)',
  'hexa-tile': 'rgba(211, 216, 222, 0.28)',
};

interface OpeningDragState {
  wallId: string;
  startOffsetMm: number;
  currentOffsetMm: number;
}

interface OpeningEditDragState {
  wallId: string;
  openingId: string;
  mode: 'move' | 'resize-start' | 'resize-end';
  /** 드래그 시작 시점의 고정 반대쪽 끝점(mm) 또는 중심 오프셋 차이 */
  anchorEdgeMm: number;
  grabDeltaMm: number;
  originalWidthMm: number;
}

interface FurnitureDragState {
  id: string;
  offsetXMm: number;
  offsetYMm: number;
}

interface FurnitureRotateState {
  id: string;
}

interface FurnitureResizeState {
  id: string;
  edge: 'left' | 'right' | 'top' | 'bottom';
  /** 드래그 시작 시 고정되는 반대쪽 변의 중심점 (월드 좌표 mm) */
  anchorWorld: Point2D;
  /** 가구의 회전 각도 (라디안) */
  rad: number;
  origWidth: number;
  origDepth: number;
}

export const Canvas2D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const prevWidthRef = useRef<number>(0);

  const {
    project,
    activeTool,
    selectedDoorStyle,
    selectedWindowStyle,
    orthoSnap,
    gridSnapMm,
    selection,
    selectedFurnitureIds,
    underlay,
    viewResetTick,
    focalLengthMm,
    showCameraIn2D,
    liveCameraPose,
    setSelection,
    toggleFurnitureMultiSelect,
    selectSameCategoryFurniture,
    alignSelectedFurniture,
    setSelectedDoorStyle,
    setSelectedWindowStyle,
    setManualCameraPose,
    deleteSelected,
    deleteWall,
    deleteOpening,
    deleteRoom,
    deleteFurniture,
    addWall,
    addOpening,
    pushHistorySnapshot,
    updateOpeningLive,
    updateFurnitureLive,
    rotateFurniture,
    toggleFlipFurniture,
    duplicateFurniture,
    addRoom,
    applyCalibration,
  } = useFloorPlanStore();

  // 뷰포트 변환 (화면 픽셀 기준 pan & zoom: pxPerMm)
  const [scale, setScale] = useState(0.032); // 1000mm = 32px
  const [pan, setPan] = useState({ x: 55, y: 75 });
  const [isPanning, setIsPanning] = useState(false);
  // 가구/조명 드래그 시 다른 항목과 줄이 맞을 때 표시되는 자석 가이드선
  const [alignGuides, setAlignGuides] = useState<{
    x?: { value: number; fromY: number; toY: number };
    y?: { value: number; fromX: number; toX: number };
  } | null>(null);
  const panOriginRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  // 그리기 진행 상태
  const [cursorMm, setCursorMm] = useState<Point2D | null>(null);
  const [wallStart, setWallStart] = useState<Point2D | null>(null);
  const [roomPoints, setRoomPoints] = useState<Point2D[]>([]);
  const [calibPoints, setCalibPoints] = useState<Point2D[]>([]);
  const [calibInputMm, setCalibInputMm] = useState('4800');
  const [shiftPressed, setShiftPressed] = useState(false);
  const [openingDrag, setOpeningDrag] = useState<OpeningDragState | null>(null);
  const [openingEditDrag, setOpeningEditDrag] = useState<OpeningEditDragState | null>(null);
  const [furnitureDrag, setFurnitureDrag] = useState<FurnitureDragState | null>(null);
  const [furnitureRotate, setFurnitureRotate] = useState<FurnitureRotateState | null>(null);
  const [furnitureResize, setFurnitureResize] = useState<FurnitureResizeState | null>(null);
  const [cameraDragMode, setCameraDragMode] = useState<'camera' | 'target' | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditingInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Shift') setShiftPressed(true);
      if (e.key === 'Escape') {
        setWallStart(null);
        setRoomPoints([]);
        setCalibPoints([]);
        setOpeningDrag(null);
        setOpeningEditDrag(null);
        setFurnitureDrag(null);
        setFurnitureRotate(null);
        setFurnitureResize(null);
      }
      if ((e.key === 'r' || e.key === 'R') && !isEditingInput && selection?.type === 'furniture') {
        e.preventDefault();
        rotateFurniture(selection.id, e.shiftKey ? 15 : 90);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isEditingInput) {
        e.preventDefault();
        deleteSelected();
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
  }, [deleteSelected, rotateFurniture, selection]);

  // 상단 '화면 원복' 버튼 클릭 시 2D 줌·위치도 현재 컨테이너 크기에 맞춰 자동 정렬
  useEffect(() => {
    if (viewResetTick > 0) {
      fitToContainer();
    }
  }, [viewResetTick]);

  // 2D 컨테이너 폭이 변할 때(경계선 드래그 등) 도면과 밑그림도 비율대로 자연스럽게 확대/축소
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    prevWidthRef.current = el.clientWidth;

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width <= 0) return;
      const prevW = prevWidthRef.current;
      if (prevW > 0 && Math.abs(rect.width - prevW) > 1) {
        const ratio = rect.width / prevW;
        setScale((prevScale) => Math.max(0.012, Math.min(0.35, prevScale * ratio)));
        setPan((prevPan) => ({
          x: prevPan.x * ratio,
          y: prevPan.y + (rect.height * 0.5 - prevPan.y) * (1 - ratio) * 0.35,
        }));
      }
      prevWidthRef.current = rect.width;
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 도구가 바뀌면 진행 중인 임시 상태 초기화
  useEffect(() => {
    setWallStart(null);
    setRoomPoints([]);
    setCalibPoints([]);
    setOpeningDrag(null);
    setOpeningEditDrag(null);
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
    if (activeTool === 'calibrate') {
      return { x: Math.round(raw.x), y: Math.round(raw.y) };
    }
    const endpoint = findNearestEndpoint(raw, project.walls, 180 / Math.max(scale / 0.055, 0.5));
    if (endpoint) return endpoint;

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

  const handleMouseDown = (e: React.PointerEvent<SVGSVGElement>) => {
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
          setWallStart(snapped);
        }
      }
      return;
    }

    if (activeTool === 'room') {
      const snapped = getSnappedPoint(raw, roomPoints[roomPoints.length - 1] ?? null);
      if (roomPoints.length >= 3 && distanceMm(roomPoints[0], snapped) < 220) {
        addRoom(roomPoints);
        setRoomPoints([]);
      } else {
        setRoomPoints([...roomPoints, snapped]);
      }
      return;
    }

    // 문/창문 배치: 벽 위에서 마우스를 눌러 드래그 시작!
    if (activeTool === 'door' || activeTool === 'window') {
      let closestWallId: string | null = null;
      let closestDist = 360;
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
        setOpeningDrag({
          wallId: closestWallId,
          startOffsetMm: bestOffset,
          currentOffsetMm: bestOffset,
        });
      }
      return;
    }

    // 지우개 도구: 클릭 한 번으로 가구 -> 문/창문 -> 벽 -> 방 순서로 즉시 삭제!
    if (activeTool === 'eraser') {
      const hitRadius = Math.max(240, 14 / scale);

      // 0) 가구 먼저 체크
      for (let i = project.furniture.length - 1; i >= 0; i--) {
        if (isPointInFurniture(raw, project.furniture[i])) {
          deleteFurniture(project.furniture[i].id);
          return;
        }
      }

      // 1) 문/창문 먼저 체크
      for (const wall of project.walls) {
        const proj = projectPointOnWall(raw, wall);
        if (proj.distance < hitRadius) {
          for (const op of wall.openings) {
            if (Math.abs(proj.offsetMm - op.offsetMm) <= op.widthMm / 2 + 120) {
              deleteOpening(wall.id, op.id);
              return;
            }
          }
        }
      }

      // 2) 벽 체크
      let hitWallId: string | null = null;
      let minDist = hitRadius;
      for (const w of project.walls) {
        const proj = projectPointOnWall(raw, w);
        if (proj.distance < minDist) {
          minDist = proj.distance;
          hitWallId = w.id;
        }
      }
      if (hitWallId) {
        deleteWall(hitWallId);
        return;
      }

      // 3) 방 체크
      for (let i = project.rooms.length - 1; i >= 0; i--) {
        if (isPointInPolygon(raw, project.rooms[i].polygon)) {
          deleteRoom(project.rooms[i].id);
          return;
        }
      }
      return;
    }

    // 선택 도구: 0순위 가구(드래그 이동), 1순위 문/창문, 2순위 벽, 3순위 방, 4순위 배경 팬
    if (activeTool === 'select') {
      const hitRadius = Math.max(240, 14 / scale);

      // 0) 가구 클릭 & 드래그 시작 (Shift+클릭 시 다중 선택으로 줄 맞추기 지원)
      for (let i = project.furniture.length - 1; i >= 0; i--) {
        const f = project.furniture[i];
        if (isPointInFurniture(raw, f)) {
          if (e.shiftKey) {
            toggleFurnitureMultiSelect(f.id);
            return;
          }
          setSelection({ type: 'furniture', id: f.id });
          pushHistorySnapshot();
          setFurnitureDrag({
            id: f.id,
            offsetXMm: raw.x - f.position.x,
            offsetYMm: raw.y - f.position.y,
          });
          return;
        }
      }

      // 1) 문/창문 클릭 먼저 판정
      for (const wall of project.walls) {
        const proj = projectPointOnWall(raw, wall);
        if (proj.distance < hitRadius) {
          for (const op of wall.openings) {
            if (Math.abs(proj.offsetMm - op.offsetMm) <= op.widthMm / 2 + 120) {
              setSelection({ type: 'opening', wallId: wall.id, openingId: op.id });
              return;
            }
          }
        }
      }

      // 2) 벽 클릭 판정 (줌 레벨과 무관하게 14px 이내면 확실히 잡힘)
      let hitWallId: string | null = null;
      let minDist = hitRadius;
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

      // 3) 방 내부 클릭 판정
      for (let i = project.rooms.length - 1; i >= 0; i--) {
        if (isPointInPolygon(raw, project.rooms[i].polygon)) {
          setSelection({ type: 'room', id: project.rooms[i].id });
          return;
        }
      }

      setSelection(null);
      setIsPanning(true);
      panOriginRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    }
  };

  const handleMouseMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isPanning) {
      const dx = e.clientX - panOriginRef.current.mx;
      const dy = e.clientY - panOriginRef.current.my;
      setPan({ x: panOriginRef.current.px + dx, y: panOriginRef.current.py + dy });
      return;
    }

    const raw = screenToMm(e.clientX, e.clientY);

    // 2D 평면도 위 카메라 / 타겟 핸들 드래그 중 -> 3D 뷰포트 즉시 실시간 반영!
    if (cameraDragMode) {
      const snappedX = Math.round(raw.x / 25) * 25;
      const snappedY = Math.round(raw.y / 25) * 25;
      if (cameraDragMode === 'camera') {
        setManualCameraPose({ position: { x: snappedX, y: snappedY } }, true);
      } else {
        setManualCameraPose({ target: { x: snappedX, y: snappedY } }, true);
      }
      return;
    }

    // 가구 4방향 크기 조절 핸들 드래그 중 (회전 각도 반영, 25mm 스냅)
    if (furnitureResize) {
      const target = project.furniture.find((f) => f.id === furnitureResize.id);
      if (target) {
        const { edge, anchorWorld, rad, origWidth, origDepth } = furnitureResize;
        const ux = Math.cos(rad);
        const uy = Math.sin(rad);
        const vx = -uy;
        const vy = ux;
        const dx = raw.x - anchorWorld.x;
        const dy = raw.y - anchorWorld.y;
        const MIN_SIZE = edge === 'top' || edge === 'bottom'
          ? target.category === 'shower_glass' || target.category === 'partition' ? 40 : 120
          : 150;
        const snap25 = (val: number) => Math.max(MIN_SIZE, Math.round(val / 25) * 25);

        if (edge === 'right' || edge === 'left') {
          const sign = edge === 'right' ? 1 : -1;
          const proj = (dx * ux + dy * uy) * sign;
          const nextW = snap25(proj);
          const nextCx = Math.round(anchorWorld.x + ux * sign * (nextW / 2));
          const nextCy = Math.round(anchorWorld.y + uy * sign * (nextW / 2));
          updateFurnitureLive(target.id, {
            dimensionsMm: { ...target.dimensionsMm, width: nextW, depth: origDepth },
            position: { x: nextCx, y: nextCy, z: target.position.z },
          });
        } else {
          const sign = edge === 'bottom' ? 1 : -1;
          const proj = (dx * vx + dy * vy) * sign;
          const nextD = snap25(proj);
          const nextCx = Math.round(anchorWorld.x + vx * sign * (nextD / 2));
          const nextCy = Math.round(anchorWorld.y + vy * sign * (nextD / 2));
          updateFurnitureLive(target.id, {
            dimensionsMm: { ...target.dimensionsMm, width: origWidth, depth: nextD },
            position: { x: nextCx, y: nextCy, z: target.position.z },
          });
        }
      }
      return;
    }

    // 가구 회전 손잡이 드래그 중 (기본 15° 스냅, Shift 누르면 1° 자유 회전)
    if (furnitureRotate) {
      const target = project.furniture.find((f) => f.id === furnitureRotate.id);
      if (target) {
        const dx = raw.x - target.position.x;
        const dy = raw.y - target.position.y;
        // 상단(-Y) 손잡이 기준 0도
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        deg = ((deg % 360) + 360) % 360;
        const snapped = shiftPressed ? Math.round(deg) : Math.round(deg / 15) * 15;
        updateFurnitureLive(furnitureRotate.id, {
          rotationDeg: snapped % 360,
        });
      }
      return;
    }

    // 가구 바닥 드래그 이동 중 (25mm 스냅 + 다른 가구/조명 중심선 자석 스냅 가이드선)
    if (furnitureDrag) {
      const target = project.furniture.find((f) => f.id === furnitureDrag.id);
      if (target) {
        let nextX = Math.round((raw.x - furnitureDrag.offsetXMm) / 25) * 25;
        let nextY = Math.round((raw.y - furnitureDrag.offsetYMm) / 25) * 25;

        // 다른 가구/조명과의 가로(Y)·세로(X) 중심선 자석 스냅 (120mm 이내, Alt 누르면 임시 해제)
        const SNAP_THRESHOLD = 120;
        let guideX: { value: number; fromY: number; toY: number } | undefined;
        let guideY: { value: number; fromX: number; toX: number } | undefined;

        if (!e.altKey) {
          let bestDx = SNAP_THRESHOLD + 1;
          let bestDy = SNAP_THRESHOLD + 1;
          for (const other of project.furniture) {
            if (other.id === target.id) continue;
            const dx = Math.abs(other.position.x - nextX);
            if (dx <= SNAP_THRESHOLD && dx < bestDx) {
              bestDx = dx;
              nextX = other.position.x;
              guideX = {
                value: other.position.x,
                fromY: Math.min(other.position.y, nextY) - 600,
                toY: Math.max(other.position.y, nextY) + 600,
              };
            }
            const dy = Math.abs(other.position.y - nextY);
            if (dy <= SNAP_THRESHOLD && dy < bestDy) {
              bestDy = dy;
              nextY = other.position.y;
              guideY = {
                value: other.position.y,
                fromX: Math.min(other.position.x, nextX) - 600,
                toX: Math.max(other.position.x, nextX) + 600,
              };
            }
          }
        }

        setAlignGuides(guideX || guideY ? { x: guideX, y: guideY } : null);
        updateFurnitureLive(furnitureDrag.id, {
          position: { x: nextX, y: nextY, z: target.position.z },
        });
      }
      return;
    }

    // 문/창문 핸들 드래그 편집 중 (양끝 크기 조절 / 가운데 위치 이동)
    if (openingEditDrag) {
      const targetWall = project.walls.find((w) => w.id === openingEditDrag.wallId);
      if (targetWall) {
        const wLen = wallLengthMm(targetWall);
        const proj = projectPointOnWall(raw, targetWall);
        const MARGIN = 40;
        const MIN_W = 350;
        const SNAP = 25;
        const snapVal = (v: number) => Math.round(v / SNAP) * SNAP;

        if (openingEditDrag.mode === 'move') {
          const halfW = openingEditDrag.originalWidthMm / 2;
          const nextOffset = Math.max(
            halfW + MARGIN,
            Math.min(wLen - halfW - MARGIN, snapVal(proj.offsetMm - openingEditDrag.grabDeltaMm))
          );
          updateOpeningLive(openingEditDrag.wallId, openingEditDrag.openingId, {
            offsetMm: Math.round(nextOffset),
          });
        } else if (openingEditDrag.mode === 'resize-start') {
          const rightEdge = openingEditDrag.anchorEdgeMm;
          const leftEdge = Math.max(
            MARGIN,
            Math.min(rightEdge - MIN_W, snapVal(proj.offsetMm))
          );
          const nextWidth = Math.round(rightEdge - leftEdge);
          const nextOffset = Math.round((leftEdge + rightEdge) / 2);
          updateOpeningLive(openingEditDrag.wallId, openingEditDrag.openingId, {
            widthMm: nextWidth,
            offsetMm: nextOffset,
          });
        } else if (openingEditDrag.mode === 'resize-end') {
          const leftEdge = openingEditDrag.anchorEdgeMm;
          const rightEdge = Math.min(
            wLen - MARGIN,
            Math.max(leftEdge + MIN_W, snapVal(proj.offsetMm))
          );
          const nextWidth = Math.round(rightEdge - leftEdge);
          const nextOffset = Math.round((leftEdge + rightEdge) / 2);
          updateOpeningLive(openingEditDrag.wallId, openingEditDrag.openingId, {
            widthMm: nextWidth,
            offsetMm: nextOffset,
          });
        }
      }
      return;
    }

    // 문/창문 드래그 중이면 해당 벽 위로 투영해서 실시간 폭 업데이트
    if (openingDrag) {
      const targetWall = project.walls.find((w) => w.id === openingDrag.wallId);
      if (targetWall) {
        const proj = projectPointOnWall(raw, targetWall);
        setOpeningDrag({
          ...openingDrag,
          currentOffsetMm: proj.offsetMm,
        });
      }
      return;
    }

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
    if (cameraDragMode) {
      setCameraDragMode(null);
      return;
    }
    if (furnitureResize) {
      setFurnitureResize(null);
      return;
    }
    if (furnitureRotate) {
      setFurnitureRotate(null);
      return;
    }
    if (furnitureDrag) {
      setFurnitureDrag(null);
      setAlignGuides(null);
      return;
    }
    if (openingEditDrag) {
      setOpeningEditDrag(null);
      return;
    }

    if (openingDrag) {
      const targetWall = project.walls.find((w) => w.id === openingDrag.wallId);
      if (targetWall) {
        const wLen = wallLengthMm(targetWall);
        const dragDist = Math.abs(openingDrag.currentOffsetMm - openingDrag.startOffsetMm);
        const isDoor = activeTool === 'door';
        const chosenStyle = isDoor ? selectedDoorStyle : selectedWindowStyle;
        const baseType = isDoor ? 'door' : 'window';

        if (dragDist >= 220) {
          // 드래그한 구간의 정중앙과 폭(50mm 단위 반올림)으로 배치!
          const widthMm = Math.max(
            400,
            Math.min(wLen - 100, Math.round(dragDist / 50) * 50)
          );
          const centerMm = Math.round(
            (openingDrag.startOffsetMm + openingDrag.currentOffsetMm) / 2
          );
          const safeCenter = Math.max(
            widthMm / 2 + 40,
            Math.min(wLen - widthMm / 2 - 40, centerMm)
          );
          addOpening(targetWall.id, baseType, safeCenter, {
            style: chosenStyle,
            widthMm,
          });
        } else {
          // 짧게 클릭만 했을 때는 기본 크기로 깔끔하게 배치
          const preset = getPresetForOpening(baseType, chosenStyle);
          const widthMm = Math.min(wLen - 100, preset.defaultWidthMm);
          const safeCenter = Math.max(
            widthMm / 2 + 40,
            Math.min(wLen - widthMm / 2 - 40, openingDrag.startOffsetMm)
          );
          addOpening(targetWall.id, baseType, safeCenter, {
            style: chosenStyle,
            widthMm,
          });
        }
      }
      setOpeningDrag(null);
    }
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
    const currentDistMm = distanceMm(calibPoints[0], calibPoints[1]);
    const pixelDistance = currentDistMm * underlay.pixelsPerMm;
    applyCalibration(pixelDistance, realMm);
    setCalibPoints([]);
  };

  const fitToContainer = () => {
    const el = containerRef.current;
    if (!el || project.walls.length === 0) {
      setScale(0.032);
      setPan({ x: 55, y: 75 });
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const w of project.walls) {
      minX = Math.min(minX, w.start.x, w.end.x);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      minY = Math.min(minY, w.start.y, w.end.y);
      maxY = Math.max(maxY, w.start.y, w.end.y);
    }
    const planW = Math.max(1000, maxX - minX);
    const planH = Math.max(1000, maxY - minY);
    const pad = 70;
    const availW = Math.max(120, el.clientWidth - pad * 2);
    const availH = Math.max(120, el.clientHeight - pad * 2);
    const nextScale = Math.max(0.012, Math.min(0.25, Math.min(availW / planW, availH / planH)));
    const nextPanX = (el.clientWidth - planW * nextScale) / 2 - minX * nextScale;
    const nextPanY = (el.clientHeight - planH * nextScale) / 2 - minY * nextScale;
    setScale(nextScale);
    setPan({ x: nextPanX, y: nextPanY });
  };

  const resetView = () => {
    fitToContainer();
  };

  const underlayWidthMm =
    underlay.naturalWidth > 0 ? underlay.naturalWidth / underlay.pixelsPerMm : 0;
  const underlayHeightMm =
    underlay.naturalHeight > 0 ? underlay.naturalHeight / underlay.pixelsPerMm : 0;

  // 드래그 중인 문/창문 미리보기 좌표 계산
  const dragPreview = (() => {
    if (!openingDrag) return null;
    const wall = project.walls.find((w) => w.id === openingDrag.wallId);
    if (!wall) return null;
    const len = wallLengthMm(wall);
    if (len <= 0) return null;
    const ux = (wall.end.x - wall.start.x) / len;
    const uy = (wall.end.y - wall.start.y) / len;
    const minOff = Math.min(openingDrag.startOffsetMm, openingDrag.currentOffsetMm);
    const maxOff = Math.max(openingDrag.startOffsetMm, openingDrag.currentOffsetMm);
    const widthMm = Math.round(maxOff - minOff);
    return {
      wall,
      x1: wall.start.x + ux * minOff,
      y1: wall.start.y + uy * minOff,
      x2: wall.start.x + ux * maxOff,
      y2: wall.start.y + uy * maxOff,
      midX: wall.start.x + ux * ((minOff + maxOff) / 2),
      midY: wall.start.y + uy * ((minOff + maxOff) / 2),
      widthMm,
    };
  })();

  const selectionLabel =
    selection?.type === 'furniture'
      ? '가구'
      : selection?.type === 'opening'
        ? '문/창문'
        : selection?.type === 'wall'
          ? '벽'
          : selection?.type === 'room'
            ? '방'
            : null;

  const conflictingFurnitureIds = getConflictingFurnitureIds(project.furniture, project.walls);
  const selectedFurnitureItem =
    selection?.type === 'furniture'
      ? project.furniture.find((f) => f.id === selection.id) ?? null
      : null;
  const selectedFurnitureClearance = selectedFurnitureItem
    ? evaluateFurnitureClearance(selectedFurnitureItem, project.walls, project.furniture)
    : null;

  return (
    <div ref={containerRef} className="relative w-full h-full bg-slate-950 overflow-hidden select-none">
      {/* 상단 안내 배지 + 선택 삭제 빠른 버튼 */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-xs font-semibold text-slate-200 shadow">
            2D 평면도 편집기 (mm)
          </span>
          {activeTool === 'select' && (
            <span className="px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-700 text-[11px] text-slate-300">
              벽·문·창문을 눌러 선택하고 Delete 키로 바로 삭제할 수 있어
            </span>
          )}
          {activeTool === 'eraser' && (
            <span className="px-2.5 py-1 rounded-md bg-rose-950/90 border border-rose-500/50 text-xs font-semibold text-rose-200">
              지우개 모드: 지우고 싶은 벽·문·창문을 클릭하면 바로 삭제돼! (실수하면 되돌리기 버튼)
            </span>
          )}
          {activeTool === 'wall' && (
            <span className="px-2.5 py-1 rounded-md bg-violet-950/90 border border-violet-500/40 text-xs text-violet-200">
              {wallStart
                ? '끝점을 클릭해 벽을 완성해 (ESC 끊기 · Shift 사선/직각 전환)'
                : '새 벽을 세울 시작점을 클릭해'}
            </span>
          )}
          {activeTool === 'door' && (
            <span className="px-2.5 py-1 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-xs text-emerald-200">
              아래에서 문 종류를 고른 뒤, 벽 위에서 쭉 드래그해서 놓으면 그 크기로 문이 생겨!
            </span>
          )}
          {activeTool === 'window' && (
            <span className="px-2.5 py-1 rounded-md bg-sky-950/90 border border-sky-500/40 text-xs text-sky-200">
              아래에서 창문 종류를 고른 뒤, 벽 위에서 쭉 드래그해서 놓으면 그 크기로 창문이 생겨!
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
                ? '축척 기준이 될 첫 번째 점을 찍어'
                : calibPoints.length === 1
                  ? '두 번째 점을 찍어'
                  : '아래에서 실제 길이(mm)를 입력하고 적용해'}
            </span>
          )}
        </div>

        {/* 선택된 가구 복제/회전/같은종류선택 + 삭제 빠른 버튼 */}
        {selectionLabel && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {selectedFurnitureItem && (
              <>
                <button
                  type="button"
                  onClick={() => duplicateFurniture(selectedFurnitureItem.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg"
                  title="같은 가구·조명 복제 (Ctrl+C / Ctrl+V / Ctrl+D)"
                >
                  <Copy className="w-3.5 h-3.5" /> 복제 (Ctrl+D)
                </button>
                {project.furniture.filter((f) => f.category === selectedFurnitureItem.category)
                  .length >= 2 && (
                  <button
                    type="button"
                    onClick={() => selectSameCategoryFurniture(selectedFurnitureItem.id)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white shadow-lg"
                    title="같은 종류 조명·가구를 한 번에 선택해서 줄 맞추기(정렬)"
                  >
                    같은 종류 모두 선택 (
                    {
                      project.furniture.filter(
                        (f) => f.category === selectedFurnitureItem.category
                      ).length
                    }
                    )
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => rotateFurniture(selectedFurnitureItem.id, 90)}
                  title="선택한 가구·조명을 90° 시계 방향으로 회전 (단축키: R)"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white shadow-lg"
                >
                  <RotateCw className="w-3.5 h-3.5" /> 90° 회전
                </button>
                <button
                  type="button"
                  onClick={() => toggleFlipFurniture(selectedFurnitureItem.id)}
                  title="L자 소파·싱크대·책상 등의 좌우 방향을 반전"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> 좌우 반전
                </button>
              </>
            )}
            <button
              type="button"
              onClick={deleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {selectedFurnitureIds.length > 1
                ? `${selectedFurnitureIds.length}개 일괄 삭제 (Del)`
                : `선택된 ${selectionLabel} 삭제 (Del)`}
            </button>
          </div>
        )}

        {/* ★ 다중 선택 시 정렬(Align) & 등간격 배치 바 (Shift+클릭 또는 같은 종류 모두 선택) */}
        {selectedFurnitureIds.length >= 2 && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 bg-slate-900/95 border border-amber-400/60 rounded-lg px-2 py-1.5 shadow-2xl">
            <span className="text-[11px] font-bold text-amber-300 px-1">
              정렬 ({selectedFurnitureIds.length}개):
            </span>
            <button
              type="button"
              onClick={() => alignSelectedFurniture('centerY')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-amber-600/40 border border-slate-700 text-[11px] font-semibold text-white"
              title="선택한 항목들을 가로 일렬(같은 높이 Y)로 맞춤"
            >
              ↔ 가로 일렬
            </button>
            <button
              type="button"
              onClick={() => alignSelectedFurniture('centerX')}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-amber-600/40 border border-slate-700 text-[11px] font-semibold text-white"
              title="선택한 항목들을 세로 일렬(같은 위치 X)로 맞춤"
            >
              ↕ 세로 일렬
            </button>
            <button
              type="button"
              onClick={() => alignSelectedFurniture('left')}
              className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200"
              title="왼쪽 끝선 맞춤"
            >
              ⬅ 좌
            </button>
            <button
              type="button"
              onClick={() => alignSelectedFurniture('right')}
              className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200"
              title="오른쪽 끝선 맞춤"
            >
              우 ➡
            </button>
            <button
              type="button"
              onClick={() => alignSelectedFurniture('top')}
              className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200"
              title="위쪽 끝선 맞춤"
            >
              ⬆ 상
            </button>
            <button
              type="button"
              onClick={() => alignSelectedFurniture('bottom')}
              className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200"
              title="아래쪽 끝선 맞춤"
            >
              하 ⬇
            </button>
            {selectedFurnitureIds.length >= 3 && (
              <>
                <span className="w-px h-4 bg-slate-700 mx-0.5" />
                <button
                  type="button"
                  onClick={() => alignSelectedFurniture('distributeX')}
                  className="px-2 py-1 rounded bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-[11px] font-semibold text-sky-200"
                  title="선택한 항목들을 가로 방향으로 완벽히 같은 간격으로 배치"
                >
                  ⋯ 가로 등간격
                </button>
                <button
                  type="button"
                  onClick={() => alignSelectedFurniture('distributeY')}
                  className="px-2 py-1 rounded bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-[11px] font-semibold text-sky-200"
                  title="선택한 항목들을 세로 방향으로 완벽히 같은 간격으로 배치"
                >
                  ⋮ 세로 등간격
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ★ 문 종류 선택 바 (문 배치 도구 활성화 시) */}
      {activeTool === 'door' && (
        <div className="absolute top-12 left-3 z-20 flex flex-wrap items-center gap-1.5 bg-slate-900/95 border border-emerald-500/40 rounded-xl p-2 shadow-2xl">
          {DOOR_PRESETS.map((preset) => {
            const active = selectedDoorStyle === preset.style;
            return (
              <button
                key={preset.style}
                type="button"
                onClick={() => setSelectedDoorStyle(preset.style)}
                className={`px-2.5 py-1.5 rounded-lg text-left transition border ${
                  active
                    ? 'bg-emerald-600/30 border-emerald-400 text-white shadow'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.color2D }}
                  />
                  {preset.label}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">{preset.shortDesc}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* ★ 창문 종류 선택 바 (창문 배치 도구 활성화 시) */}
      {activeTool === 'window' && (
        <div className="absolute top-12 left-3 z-20 flex flex-wrap items-center gap-1.5 bg-slate-900/95 border border-sky-500/40 rounded-xl p-2 shadow-2xl">
          {WINDOW_PRESETS.map((preset) => {
            const active = selectedWindowStyle === preset.style;
            return (
              <button
                key={preset.style}
                type="button"
                onClick={() => setSelectedWindowStyle(preset.style)}
                className={`px-2.5 py-1.5 rounded-lg text-left transition border ${
                  active
                    ? 'bg-sky-600/30 border-sky-400 text-white shadow'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.color2D }}
                  />
                  {preset.label}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">{preset.shortDesc}</div>
              </button>
            );
          })}
        </div>
      )}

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

      {/* 하단 좌표 & 줌 컨트롤 */}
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

      {/* 메인 SVG 캔버스 (PC 마우스 + 태블릿 터치/펜슬 PointerEvent 완벽 지원) */}
      <svg
        ref={svgRef}
        className={`w-full h-full touch-none ${
          isPanning
            ? 'cursor-grabbing'
            : activeTool === 'select'
              ? 'cursor-default'
              : 'cursor-crosshair'
        }`}
        onWheel={handleWheel}
        onPointerDown={handleMouseDown}
        onPointerMove={handleMouseMove}
        onPointerUp={handleMouseUp}
        onPointerCancel={handleMouseUp}
        onPointerLeave={handleMouseUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <defs>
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

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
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
              <g key={room.id} style={{ pointerEvents: 'none' }}>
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
            const isWallSelected = selection?.type === 'wall' && selection.id === wall.id;
            const hasSelectedOp = selection?.type === 'opening' && selection.wallId === wall.id;
            const len = wallLengthMm(wall);
            const midX = (wall.start.x + wall.end.x) / 2;
            const midY = (wall.start.y + wall.end.y) / 2;
            const dx = wall.end.x - wall.start.x;
            const dy = wall.end.y - wall.start.y;
            const ux = len > 0 ? dx / len : 1;
            const uy = len > 0 ? dy / len : 0;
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
                  stroke={isWallSelected ? '#a78bfa' : hasSelectedOp ? '#cbd5e1' : '#f1f5f9'}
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

                  const preset = getPresetForOpening(op.type, op.style);
                  const opColor = isOpSelected ? '#f472b6' : preset.color2D;

                  return (
                    <g
                      key={op.id}
                      onPointerDown={(e) => {
                        if (activeTool === 'select' && e.button === 0) {
                          e.stopPropagation();
                          setSelection({
                            type: 'opening',
                            wallId: wall.id,
                            openingId: op.id,
                          });
                        }
                      }}
                      className={activeTool === 'select' ? 'cursor-pointer' : ''}
                    >
                      {/* 넓은 투명 클릭 영역 */}
                      <line
                        x1={p1x}
                        y1={p1y}
                        x2={p2x}
                        y2={p2y}
                        stroke="transparent"
                        strokeWidth={Math.max(wall.thicknessMm + 220, 420)}
                      />
                      {/* 벽 뚫린 배경 */}
                      <line
                        x1={p1x}
                        y1={p1y}
                        x2={p2x}
                        y2={p2y}
                        stroke="#0f172a"
                        strokeWidth={Math.max(wall.thicknessMm, 80) + 24}
                      />
                      {/* 개구부 종류별 색상 심볼 */}
                      <line
                        x1={p1x}
                        y1={p1y}
                        x2={p2x}
                        y2={p2y}
                        stroke={opColor}
                        strokeWidth={
                          preset.style === 'open_arch'
                            ? 50
                            : Math.max(wall.thicknessMm * 0.6, 75)
                        }
                        strokeDasharray={
                          preset.style === 'open_arch'
                            ? `${80} ${60}`
                            : preset.style === 'pocket_door'
                              ? `${140} ${50}`
                              : undefined
                        }
                      />
                      {/* 여닫이/현관문 열림 반경 호 */}
                      {(preset.style === 'hinged_door' || preset.style === 'entrance_door') && (
                        <circle
                          cx={p1x}
                          cy={p1y}
                          r={op.widthMm}
                          fill="none"
                          stroke={isOpSelected ? 'rgba(244, 114, 182, 0.5)' : 'rgba(52, 211, 153, 0.28)'}
                          strokeWidth={1.5 / scale}
                          strokeDasharray={`${5 / scale} ${4 / scale}`}
                          style={{ pointerEvents: 'none' }}
                        />
                      )}
                      {/* 선택 시 개구부 폭 표시 + 양끝 크기 조절 / 센터 이동 핸들 */}
                      {isOpSelected && (
                        <>
                          <text
                            x={(p1x + p2x) / 2 + nx * (26 / scale)}
                            y={(p1y + p2y) / 2 + ny * (26 / scale)}
                            textAnchor="middle"
                            fill="#f9a8d4"
                            fontSize={11.5 / scale}
                            fontWeight="700"
                            style={{ pointerEvents: 'none' }}
                          >
                            {preset.label} · 폭 {op.widthMm}mm
                          </text>

                          {/* 왼쪽 끝 크기 조절 핸들 */}
                          <circle
                            cx={p1x}
                            cy={p1y}
                            r={8 / scale}
                            fill="#ffffff"
                            stroke="#ec4899"
                            strokeWidth={2.5 / scale}
                            className="cursor-ew-resize"
                            onPointerDown={(e) => {
                              if (e.button !== 0) return;
                              e.stopPropagation();
                              pushHistorySnapshot();
                              setOpeningEditDrag({
                                wallId: wall.id,
                                openingId: op.id,
                                mode: 'resize-start',
                                anchorEdgeMm: op.offsetMm + op.widthMm / 2,
                                grabDeltaMm: 0,
                                originalWidthMm: op.widthMm,
                              });
                            }}
                          />

                          {/* 오른쪽 끝 크기 조절 핸들 */}
                          <circle
                            cx={p2x}
                            cy={p2y}
                            r={8 / scale}
                            fill="#ffffff"
                            stroke="#ec4899"
                            strokeWidth={2.5 / scale}
                            className="cursor-ew-resize"
                            onPointerDown={(e) => {
                              if (e.button !== 0) return;
                              e.stopPropagation();
                              pushHistorySnapshot();
                              setOpeningEditDrag({
                                wallId: wall.id,
                                openingId: op.id,
                                mode: 'resize-end',
                                anchorEdgeMm: op.offsetMm - op.widthMm / 2,
                                grabDeltaMm: 0,
                                originalWidthMm: op.widthMm,
                              });
                            }}
                          />

                          {/* 가운데 센터 위치 이동 핸들 */}
                          <circle
                            cx={(p1x + p2x) / 2}
                            cy={(p1y + p2y) / 2}
                            r={9 / scale}
                            fill="#ec4899"
                            stroke="#ffffff"
                            strokeWidth={2.5 / scale}
                            className="cursor-move"
                            onPointerDown={(e) => {
                              if (e.button !== 0) return;
                              e.stopPropagation();
                              const rawPt = screenToMm(e.clientX, e.clientY);
                              const proj = projectPointOnWall(rawPt, wall);
                              pushHistorySnapshot();
                              setOpeningEditDrag({
                                wallId: wall.id,
                                openingId: op.id,
                                mode: 'move',
                                anchorEdgeMm: 0,
                                grabDeltaMm: proj.offsetMm - op.offsetMm,
                                originalWidthMm: op.widthMm,
                              });
                            }}
                          />
                        </>
                      )}
                    </g>
                  );
                })}

                {/* 벽 끝점 핸들 */}
                <circle
                  cx={wall.start.x}
                  cy={wall.start.y}
                  r={4.5 / scale}
                  fill={isWallSelected ? '#c4b5fd' : '#64748b'}
                />
                <circle
                  cx={wall.end.x}
                  cy={wall.end.y}
                  r={4.5 / scale}
                  fill={isWallSelected ? '#c4b5fd' : '#64748b'}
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
                    fill={isWallSelected ? 'rgba(109, 40, 217, 0.92)' : 'rgba(15, 23, 42, 0.85)'}
                    stroke={isWallSelected ? '#c4b5fd' : '#334155'}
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

          {/* ★ 3단계: 가구 2D 배치 및 방문 간섭 경고 */}
          {project.furniture.map((item) => {
            const isPrimarySel = selection?.type === 'furniture' && selection.id === item.id;
            const isMultiSel = selectedFurnitureIds.includes(item.id);
            const isSel = isPrimarySel;
            const hasConflict = conflictingFurnitureIds.has(item.id);
            const w = item.dimensionsMm.width;
            const d = item.dimensionsMm.depth;

            return (
              <g
                key={item.id}
                transform={`translate(${item.position.x}, ${item.position.y}) rotate(${item.rotationDeg})`}
                className={activeTool === 'select' ? 'cursor-move' : 'cursor-pointer'}
              >
                <rect
                  x={-w / 2}
                  y={-d / 2}
                  width={w}
                  height={d}
                  rx={40}
                  fill={hasConflict ? 'rgba(239, 68, 68, 0.32)' : item.color}
                  fillOpacity={hasConflict ? 1 : 0.72}
                  stroke={
                    hasConflict
                      ? '#ef4444'
                      : isPrimarySel
                        ? '#38bdf8'
                        : isMultiSel
                          ? '#fbbf24'
                          : '#1e293b'
                  }
                  strokeWidth={(hasConflict || isPrimarySel || isMultiSel ? 3.5 : 2) / scale}
                />
                {/* L자 소파 카우치 방향 2D 시각 표시 */}
                {item.category === 'sofa_l' && (
                  <rect
                    x={item.flippedX ? -w / 2 : w * 0.14}
                    y={-d * 0.1}
                    width={w * 0.36}
                    height={d * 0.6}
                    rx={30}
                    fill="rgba(15, 23, 42, 0.18)"
                    stroke="#0f172a"
                    strokeWidth={1.5 / scale}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {/* 가구 정면 방향 표시선 */}
                <line
                  x1={-w * 0.28}
                  y1={d / 2 - 45}
                  x2={w * 0.28}
                  y2={d / 2 - 45}
                  stroke={hasConflict ? '#fecaca' : '#0f172a'}
                  strokeWidth={3 / scale}
                  style={{ pointerEvents: 'none' }}
                />
                <text
                  x={0}
                  y={-4 / scale}
                  textAnchor="middle"
                  fill={hasConflict ? '#fef2f2' : '#0f172a'}
                  fontSize={10.5 / scale}
                  fontWeight="800"
                  style={{ pointerEvents: 'none' }}
                >
                  {item.name}
                </text>
                <text
                  x={0}
                  y={10 / scale}
                  textAnchor="middle"
                  fill={hasConflict ? '#fecaca' : '#1e293b'}
                  fontSize={9 / scale}
                  fontFamily="monospace"
                  fontWeight="600"
                  style={{ pointerEvents: 'none' }}
                >
                  {hasConflict ? '⚠ 방문 간섭!' : `${w}×${d}`}
                </text>

                {/* ★ 선택 시 가구 마우스 회전 손잡이 + 4방향 크기 조절 핸들 (변기 등 고정형 제외) */}
                {isSel && (
                  <g>
                    {isFurnitureResizable(item.category) && (() => {
                      const rad = (item.rotationDeg * Math.PI) / 180;
                      const ux = Math.cos(rad);
                      const uy = Math.sin(rad);
                      const vx = -uy;
                      const vy = ux;
                      const startResize = (
                        e: React.PointerEvent,
                        edge: 'left' | 'right' | 'top' | 'bottom'
                      ) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        pushHistorySnapshot();
                        let anchorWorld: Point2D;
                        if (edge === 'right') {
                          anchorWorld = {
                            x: item.position.x - ux * (w / 2),
                            y: item.position.y - uy * (w / 2),
                          };
                        } else if (edge === 'left') {
                          anchorWorld = {
                            x: item.position.x + ux * (w / 2),
                            y: item.position.y + uy * (w / 2),
                          };
                        } else if (edge === 'bottom') {
                          anchorWorld = {
                            x: item.position.x - vx * (d / 2),
                            y: item.position.y - vy * (d / 2),
                          };
                        } else {
                          anchorWorld = {
                            x: item.position.x + vx * (d / 2),
                            y: item.position.y + vy * (d / 2),
                          };
                        }
                        setFurnitureResize({
                          id: item.id,
                          edge,
                          anchorWorld,
                          rad,
                          origWidth: w,
                          origDepth: d,
                        });
                      };

                      const hr = 7 / scale;
                      return (
                        <>
                          {/* 좌측 폭 핸들 */}
                          <rect
                            x={-w / 2 - hr}
                            y={-hr}
                            width={hr * 2}
                            height={hr * 2}
                            rx={2 / scale}
                            fill="#ffffff"
                            stroke="#0284c7"
                            strokeWidth={2 / scale}
                            className="cursor-ew-resize"
                            onPointerDown={(e) => startResize(e, 'left')}
                          />
                          {/* 우측 폭 핸들 */}
                          <rect
                            x={w / 2 - hr}
                            y={-hr}
                            width={hr * 2}
                            height={hr * 2}
                            rx={2 / scale}
                            fill="#ffffff"
                            stroke="#0284c7"
                            strokeWidth={2 / scale}
                            className="cursor-ew-resize"
                            onPointerDown={(e) => startResize(e, 'right')}
                          />
                          {/* 상단 세로 핸들 */}
                          <rect
                            x={-hr}
                            y={-d / 2 - hr}
                            width={hr * 2}
                            height={hr * 2}
                            rx={2 / scale}
                            fill="#ffffff"
                            stroke="#0284c7"
                            strokeWidth={2 / scale}
                            className="cursor-ns-resize"
                            onPointerDown={(e) => startResize(e, 'top')}
                          />
                          {/* 하단 세로 핸들 */}
                          <rect
                            x={-hr}
                            y={d / 2 - hr}
                            width={hr * 2}
                            height={hr * 2}
                            rx={2 / scale}
                            fill="#ffffff"
                            stroke="#0284c7"
                            strokeWidth={2 / scale}
                            className="cursor-ns-resize"
                            onPointerDown={(e) => startResize(e, 'bottom')}
                          />
                        </>
                      );
                    })()}

                    <line
                      x1={0}
                      y1={-d / 2}
                      x2={0}
                      y2={-d / 2 - 28 / scale}
                      stroke="#38bdf8"
                      strokeWidth={2 / scale}
                      style={{ pointerEvents: 'none' }}
                    />
                    <circle
                      cx={0}
                      cy={-d / 2 - 28 / scale}
                      r={10 / scale}
                      fill="#0284c7"
                      stroke="#ffffff"
                      strokeWidth={2.2 / scale}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        pushHistorySnapshot();
                        setFurnitureRotate({ id: item.id });
                      }}
                    />
                    <text
                      x={0}
                      y={-d / 2 - 24.5 / scale}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={11 / scale}
                      fontWeight="800"
                      style={{ pointerEvents: 'none' }}
                    >
                      ↻
                    </text>
                    {furnitureRotate?.id === item.id && (
                      <text
                        x={0}
                        y={-d / 2 - 44 / scale}
                        textAnchor="middle"
                        fill="#7dd3fc"
                        fontSize={11 / scale}
                        fontFamily="monospace"
                        fontWeight="700"
                        style={{ pointerEvents: 'none' }}
                      >
                        {item.rotationDeg}°
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* ★ 가구·조명 드래그 시 자석 정렬(Align) 스마트 가이드선 */}
          {alignGuides && (
            <g style={{ pointerEvents: 'none' }}>
              {alignGuides.x && (
                <line
                  x1={alignGuides.x.value}
                  y1={alignGuides.x.fromY}
                  x2={alignGuides.x.value}
                  y2={alignGuides.x.toY}
                  stroke="#fbbf24"
                  strokeWidth={2 / scale}
                  strokeDasharray={`${8 / scale} ${5 / scale}`}
                />
              )}
              {alignGuides.y && (
                <line
                  x1={alignGuides.y.fromX}
                  y1={alignGuides.y.value}
                  x2={alignGuides.y.toX}
                  y2={alignGuides.y.value}
                  stroke="#fbbf24"
                  strokeWidth={2 / scale}
                  strokeDasharray={`${8 / scale} ${5 / scale}`}
                />
              )}
            </g>
          )}

          {/* ★ 선택된 가구의 벽·인접 가구 남은 거리(mm) 동선 치수선 */}
          {selectedFurnitureClearance && (
            <g style={{ pointerEvents: 'none' }}>
              {[
                selectedFurnitureClearance.nearestWallGuide,
                selectedFurnitureClearance.nearestFurnitureGuide,
              ]
                .filter((g): g is NonNullable<typeof g> => Boolean(g))
                .map((guide, idx) => {
                  const mx = (guide.from.x + guide.to.x) / 2;
                  const my = (guide.from.y + guide.to.y) / 2;
                  const isTight = guide.distanceMm < 600;
                  const strokeColor =
                    guide.kind === 'wall'
                      ? '#38bdf8'
                      : isTight
                        ? '#f59e0b'
                        : '#34d399';
                  return (
                    <g key={idx}>
                      <line
                        x1={guide.from.x}
                        y1={guide.from.y}
                        x2={guide.to.x}
                        y2={guide.to.y}
                        stroke={strokeColor}
                        strokeWidth={2 / scale}
                        strokeDasharray={`${6 / scale} ${4 / scale}`}
                      />
                      <circle cx={guide.from.x} cy={guide.from.y} r={3.5 / scale} fill={strokeColor} />
                      <circle cx={guide.to.x} cy={guide.to.y} r={3.5 / scale} fill={strokeColor} />
                      <rect
                        x={mx - 34 / scale}
                        y={my - 9 / scale}
                        width={68 / scale}
                        height={18 / scale}
                        rx={5 / scale}
                        fill="rgba(15, 23, 42, 0.92)"
                        stroke={strokeColor}
                        strokeWidth={1.2 / scale}
                      />
                      <text
                        x={mx}
                        y={my + 3.5 / scale}
                        textAnchor="middle"
                        fill={strokeColor}
                        fontSize={10.5 / scale}
                        fontFamily="monospace"
                        fontWeight="700"
                      >
                        {guide.distanceMm}mm
                      </text>
                    </g>
                  );
                })}
            </g>
          )}

          {/* ★ 2D 평면도 위 실시간 카메라(📷) + 시야각 부채꼴 + 타겟(🎯) 드래그 컨트롤 */}
          {showCameraIn2D && (() => {
            const camX = liveCameraPose.position.x;
            const camY = liveCameraPose.position.y;
            const tgtX = liveCameraPose.target.x;
            const tgtY = liveCameraPose.target.y;
            const angle = Math.atan2(tgtY - camY, tgtX - camX);
            // 35mm 풀프레임 가로 36mm 기준 수평 시야각(hFOV)
            const halfHFov = Math.atan(36 / (2 * Math.max(10, focalLengthMm)));
            const coneLen = Math.max(2200, Math.min(5500, Math.hypot(tgtX - camX, tgtY - camY)));
            const leftX = camX + Math.cos(angle - halfHFov) * coneLen;
            const leftY = camY + Math.sin(angle - halfHFov) * coneLen;
            const rightX = camX + Math.cos(angle + halfHFov) * coneLen;
            const rightY = camY + Math.sin(angle + halfHFov) * coneLen;

            return (
              <g>
                {/* 시야각 부채꼴(FOV Cone) */}
                <polygon
                  points={`${camX},${camY} ${leftX},${leftY} ${rightX},${rightY}`}
                  fill="rgba(56, 189, 248, 0.14)"
                  stroke="rgba(56, 189, 248, 0.55)"
                  strokeWidth={1.5 / scale}
                  strokeDasharray={`${6 / scale} ${4 / scale}`}
                  style={{ pointerEvents: 'none' }}
                />

                {/* 카메라 -> 타겟 시선 점선 */}
                <line
                  x1={camX}
                  y1={camY}
                  x2={tgtX}
                  y2={tgtY}
                  stroke="#fbbf24"
                  strokeWidth={2 / scale}
                  strokeDasharray={`${6 / scale} ${4 / scale}`}
                  style={{ pointerEvents: 'none' }}
                />

                {/* 타겟(바라보는 지점) 드래그 핸들 */}
                <g
                  className="cursor-move"
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    setCameraDragMode('target');
                  }}
                >
                  <circle
                    cx={tgtX}
                    cy={tgtY}
                    r={11 / scale}
                    fill="rgba(245, 158, 11, 0.28)"
                    stroke="#fbbf24"
                    strokeWidth={2.2 / scale}
                  />
                  <circle cx={tgtX} cy={tgtY} r={4 / scale} fill="#fbbf24" />
                  <text
                    x={tgtX}
                    y={tgtY - 15 / scale}
                    textAnchor="middle"
                    fill="#fde68a"
                    fontSize={10 / scale}
                    fontWeight="700"
                    style={{ pointerEvents: 'none' }}
                  >
                    타겟
                  </text>
                </g>

                {/* 카메라 위치 드래그 핸들 */}
                <g
                  className="cursor-move"
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    setCameraDragMode('camera');
                  }}
                >
                  <circle
                    cx={camX}
                    cy={camY}
                    r={13 / scale}
                    fill="#0284c7"
                    stroke="#ffffff"
                    strokeWidth={2.4 / scale}
                  />
                  <text
                    x={camX}
                    y={camY + 4 / scale}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={11 / scale}
                    fontWeight="800"
                    style={{ pointerEvents: 'none' }}
                  >
                    📷
                  </text>
                  <text
                    x={camX}
                    y={camY + 24 / scale}
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize={10 / scale}
                    fontWeight="700"
                    fontFamily="monospace"
                    style={{ pointerEvents: 'none' }}
                  >
                    {focalLengthMm}mm
                  </text>
                </g>
              </g>
            );
          })()}

          {/* ★ 문/창문 드래그 배치 실시간 미리보기 */}
          {dragPreview && (
            <g style={{ pointerEvents: 'none' }}>
              <line
                x1={dragPreview.x1}
                y1={dragPreview.y1}
                x2={dragPreview.x2}
                y2={dragPreview.y2}
                stroke={activeTool === 'door' ? '#34d399' : '#38bdf8'}
                strokeWidth={Math.max(dragPreview.wall.thicknessMm + 80, 240)}
                strokeOpacity={0.85}
                strokeLinecap="round"
              />
              <circle cx={dragPreview.x1} cy={dragPreview.y1} r={7 / scale} fill="#ffffff" />
              <circle cx={dragPreview.x2} cy={dragPreview.y2} r={7 / scale} fill="#ffffff" />
              <g transform={`translate(${dragPreview.midX}, ${dragPreview.midY - 24 / scale})`}>
                <rect
                  x={-48 / scale}
                  y={-11 / scale}
                  width={96 / scale}
                  height={22 / scale}
                  rx={6 / scale}
                  fill={activeTool === 'door' ? '#065f46' : '#075985'}
                  stroke="#ffffff"
                  strokeWidth={1.2 / scale}
                />
                <text
                  x={0}
                  y={4 / scale}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={11.5 / scale}
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  폭 {Math.max(400, Math.round(dragPreview.widthMm / 50) * 50)}mm
                </text>
              </g>
            </g>
          )}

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
              <circle cx={calibPoints[0].x} cy={calibPoints[0].y} r={7 / scale} fill="#f59e0b" />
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
          {cursorMm && activeTool !== 'select' && !openingDrag && (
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
