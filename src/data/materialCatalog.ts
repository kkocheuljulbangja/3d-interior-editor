export interface WallMaterialOption {
  id: string;
  label: string;
  color: string;
  roughness: number;
}

export interface FloorMaterialOption {
  id: string;
  label: string;
  baseColor: string;
  pattern:
    | 'tile'
    | 'plank'
    | 'herringbone'
    | 'marble'
    | 'small_tile'
    | 'terrazzo'
    | 'wood_tile'
    | 'hexagon';
  accentColor: string;
  roughness: number;
  repeatScale: number; // 1m당 반복 비율
}

export type LightingPreset = 'daylight' | 'neutral' | 'warm';

export interface LightingConfig {
  id: LightingPreset;
  label: string;
  kelvin: string;
  ambientColor: string;
  dirColor: string;
  bgColor: string;
}

export const WALL_MATERIALS: WallMaterialOption[] = [
  { id: 'warm-white', label: '웜화이트', color: '#f5f1ea', roughness: 0.88 },
  { id: 'light-gray', label: '라이트그레이', color: '#e2e6ec', roughness: 0.86 },
  { id: 'beige', label: '크림 베이지', color: '#eadec9', roughness: 0.88 },
  { id: 'point-sage', label: '세이지 그린', color: '#c4d2c3', roughness: 0.85 },
  { id: 'point-navy', label: '딥 네이비', color: '#475a75', roughness: 0.82 },
  { id: 'point-terracotta', label: '웜 테라코타', color: '#d4a38d', roughness: 0.86 },
];

export const FLOOR_MATERIALS: FloorMaterialOption[] = [
  {
    id: 'beige-porcelain',
    label: '베이지 포세린 타일',
    baseColor: '#dfd7c9',
    accentColor: '#c7bdb0',
    pattern: 'tile',
    roughness: 0.45,
    repeatScale: 1.6,
  },
  {
    id: 'natural-wood',
    label: '내추럴 강마루',
    baseColor: '#d1a878',
    accentColor: '#b58756',
    pattern: 'plank',
    roughness: 0.65,
    repeatScale: 1.2,
  },
  {
    id: 'walnut-wood',
    label: '월넛 마루',
    baseColor: '#876143',
    accentColor: '#66452c',
    pattern: 'plank',
    roughness: 0.62,
    repeatScale: 1.2,
  },
  {
    id: 'herringbone',
    label: '헤링본 마루',
    baseColor: '#c79a68',
    accentColor: '#a67948',
    pattern: 'herringbone',
    roughness: 0.62,
    repeatScale: 1.4,
  },
  {
    id: 'light-marble',
    label: '화이트 비앙코',
    baseColor: '#eef0f3',
    accentColor: '#cfd5df',
    pattern: 'marble',
    roughness: 0.32,
    repeatScale: 1.1,
  },
  {
    id: 'gray-tile',
    label: '그레이 타일',
    baseColor: '#b9c0c9',
    accentColor: '#959ea9',
    pattern: 'small_tile',
    roughness: 0.55,
    repeatScale: 2.4,
  },
  {
    id: 'black-porcelain',
    label: '블랙 포세린 타일',
    baseColor: '#2d3138',
    accentColor: '#1b1e24',
    pattern: 'tile',
    roughness: 0.42,
    repeatScale: 1.6,
  },
  {
    id: 'terrazzo-tile',
    label: '테라조 타일',
    baseColor: '#e5e2dc',
    accentColor: '#8d8880',
    pattern: 'terrazzo',
    roughness: 0.48,
    repeatScale: 1.8,
  },
  {
    id: 'wood-tile',
    label: '베란다 우드 타일',
    baseColor: '#b98f64',
    accentColor: '#7a593a',
    pattern: 'wood_tile',
    roughness: 0.58,
    repeatScale: 1.5,
  },
  {
    id: 'hexa-tile',
    label: '육각 헥사곤 타일',
    baseColor: '#d3d8de',
    accentColor: '#8b949e',
    pattern: 'hexagon',
    roughness: 0.52,
    repeatScale: 2.2,
  },
];

export const LIGHTING_PRESETS: LightingConfig[] = [
  {
    id: 'daylight',
    label: '주광색',
    kelvin: '6000K',
    ambientColor: '#eef5ff',
    dirColor: '#ffffff',
    bgColor: '#1e293b',
  },
  {
    id: 'neutral',
    label: '주백색',
    kelvin: '4200K',
    ambientColor: '#fff9ef',
    dirColor: '#fff6e5',
    bgColor: '#1f2937',
  },
  {
    id: 'warm',
    label: '전구색',
    kelvin: '3000K',
    ambientColor: '#ffe8c6',
    dirColor: '#ffd7a3',
    bgColor: '#23202a',
  },
];

export function getWallMaterial(id: string): WallMaterialOption {
  return WALL_MATERIALS.find((m) => m.id === id) ?? WALL_MATERIALS[0];
}

export function getFloorMaterial(id: string): FloorMaterialOption {
  return FLOOR_MATERIALS.find((m) => m.id === id) ?? FLOOR_MATERIALS[0];
}

export function getLightingPreset(id: LightingPreset): LightingConfig {
  return LIGHTING_PRESETS.find((l) => l.id === id) ?? LIGHTING_PRESETS[1];
}
