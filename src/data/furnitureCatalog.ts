import type { FurnitureCategory, FurnitureItem } from '../types/floorplan';

export interface FurniturePreset {
  category: FurnitureCategory;
  name: string;
  group: '거실·침실' | '주방·다이닝' | '수납·서재·기타';
  dimensionsMm: { width: number; depth: number; height: number };
  color: string;
  material: FurnitureItem['material'];
  shortIcon: string;
}

export const FURNITURE_CATALOG: FurniturePreset[] = [
  // 거실·침실
  {
    category: 'bed',
    name: '침대 (퀸)',
    group: '거실·침실',
    dimensionsMm: { width: 1600, depth: 2100, height: 950 },
    color: '#e7e0d5',
    material: 'fabric',
    shortIcon: '🛏',
  },
  {
    category: 'sofa_straight',
    name: '일자 소파',
    group: '거실·침실',
    dimensionsMm: { width: 2400, depth: 950, height: 820 },
    color: '#d6cfc4',
    material: 'fabric',
    shortIcon: '🛋',
  },
  {
    category: 'sofa_l',
    name: 'L자 코너 소파',
    group: '거실·침실',
    dimensionsMm: { width: 2800, depth: 1700, height: 820 },
    color: '#cfc7bc',
    material: 'fabric',
    shortIcon: '🛋',
  },
  {
    category: 'recliner',
    name: '1인 리클라이너',
    group: '거실·침실',
    dimensionsMm: { width: 920, depth: 960, height: 980 },
    color: '#8f7560',
    material: 'leather',
    shortIcon: '💺',
  },
  {
    category: 'tv_stand',
    name: 'TV · 거실장',
    group: '거실·침실',
    dimensionsMm: { width: 2000, depth: 450, height: 1250 },
    color: '#c7a47c',
    material: 'wood',
    shortIcon: '📺',
  },
  // 주방·다이닝
  {
    category: 'dining_table',
    name: '식탁 세트',
    group: '주방·다이닝',
    dimensionsMm: { width: 1850, depth: 850, height: 750 },
    color: '#cfa97e',
    material: 'wood',
    shortIcon: '🍽',
  },
  {
    category: 'kitchen_island',
    name: '주방 아일랜드',
    group: '주방·다이닝',
    dimensionsMm: { width: 2200, depth: 900, height: 880 },
    color: '#f1f3f5',
    material: 'white',
    shortIcon: '🍳',
  },
  {
    category: 'refrigerator',
    name: '냉장고',
    group: '주방·다이닝',
    dimensionsMm: { width: 910, depth: 750, height: 1850 },
    color: '#e5e7eb',
    material: 'metal',
    shortIcon: '🧊',
  },
  // 수납·서재·기타
  {
    category: 'wardrobe',
    name: '옷장 · 붙박이장',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1800, depth: 600, height: 2200 },
    color: '#f3efe8',
    material: 'white',
    shortIcon: '🚪',
  },
  {
    category: 'dresser',
    name: '서랍장',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1200, depth: 450, height: 850 },
    color: '#c9a47a',
    material: 'wood',
    shortIcon: '🗄',
  },
  {
    category: 'desk_set',
    name: '책상 세트',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1400, depth: 700, height: 740 },
    color: '#d4b48c',
    material: 'wood',
    shortIcon: '💻',
  },
  {
    category: 'bookshelf',
    name: '책장 · 선반',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1200, depth: 350, height: 1900 },
    color: '#b88f63',
    material: 'wood',
    shortIcon: '📚',
  },
  {
    category: 'vanity',
    name: '화장대',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1000, depth: 450, height: 1350 },
    color: '#f2ece4',
    material: 'white',
    shortIcon: '🪞',
  },
  {
    category: 'washer_tower',
    name: '세탁기 · 워시타워',
    group: '수납·서재·기타',
    dimensionsMm: { width: 700, depth: 750, height: 1890 },
    color: '#e2e8f0',
    material: 'metal',
    shortIcon: '🫧',
  },
  {
    category: 'partition',
    name: '가벽 · 파티션',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1200, depth: 120, height: 2100 },
    color: '#d6c7b2',
    material: 'wood',
    shortIcon: '🧱',
  },
];

export const FURNITURE_COLORS = [
  { label: '웜화이트', hex: '#f3efe8' },
  { label: '베이지', hex: '#dfd5c5' },
  { label: '내추럴 우드', hex: '#cfa676' },
  { label: '월넛', hex: '#7f5b3f' },
  { label: '라이트그레이', hex: '#cbd5e1' },
  { label: '차콜', hex: '#475569' },
  { label: '세이지', hex: '#9fb59e' },
  { label: '네이비', hex: '#475a75' },
];

export const FURNITURE_MATERIALS: Array<{ id: FurnitureItem['material']; label: string }> = [
  { id: 'wood', label: '우드' },
  { id: 'fabric', label: '패브릭' },
  { id: 'leather', label: '가죽' },
  { id: 'white', label: '화이트' },
  { id: 'metal', label: '메탈' },
];
