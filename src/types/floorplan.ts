export type OpeningType = 'door' | 'window' | 'sliding_door';

export type DoorStyle =
  | 'hinged_door'
  | 'open_arch'
  | 'entrance_door'
  | 'sliding_door'
  | 'pocket_door';

export type WindowStyle =
  | 'standard_window'
  | 'full_window'
  | 'small_window'
  | 'balcony_window';

export type OpeningStyle = DoorStyle | WindowStyle;

export interface Point2D {
  x: number; // mm
  y: number; // mm
}

export interface Opening {
  id: string;
  type: OpeningType;
  /** 세부 문/창문 종류 (일반 여닫이, 문틀만, 현관문, 슬라이딩, 포켓, 이중창, 통창, 환기창, 분합창) */
  style?: OpeningStyle;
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
  /** 벽 앞면(+Z) 개별 벽지 ID (미지정 시 materialId 사용) */
  materialIdFront?: string;
  /** 벽 뒷면(-Z) 개별 벽지 ID (미지정 시 materialId 사용) */
  materialIdBack?: string;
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
  | 'bed_single'
  | 'sofa_straight'
  | 'sofa_l'
  | 'recliner'
  | 'tv_stand'
  | 'coffee_table'
  | 'side_table'
  | 'rug'
  | 'potted_plant'
  | 'air_conditioner'
  | 'dining_table'
  | 'kitchen_island'
  | 'kitchen_sink'
  | 'kitchen_upper_cabinet'
  | 'kitchen_tall_cabinet'
  | 'bar_stool_table'
  | 'refrigerator'
  | 'kimchi_fridge'
  | 'wardrobe'
  | 'dresser'
  | 'desk_set'
  | 'desk_l'
  | 'bookshelf'
  | 'display_cabinet'
  | 'shoe_cabinet'
  | 'system_hanger'
  | 'console_table'
  | 'floor_lamp'
  | 'vanity'
  | 'washer_tower'
  | 'partition'
  | 'toilet'
  | 'vanity_sink'
  | 'bathtub'
  | 'shower_glass'
  | 'bath_mirror'
  | 'wall_cabinet'
  | 'downlight'
  | 't5_indirect'
  | 'pendant_light'
  | 'wall_sconce'
  | 'curtain_sheer'
  | 'curtain_blackout'
  | 'blind_venetian'
  | 'full_mirror'
  // 국내외 유명 디자이너·브랜드 스타일 18종
  | 'sofa_modular_low'
  | 'sofa_curved_boucle'
  | 'sofa_swing_fabric'
  | 'lounge_chair_ottoman'
  | 'accent_chair_boucle'
  | 'bed_hotel_wide'
  | 'bed_platform_wood'
  | 'bed_bunk'
  | 'daybed_minimal'
  | 'dining_oval_ceramic'
  | 'dining_round_marble'
  | 'coffee_table_round_wood'
  | 'sideboard_midcentury'
  | 'pendant_ph5'
  | 'floor_lamp_arco'
  | 'table_lamp_mushroom'
  | 'arch_full_mirror'
  | 'fireplace_electric';

export interface FurnitureItem {
  id: string;
  category: FurnitureCategory;
  name: string;
  position: { x: number; y: number; z: number };
  rotationDeg: number;
  /** L자 소파 등 좌우 반전 여부 */
  flippedX?: boolean;
  dimensionsMm: { width: number; depth: number; height: number };
  color: string;
  material: 'wood' | 'fabric' | 'leather' | 'white' | 'metal';
  /** 조명 기구 전용 밝기 배율 (0.2 ~ 3.0, 기본 1.2) */
  lightIntensity?: number;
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
  | 'eraser'
  | 'wall'
  | 'door'
  | 'window'
  | 'room'
  | 'calibrate';

export type SelectionTarget =
  | { type: 'wall'; id: string; side?: 'front' | 'back' | 'both' }
  | { type: 'room'; id: string }
  | { type: 'opening'; wallId: string; openingId: string }
  | { type: 'furniture'; id: string }
  | null;

export type LayoutSlotKey = 'A' | 'B' | 'C';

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
  dailyRenderLimit: number;
  dailyRenderRemaining: number;
  pinRequired: boolean;
  lastImage: {
    dataUrl: string;
    mimeType: string;
    width: number;
    height: number;
  } | null;
}

export type RenderQuality = 'draft' | 'final';

export interface RenderHistoryItem {
  id: string;
  createdAt: string;
  styleMemo: string;
  lightingLabel: string;
  quality: RenderQuality;
  originalSnapshotUrl: string;
  renderedImageUrl: string;
  usedModel: string;
}
