export type OpeningType = 'door' | 'window' | 'sliding_door';

export interface Point2D {
  x: number; // mm
  y: number; // mm
}

export interface Opening {
  id: string;
  type: OpeningType;
  /** 벽 시작점(start)으로부터 개구부 중심까지의 거리 (mm) */
  offsetMm: number;
  widthMm: number;
  heightMm: number;
  /** 창틀 하단 높이 (문은 0, 창문 예: 900mm) */
  sillHeightMm: number;
  swingDirection?: 'in-left' | 'in-right' | 'out-left' | 'out-right';
}

export interface Wall {
  id: string;
  start: Point2D;
  end: Point2D;
  thicknessMm: number;
  materialId: string;
  openings: Opening[];
}

export interface Room {
  id: string;
  name: string;
  polygon: Point2D[];
  floorMaterialId: string;
}

export type FurnitureCategory =
  | 'bed'
  | 'sofa_straight'
  | 'sofa_l'
  | 'recliner'
  | 'tv_stand'
  | 'dining_table'
  | 'kitchen_island'
  | 'refrigerator'
  | 'wardrobe'
  | 'dresser'
  | 'desk_set'
  | 'bookshelf'
  | 'vanity'
  | 'washer_tower'
  | 'partition';

export interface FurnitureItem {
  id: string;
  category: FurnitureCategory;
  name: string;
  position: { x: number; y: number; z: number };
  rotationDeg: number;
  dimensionsMm: { width: number; depth: number; height: number };
  color: string;
  material: 'wood' | 'fabric' | 'leather' | 'white' | 'metal';
}

export interface UnderlayState {
  dataUrl: string | null;
  naturalWidth: number;
  naturalHeight: number;
  /** 이미지 좌상단 기준 mm 위치 */
  offsetXMm: number;
  offsetYMm: number;
  /** mm 당 픽셀 수 (예: 0.1이면 1000mm = 100px) */
  pixelsPerMm: number;
  opacity: number;
  visible: boolean;
}

export interface FloorPlanProject {
  version: '1.0';
  meta: {
    name: string;
    unit: 'mm';
    ceilingHeightMm: number;
    scalePixelPerMm: number | null;
    underlayOpacity?: number;
  };
  walls: Wall[];
  rooms: Room[];
  furniture: FurnitureItem[];
}

export type EditorTool =
  | 'select'
  | 'wall'
  | 'door'
  | 'window'
  | 'room'
  | 'calibrate';

export type SelectionTarget =
  | { type: 'wall'; id: string }
  | { type: 'room'; id: string }
  | { type: 'opening'; wallId: string; openingId: string }
  | null;

export interface AiDimensionQuestion {
  id: string;
  targetRoomName: string;
  question: string;
  estimatedText: string;
  answer: string;
}

export interface AiAnalysisState {
  isAnalyzing: boolean;
  summary: string | null;
  error: string | null;
  errorCode: string | null;
  questions: AiDimensionQuestion[];
  serverHasApiKey: boolean | null;
  serverReachable: boolean | null;
  lastImage: {
    dataUrl: string;
    mimeType: string;
    width: number;
    height: number;
  } | null;
}
