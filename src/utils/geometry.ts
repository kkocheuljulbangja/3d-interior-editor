import type { Point2D, Wall } from '../types/floorplan';

/** 두 점 사이의 거리 (mm) */
export function distanceMm(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** 벽의 길이 (mm, 반올림) */
export function wallLengthMm(wall: Pick<Wall, 'start' | 'end'>): number {
  return Math.round(distanceMm(wall.start, wall.end));
}

/** 벽의 각도 (라디안) */
export function wallAngleRad(wall: Pick<Wall, 'start' | 'end'>): number {
  return Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
}

/** 벽의 각도 (도, 0~360) */
export function wallAngleDeg(wall: Pick<Wall, 'start' | 'end'>): number {
  const deg = (wallAngleRad(wall) * 180) / Math.PI;
  return Math.round(((deg % 360) + 360) % 360);
}

/** 격자 스냅 (기본 50mm) */
export function snapToGrid(p: Point2D, gridMm = 50): Point2D {
  return {
    x: Math.round(p.x / gridMm) * gridMm,
    y: Math.round(p.y / gridMm) * gridMm,
  };
}

/** 직각 스냅 (시작점 기준으로 수평/수직 중 가까운 축으로 정렬) */
export function snapOrthogonal(start: Point2D, current: Point2D): Point2D {
  const dx = Math.abs(current.x - start.x);
  const dy = Math.abs(current.y - start.y);
  if (dx >= dy) {
    return { x: current.x, y: start.y };
  }
  return { x: start.x, y: current.y };
}

/** 기존 벽들의 끝점 중 가까운 점 찾기 (자석 스냅) */
export function findNearestEndpoint(
  point: Point2D,
  walls: Wall[],
  thresholdMm = 180
): Point2D | null {
  let nearest: Point2D | null = null;
  let minDist = thresholdMm;

  for (const w of walls) {
    for (const pt of [w.start, w.end]) {
      const d = distanceMm(point, pt);
      if (d < minDist) {
        minDist = d;
        nearest = { x: pt.x, y: pt.y };
      }
    }
  }
  return nearest;
}

/** 점과 선분 사이의 최단 거리와 투영 위치(시작점으로부터의 mm 거리) 계산 */
export function projectPointOnWall(
  point: Point2D,
  wall: Wall
): { distance: number; offsetMm: number; projected: Point2D } {
  const vx = wall.end.x - wall.start.x;
  const vy = wall.end.y - wall.start.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) {
    return {
      distance: distanceMm(point, wall.start),
      offsetMm: 0,
      projected: { ...wall.start },
    };
  }
  const t = Math.max(
    0,
    Math.min(1, ((point.x - wall.start.x) * vx + (point.y - wall.start.y) * vy) / lenSq)
  );
  const projected = {
    x: wall.start.x + t * vx,
    y: wall.start.y + t * vy,
  };
  return {
    distance: distanceMm(point, projected),
    offsetMm: Math.round(t * Math.sqrt(lenSq)),
    projected,
  };
}

/** 벽의 길이를 지정한 mm로 바꿀 때 새로운 끝점 좌표 계산 */
export function resizeWallEnd(wall: Wall, newLengthMm: number): Point2D {
  const safeLen = Math.max(100, newLengthMm);
  const angle = wallAngleRad(wall);
  return {
    x: Math.round(wall.start.x + Math.cos(angle) * safeLen),
    y: Math.round(wall.start.y + Math.sin(angle) * safeLen),
  };
}

/** 다각형 면적 계산 (제곱미터 ㎡) - 신발끈 공식 */
export function polygonAreaSqm(polygon: Point2D[]): number {
  if (polygon.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2 / 1_000_000;
}

/** 다각형 중심점(무게중심 근사) 계산 */
export function polygonCentroid(polygon: Point2D[]): Point2D {
  if (polygon.length === 0) return { x: 0, y: 0 };
  const sum = polygon.reduce(
    (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
    { x: 0, y: 0 }
  );
  return {
    x: sum.x / polygon.length,
    y: sum.y / polygon.length,
  };
}

/** 간단한 고유 ID 생성 */
export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/** 점이 다각형 내부에 있는지 판정 (Ray-casting) */
export function isPointInPolygon(pt: Point2D, polygon: Point2D[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
