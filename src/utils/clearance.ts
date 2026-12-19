import type { FurnitureItem, Point2D, Wall } from '../types/floorplan';
import { getPresetForOpening } from '../data/openingCatalog';
import { projectPointOnWall, wallLengthMm } from './geometry';

export interface ClearanceGuide {
  from: Point2D;
  to: Point2D;
  distanceMm: number;
  kind: 'wall' | 'furniture';
}

export interface FurnitureCheckResult {
  doorConflict: boolean;
  conflictDoorLabels: string[];
  nearestWallGuide: ClearanceGuide | null;
  nearestFurnitureGuide: ClearanceGuide | null;
}

/** 회전된 가구의 2D 평면 바운딩 박스(AABB) 계산 */
export function getFurnitureBounds2D(item: FurnitureItem) {
  const rad = (item.rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const halfW = (item.dimensionsMm.width * cos + item.dimensionsMm.depth * sin) / 2;
  const halfD = (item.dimensionsMm.width * sin + item.dimensionsMm.depth * cos) / 2;
  return {
    minX: item.position.x - halfW,
    maxX: item.position.x + halfW,
    minY: item.position.y - halfD,
    maxY: item.position.y + halfD,
    halfW,
    halfD,
  };
}

/** 점과 AABB 사각형 사이의 최단 거리 및 사각형 경계 위의 가장 가까운 점 */
function closestPointOnRect(pt: Point2D, rect: { minX: number; maxX: number; minY: number; maxY: number }) {
  const cx = Math.max(rect.minX, Math.min(rect.maxX, pt.x));
  const cy = Math.max(rect.minY, Math.min(rect.maxY, pt.y));
  return { point: { x: cx, y: cy }, dist: Math.hypot(pt.x - cx, pt.y - cy) };
}

/**
 * 선택된 가구에 대해:
 * 1) 방문(여닫이문·현관문) 열림 반경과의 간섭 여부
 * 2) 가장 가까운 벽까지의 남은 거리(mm)
 * 3) 가장 가까운 인접 가구까지의 남은 통로 폭(mm)
 */
export function evaluateFurnitureClearance(
  item: FurnitureItem,
  walls: Wall[],
  allFurniture: FurnitureItem[]
): FurnitureCheckResult {
  const rect = getFurnitureBounds2D(item);
  const center: Point2D = { x: item.position.x, y: item.position.y };

  // 1. 방문 열림 반경 간섭 판정
  let doorConflict = false;
  const conflictDoorLabels: string[] = [];

  for (const wall of walls) {
    const wLen = wallLengthMm(wall);
    if (wLen <= 0) continue;
    const ux = (wall.end.x - wall.start.x) / wLen;
    const uy = (wall.end.y - wall.start.y) / wLen;

    for (const op of wall.openings) {
      const preset = getPresetForOpening(op.type, op.style);
      if (preset.style !== 'hinged_door' && preset.style !== 'entrance_door') continue;

      const hinge: Point2D = {
        x: wall.start.x + ux * (op.offsetMm - op.widthMm / 2),
        y: wall.start.y + uy * (op.offsetMm - op.widthMm / 2),
      };
      const { dist } = closestPointOnRect(hinge, rect);
      if (dist < op.widthMm - 30) {
        doorConflict = true;
        conflictDoorLabels.push(`${preset.label}(${op.widthMm}mm)`);
      }
    }
  }

  // 2. 가장 가까운 벽까지의 남은 거리(mm)
  let nearestWallGuide: ClearanceGuide | null = null;
  let bestWallDist = Infinity;

  for (const wall of walls) {
    const proj = projectPointOnWall(center, wall);
    const { point: rectPt, dist: edgeToWallCenter } = closestPointOnRect(proj.projected, rect);
    const clearDist = Math.max(0, Math.round(edgeToWallCenter - wall.thicknessMm / 2));
    if (clearDist < bestWallDist && edgeToWallCenter < 4500) {
      bestWallDist = clearDist;
      nearestWallGuide = {
        from: rectPt,
        to: proj.projected,
        distanceMm: clearDist,
        kind: 'wall',
      };
    }
  }

  // 3. 가장 가까운 다른 가구까지의 남은 통로 폭(mm)
  let nearestFurnitureGuide: ClearanceGuide | null = null;
  let bestFurnDist = Infinity;

  for (const other of allFurniture) {
    if (other.id === item.id) continue;
    const oRect = getFurnitureBounds2D(other);
    const dx = Math.max(0, Math.max(rect.minX - oRect.maxX, oRect.minX - rect.maxX));
    const dy = Math.max(0, Math.max(rect.minY - oRect.maxY, oRect.minY - rect.maxY));
    const gap = Math.round(Math.hypot(dx, dy));
    if (gap < bestFurnDist && gap < 4000) {
      bestFurnDist = gap;
      const otherCenter = { x: other.position.x, y: other.position.y };
      const p1 = closestPointOnRect(otherCenter, rect).point;
      const p2 = closestPointOnRect(p1, oRect).point;
      nearestFurnitureGuide = {
        from: p1,
        to: p2,
        distanceMm: gap,
        kind: 'furniture',
      };
    }
  }

  return {
    doorConflict,
    conflictDoorLabels,
    nearestWallGuide,
    nearestFurnitureGuide,
  };
}

/** 도면 전체에서 방문 간섭 중인 가구 ID 집합 계산 */
export function getConflictingFurnitureIds(
  furniture: FurnitureItem[],
  walls: Wall[]
): Set<string> {
  const set = new Set<string>();
  for (const item of furniture) {
    const res = evaluateFurnitureClearance(item, walls, furniture);
    if (res.doorConflict) set.add(item.id);
  }
  return set;
}

/** 점이 회전된 가구 영역 안에 있는지 판정 */
export function isPointInFurniture(pt: Point2D, item: FurnitureItem): boolean {
  const dx = pt.x - item.position.x;
  const dy = pt.y - item.position.y;
  const rad = (-item.rotationDeg * Math.PI) / 180;
  const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
  const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
  return (
    Math.abs(localX) <= item.dimensionsMm.width / 2 + 40 &&
    Math.abs(localY) <= item.dimensionsMm.depth / 2 + 40
  );
}
