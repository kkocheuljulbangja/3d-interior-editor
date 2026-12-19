import type { DoorStyle, OpeningStyle, OpeningType, WindowStyle } from '../types/floorplan';

export interface OpeningPreset {
  style: OpeningStyle;
  baseType: OpeningType;
  category: 'door' | 'window';
  label: string;
  shortDesc: string;
  defaultWidthMm: number;
  defaultHeightMm: number;
  defaultSillHeightMm: number;
  color2D: string;
}

export const DOOR_PRESETS: Array<OpeningPreset & { style: DoorStyle }> = [
  {
    style: 'hinged_door',
    baseType: 'door',
    category: 'door',
    label: '일반 여닫이문',
    shortDesc: '방문·욕실문',
    defaultWidthMm: 900,
    defaultHeightMm: 2100,
    defaultSillHeightMm: 0,
    color2D: '#34d399',
  },
  {
    style: 'open_arch',
    baseType: 'door',
    category: 'door',
    label: '문틀만 (오픈)',
    shortDesc: '문짝 없는 통로',
    defaultWidthMm: 1000,
    defaultHeightMm: 2150,
    defaultSillHeightMm: 0,
    color2D: '#a78bfa',
  },
  {
    style: 'entrance_door',
    baseType: 'door',
    category: 'door',
    label: '현관문',
    shortDesc: '두꺼운 방화 현관문',
    defaultWidthMm: 1000,
    defaultHeightMm: 2150,
    defaultSillHeightMm: 0,
    color2D: '#fb7185',
  },
  {
    style: 'sliding_door',
    baseType: 'sliding_door',
    category: 'door',
    label: '슬라이딩 도어',
    shortDesc: '중문·연동 미닫이',
    defaultWidthMm: 1600,
    defaultHeightMm: 2150,
    defaultSillHeightMm: 0,
    color2D: '#f59e0b',
  },
  {
    style: 'pocket_door',
    baseType: 'sliding_door',
    category: 'door',
    label: '포켓 미닫이',
    shortDesc: '벽 속으로 들어가는 문',
    defaultWidthMm: 950,
    defaultHeightMm: 2100,
    defaultSillHeightMm: 0,
    color2D: '#fbbf24',
  },
];

export const WINDOW_PRESETS: Array<OpeningPreset & { style: WindowStyle }> = [
  {
    style: 'standard_window',
    baseType: 'window',
    category: 'window',
    label: '일반 이중창',
    shortDesc: '기본 침실·서재 창',
    defaultWidthMm: 1600,
    defaultHeightMm: 1300,
    defaultSillHeightMm: 850,
    color2D: '#38bdf8',
  },
  {
    style: 'full_window',
    baseType: 'window',
    category: 'window',
    label: '통창 (전면창)',
    shortDesc: '바닥부터 천장 근처 대형창',
    defaultWidthMm: 3200,
    defaultHeightMm: 2100,
    defaultSillHeightMm: 100,
    color2D: '#0ea5e9',
  },
  {
    style: 'small_window',
    baseType: 'window',
    category: 'window',
    label: '작은 환기창',
    shortDesc: '욕실·다용도실 상단 창',
    defaultWidthMm: 800,
    defaultHeightMm: 600,
    defaultSillHeightMm: 1500,
    color2D: '#67e8f9',
  },
  {
    style: 'balcony_window',
    baseType: 'window',
    category: 'window',
    label: '발코니 분합창',
    shortDesc: '바닥 닿는 대형 미닫이창',
    defaultWidthMm: 2200,
    defaultHeightMm: 2100,
    defaultSillHeightMm: 0,
    color2D: '#60a5fa',
  },
];

export const ALL_OPENING_PRESETS: OpeningPreset[] = [...DOOR_PRESETS, ...WINDOW_PRESETS];

export function getPresetForOpening(type: OpeningType, style?: OpeningStyle): OpeningPreset {
  if (style) {
    const found = ALL_OPENING_PRESETS.find((p) => p.style === style);
    if (found) return found;
  }
  if (type === 'sliding_door') return DOOR_PRESETS[3];
  if (type === 'window') return WINDOW_PRESETS[0];
  return DOOR_PRESETS[0];
}
