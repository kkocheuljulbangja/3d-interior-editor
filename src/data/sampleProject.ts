import type { FloorPlanProject } from '../types/floorplan';

/**
 * SPEC.md 2장 테스트 기준 도면 치수 반영 샘플
 * - 천장고: 2300mm
 * - 거실: 4800 x 5470mm
 * - 방4(서재): 2400 x 5200mm
 * - 방3(우측 끝방): 3300 x 4300mm (우측 외벽 사선 구조 포함)
 * - 안방확장: 3000 x 2800mm
 */
export const SAMPLE_PROJECT: FloorPlanProject = {
  version: '1.0',
  meta: {
    name: '테스트 아파트 샘플 (사선 외벽 포함)',
    unit: 'mm',
    ceilingHeightMm: 2300,
    scalePixelPerMm: null,
    underlayOpacity: 0.45,
  },
  walls: [
    // 방4(서재) 2400 x 5200
    {
      id: 'w_study_top',
      start: { x: 0, y: 0 },
      end: { x: 2400, y: 0 },
      thicknessMm: 180,
      materialId: 'warm-white',
      openings: [
        {
          id: 'op_study_win',
          type: 'window',
          offsetMm: 1200,
          widthMm: 1400,
          heightMm: 1200,
          sillHeightMm: 900,
        },
      ],
    },
    {
      id: 'w_study_left',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 5200 },
      thicknessMm: 180,
      materialId: 'warm-white',
      openings: [],
    },
    {
      id: 'w_study_bottom',
      start: { x: 0, y: 5200 },
      end: { x: 2400, y: 5200 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        {
          id: 'op_study_door',
          type: 'door',
          offsetMm: 1700,
          widthMm: 900,
          heightMm: 2100,
          sillHeightMm: 0,
          swingDirection: 'in-left',
        },
      ],
    },
    // 거실 4800 x 5470 (x: 2400 ~ 7200, y: 0 ~ 5470)
    {
      id: 'w_living_left',
      start: { x: 2400, y: 0 },
      end: { x: 2400, y: 5470 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    {
      id: 'w_living_top',
      start: { x: 2400, y: 0 },
      end: { x: 7200, y: 0 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        {
          id: 'op_living_win',
          type: 'window',
          offsetMm: 2400,
          widthMm: 3400,
          heightMm: 2100,
          sillHeightMm: 100,
        },
      ],
    },
    {
      id: 'w_living_bottom',
      start: { x: 2400, y: 5470 },
      end: { x: 7200, y: 5470 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        {
          id: 'op_living_open',
          type: 'sliding_door',
          offsetMm: 2400,
          widthMm: 1800,
          heightMm: 2150,
          sillHeightMm: 0,
        },
      ],
    },
    // 안방확장 3000 x 2800 (거실 아래 좌측: x: 2400 ~ 5400, y: 5470 ~ 8270)
    {
      id: 'w_master_left',
      start: { x: 2400, y: 5470 },
      end: { x: 2400, y: 8270 },
      thicknessMm: 180,
      materialId: 'beige',
      openings: [],
    },
    {
      id: 'w_master_bottom',
      start: { x: 2400, y: 8270 },
      end: { x: 5400, y: 8270 },
      thicknessMm: 180,
      materialId: 'beige',
      openings: [
        {
          id: 'op_master_win',
          type: 'window',
          offsetMm: 1500,
          widthMm: 1600,
          heightMm: 1300,
          sillHeightMm: 850,
        },
      ],
    },
    {
      id: 'w_master_right',
      start: { x: 5400, y: 5470 },
      end: { x: 5400, y: 8270 },
      thicknessMm: 150,
      materialId: 'beige',
      openings: [
        {
          id: 'op_master_door',
          type: 'door',
          offsetMm: 800,
          widthMm: 900,
          heightMm: 2100,
          sillHeightMm: 0,
          swingDirection: 'in-right',
        },
      ],
    },
    // 방3 우측 끝방 3300 x 4300 (우측 외벽 사선 구조!)
    {
      id: 'w_room3_left',
      start: { x: 7200, y: 0 },
      end: { x: 7200, y: 4300 },
      thicknessMm: 150,
      materialId: 'light-gray',
      openings: [
        {
          id: 'op_room3_door',
          type: 'door',
          offsetMm: 3500,
          widthMm: 900,
          heightMm: 2100,
          sillHeightMm: 0,
          swingDirection: 'in-left',
        },
      ],
    },
    {
      id: 'w_room3_top',
      start: { x: 7200, y: 0 },
      end: { x: 10500, y: 0 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [
        {
          id: 'op_room3_win',
          type: 'window',
          offsetMm: 1500,
          widthMm: 1600,
          heightMm: 1200,
          sillHeightMm: 900,
        },
      ],
    },
    // 우측 사선 외벽! (x: 10500, y: 0) -> (x: 9600, y: 4300)
    {
      id: 'w_room3_slant',
      start: { x: 10500, y: 0 },
      end: { x: 9600, y: 4300 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    {
      id: 'w_room3_bottom',
      start: { x: 7200, y: 4300 },
      end: { x: 9600, y: 4300 },
      thicknessMm: 150,
      materialId: 'light-gray',
      openings: [],
    },
  ],
  rooms: [
    {
      id: 'r_study',
      name: '방4 (서재)',
      polygon: [
        { x: 0, y: 0 },
        { x: 2400, y: 0 },
        { x: 2400, y: 5200 },
        { x: 0, y: 5200 },
      ],
      floorMaterialId: 'natural-wood',
    },
    {
      id: 'r_living',
      name: '거실',
      polygon: [
        { x: 2400, y: 0 },
        { x: 7200, y: 0 },
        { x: 7200, y: 5470 },
        { x: 2400, y: 5470 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_master_ext',
      name: '안방 확장',
      polygon: [
        { x: 2400, y: 5470 },
        { x: 5400, y: 5470 },
        { x: 5400, y: 8270 },
        { x: 2400, y: 8270 },
      ],
      floorMaterialId: 'natural-wood',
    },
    {
      id: 'r_room3',
      name: '방3 (우측 사선방)',
      polygon: [
        { x: 7200, y: 0 },
        { x: 10500, y: 0 },
        { x: 9600, y: 4300 },
        { x: 7200, y: 4300 },
      ],
      floorMaterialId: 'herringbone',
    },
  ],
  furniture: [],
};

export const EMPTY_PROJECT: FloorPlanProject = {
  version: '1.0',
  meta: {
    name: '새 인테리어 프로젝트',
    unit: 'mm',
    ceilingHeightMm: 2300,
    scalePixelPerMm: null,
    underlayOpacity: 0.45,
  },
  walls: [],
  rooms: [],
  furniture: [],
};
