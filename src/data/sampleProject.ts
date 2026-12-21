import type { FloorPlanProject } from '../types/floorplan';

/**
 * 사용자가 업로드한 실제 아파트 평면도(/floorplan-reference.jpg, 440x371px)를
 * 거실(4800x5470mm) 기준 1px = 48mm 비율로 1:1 정밀 변환한 프로젝트 데이터.
 *
 * 확인된 실측 치수:
 * - 천장고: 2300mm
 * - 거실: 4800 x 5470mm
 * - 방4: 2400 x 5200mm
 * - 방3 (우측 사선 외벽): 3300 x 4300mm
 * - 안방 확장: 3000 x 2800mm
 *
 * 비율 역산 추정 치수 (추후 실측 시 언제든 숫자 수정 가능):
 * - 안방 본체: 3800 x 4330mm
 * - 방2: 2700 x 5470mm
 * - 주방/다이닝·복도·욕실2·드레스룸·발코니·현관: 도면 픽셀 비율 그대로 반영
 */
export const SAMPLE_UNDERLAY_CONFIG = {
  dataUrl: '/floorplan-reference.jpg',
  naturalWidth: 440,
  naturalHeight: 371,
  offsetXMm: -1344, // -28px * 48mm
  offsetYMm: -4512, // -94px * 48mm
  pixelsPerMm: 1 / 48, // 0.0208333 px/mm
  opacity: 0.42,
  visible: true,
};

export const SAMPLE_PROJECT: FloorPlanProject = {
  version: '1.0',
  meta: {
    name: '내 아파트 도면 3D (비율 자동 변환)',
    unit: 'mm',
    ceilingHeightMm: 2300,
    scalePixelPerMm: Number((1 / 48).toFixed(6)),
    underlayOpacity: 0.42,
  },
  walls: [
    // ===== 1. 외곽 외벽 (시계방향) =====
    // 좌측 외벽: 안방 발코니(1600) / 안방(4330) / 안방 확장(2800) 방별 분할
    {
      id: 'w_ext_mbal_left',
      start: { x: 0, y: 450 },
      end: { x: 0, y: 2050 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_mbal_l', type: 'window', offsetMm: 800, widthMm: 1000, heightMm: 1200, sillHeightMm: 900 },
      ],
    },
    {
      id: 'w_ext_master_left',
      start: { x: 0, y: 2050 },
      end: { x: 0, y: 6380 },
      thicknessMm: 200,
      materialId: 'beige',
      openings: [],
    },
    {
      id: 'w_ext_mext_left',
      start: { x: 0, y: 6380 },
      end: { x: 0, y: 9180 },
      thicknessMm: 200,
      materialId: 'beige',
      openings: [
        { id: 'op_mext_l', type: 'window', offsetMm: 1400, widthMm: 1600, heightMm: 1300, sillHeightMm: 850 },
      ],
    },
    // 안방 발코니 상단 외벽
    {
      id: 'w_ext_top_mbal',
      start: { x: 0, y: 450 },
      end: { x: 3000, y: 450 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_mbal_top', type: 'window', offsetMm: 1300, widthMm: 1600, heightMm: 1300, sillHeightMm: 850 },
      ],
    },
    // 부부욕실 상단 돌출 외벽
    {
      id: 'w_ext_bath2_l',
      start: { x: 3000, y: 450 },
      end: { x: 3000, y: 0 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    {
      id: 'w_ext_bath2_top',
      start: { x: 3000, y: 0 },
      end: { x: 5400, y: 0 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    {
      id: 'w_ext_bath2_r',
      start: { x: 5400, y: 0 },
      end: { x: 5400, y: 450 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    // 주방 발코니(3100) / 다용도실(2450) / 현관(2550) 상단 외벽 방별 분할
    {
      id: 'w_ext_kbal_top',
      start: { x: 5400, y: 450 },
      end: { x: 8500, y: 450 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_kbal_win', type: 'window', offsetMm: 1550, widthMm: 2000, heightMm: 1200, sillHeightMm: 900 },
      ],
    },
    {
      id: 'w_ext_util_top',
      start: { x: 8500, y: 450 },
      end: { x: 10950, y: 450 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_util_win', type: 'window', offsetMm: 1200, widthMm: 1200, heightMm: 1000, sillHeightMm: 1100 },
      ],
    },
    {
      id: 'w_ext_ent_top',
      start: { x: 10950, y: 450 },
      end: { x: 13500, y: 450 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    // 현관 우측 외벽 (현관 출입문)
    {
      id: 'w_ext_ent_r',
      start: { x: 13500, y: 450 },
      end: { x: 13500, y: 2400 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [
        { id: 'op_main_door', type: 'door', offsetMm: 1100, widthMm: 1000, heightMm: 2150, sillHeightMm: 0, swingDirection: 'in-left' },
      ],
    },
    // 현관 -> 공용욕실 상단 외벽
    {
      id: 'w_ext_ent_step',
      start: { x: 13500, y: 2400 },
      end: { x: 14700, y: 2400 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    // 공용욕실 우측 외벽
    {
      id: 'w_ext_bath1_r',
      start: { x: 14700, y: 2400 },
      end: { x: 14700, y: 6380 },
      thicknessMm: 200,
      materialId: 'light-gray',
      openings: [],
    },
    // 공용욕실 하단 -> 방3 상단 외벽
    {
      id: 'w_ext_r3_top',
      start: { x: 14700, y: 6380 },
      end: { x: 16200, y: 6380 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [],
    },
    // ★ 방3 우측 사선 외벽! (도면 그대로 아래로 갈수록 바깥쪽으로 기울어짐)
    {
      id: 'w_ext_r3_slant',
      start: { x: 16200, y: 6380 },
      end: { x: 17150, y: 10680 },
      thicknessMm: 220,
      materialId: 'warm-white',
      openings: [],
    },
    // 방3 하단 외벽 (전면 창문)
    {
      id: 'w_ext_r3_bot',
      start: { x: 12900, y: 10680 },
      end: { x: 17150, y: 10680 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_r3_win', type: 'window', offsetMm: 1950, widthMm: 2100, heightMm: 1500, sillHeightMm: 650 },
      ],
    },
    // 방2 우측 하단 돌출 연결 외벽
    {
      id: 'w_ext_r2_step',
      start: { x: 12900, y: 10680 },
      end: { x: 12900, y: 11850 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [],
    },
    // 방4(2400) · 거실(4800) · 방2(2700) 하단(남향 전면) 외벽 방별 분할!
    {
      id: 'w_ext_r4_bot',
      start: { x: 3000, y: 11850 },
      end: { x: 5400, y: 11850 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_r4_win', type: 'window', style: 'standard_window', offsetMm: 1200, widthMm: 1600, heightMm: 1600, sillHeightMm: 550 },
      ],
    },
    {
      id: 'w_ext_liv_bot',
      start: { x: 5400, y: 11850 },
      end: { x: 10200, y: 11850 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_liv_win', type: 'window', style: 'full_window', offsetMm: 2400, widthMm: 3800, heightMm: 2100, sillHeightMm: 100 },
      ],
    },
    {
      id: 'w_ext_r2_bot',
      start: { x: 10200, y: 11850 },
      end: { x: 12900, y: 11850 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [
        { id: 'op_r2_win', type: 'window', style: 'standard_window', offsetMm: 1350, widthMm: 1800, heightMm: 1600, sillHeightMm: 550 },
      ],
    },
    // 방4 좌측 하단 외벽 (안방확장 하단까지 연결)
    {
      id: 'w_ext_r4_step',
      start: { x: 3000, y: 9180 },
      end: { x: 3000, y: 11850 },
      thicknessMm: 200,
      materialId: 'warm-white',
      openings: [],
    },
    // 안방 확장 하단 외벽
    {
      id: 'w_ext_mext_bot',
      start: { x: 0, y: 9180 },
      end: { x: 3000, y: 9180 },
      thicknessMm: 200,
      materialId: 'beige',
      openings: [
        { id: 'op_mext_win', type: 'window', offsetMm: 1500, widthMm: 2000, heightMm: 1700, sillHeightMm: 450 },
      ],
    },

    // ===== 2. 내부 구획 벽체 =====
    // 안방 발코니 하단 벽 (안방과 경계, 발코니 창호)
    {
      id: 'w_int_mbal_bot',
      start: { x: 0, y: 2050 },
      end: { x: 3000, y: 2050 },
      thicknessMm: 150,
      materialId: 'beige',
      openings: [
        { id: 'op_mbal_slide', type: 'sliding_door', offsetMm: 1400, widthMm: 1800, heightMm: 2100, sillHeightMm: 0 },
      ],
    },
    // 부부욕실 좌측 벽
    {
      id: 'w_int_bath2_l',
      start: { x: 3000, y: 450 },
      end: { x: 3000, y: 2050 },
      thicknessMm: 150,
      materialId: 'light-gray',
      openings: [],
    },
    // 부부욕실 하단 벽 (출입문)
    {
      id: 'w_int_bath2_bot',
      start: { x: 3000, y: 2050 },
      end: { x: 5400, y: 2050 },
      thicknessMm: 150,
      materialId: 'light-gray',
      openings: [
        { id: 'op_bath2_door', type: 'door', offsetMm: 1700, widthMm: 750, heightMm: 2050, sillHeightMm: 0, swingDirection: 'in-left' },
      ],
    },
    // 부부욕실·드레스룸 우측 벽 (주방과 경계)
    {
      id: 'w_int_bath2_dr_r',
      start: { x: 5400, y: 450 },
      end: { x: 5400, y: 4900 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    // 드레스룸 상단 벽
    {
      id: 'w_int_dr_top',
      start: { x: 3800, y: 3400 },
      end: { x: 5400, y: 3400 },
      thicknessMm: 120,
      materialId: 'beige',
      openings: [],
    },
    // 드레스룸 하단 벽 (복도 상단)
    {
      id: 'w_int_dr_bot',
      start: { x: 3800, y: 4900 },
      end: { x: 5400, y: 4900 },
      thicknessMm: 120,
      materialId: 'warm-white',
      openings: [],
    },
    // 안방 우측 벽 (안방 출입문 포함)
    {
      id: 'w_int_master_r',
      start: { x: 3800, y: 2050 },
      end: { x: 3800, y: 6380 },
      thicknessMm: 150,
      materialId: 'beige',
      openings: [
        { id: 'op_dr_open', type: 'door', offsetMm: 2100, widthMm: 900, heightMm: 2100, sillHeightMm: 0 },
        { id: 'op_master_door', type: 'door', offsetMm: 3650, widthMm: 900, heightMm: 2100, sillHeightMm: 0, swingDirection: 'in-right' },
      ],
    },
    // 안방확장 우측 / 방4 좌측 벽
    {
      id: 'w_int_r4_left',
      start: { x: 3000, y: 6380 },
      end: { x: 3000, y: 9180 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    // 방4 상단 벽 (방4 출입문)
    {
      id: 'w_int_r4_top',
      start: { x: 3000, y: 6380 },
      end: { x: 5400, y: 6380 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        { id: 'op_r4_door', type: 'door', offsetMm: 1650, widthMm: 900, heightMm: 2100, sillHeightMm: 0, swingDirection: 'in-left' },
      ],
    },
    // 방4 우측 / 거실 좌측 벽
    {
      id: 'w_int_liv_left',
      start: { x: 5400, y: 6380 },
      end: { x: 5400, y: 11850 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    // 거실 우측 / 방2 좌측 벽
    {
      id: 'w_int_liv_right',
      start: { x: 10200, y: 6380 },
      end: { x: 10200, y: 11850 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    // 방2 상단 벽 (방2 출입문)
    {
      id: 'w_int_r2_top',
      start: { x: 10200, y: 6380 },
      end: { x: 12900, y: 6380 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        { id: 'op_r2_door', type: 'door', offsetMm: 750, widthMm: 900, heightMm: 2100, sillHeightMm: 0, swingDirection: 'in-right' },
      ],
    },
    // 방2 우측 / 방3 좌측 벽
    {
      id: 'w_int_r3_left',
      start: { x: 12900, y: 6380 },
      end: { x: 12900, y: 10680 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    // 방3 상단 벽 (방3 출입문)
    {
      id: 'w_int_r3_top',
      start: { x: 12900, y: 6380 },
      end: { x: 14700, y: 6380 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        { id: 'op_r3_door', type: 'door', offsetMm: 850, widthMm: 900, heightMm: 2100, sillHeightMm: 0, swingDirection: 'in-left' },
      ],
    },
    // 주방 발코니(3100) & 다용도실(2450) 하단 벽 방별 분할
    {
      id: 'w_int_kbal_bot',
      start: { x: 5400, y: 2050 },
      end: { x: 8500, y: 2050 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        { id: 'op_kbal_slide', type: 'sliding_door', offsetMm: 1550, widthMm: 1800, heightMm: 2100, sillHeightMm: 0 },
      ],
    },
    {
      id: 'w_int_util_bot',
      start: { x: 8500, y: 2050 },
      end: { x: 10950, y: 2050 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [
        { id: 'op_util_door', type: 'door', offsetMm: 1200, widthMm: 800, heightMm: 2050, sillHeightMm: 0 },
      ],
    },
    // 주방 발코니 / 다용도실 사이 벽
    {
      id: 'w_int_kbal_div',
      start: { x: 8500, y: 450 },
      end: { x: 8500, y: 2050 },
      thicknessMm: 120,
      materialId: 'light-gray',
      openings: [],
    },
    // 주방 우측 / 현관 좌측 벽 (중문/가벽)
    {
      id: 'w_int_kit_ent',
      start: { x: 10950, y: 450 },
      end: { x: 10950, y: 4600 },
      thicknessMm: 150,
      materialId: 'warm-white',
      openings: [],
    },
    // 현관 하단 중문 벽
    {
      id: 'w_int_ent_bot',
      start: { x: 10950, y: 2400 },
      end: { x: 13500, y: 2400 },
      thicknessMm: 120,
      materialId: 'warm-white',
      openings: [
        { id: 'op_ent_mid', type: 'sliding_door', offsetMm: 1200, widthMm: 1200, heightMm: 2150, sillHeightMm: 0 },
      ],
    },
    // 공용욕실 좌측 벽 (공용욕실 출입문)
    {
      id: 'w_int_bath1_l',
      start: { x: 12900, y: 2400 },
      end: { x: 12900, y: 5400 },
      thicknessMm: 150,
      materialId: 'light-gray',
      openings: [
        { id: 'op_bath1_door', type: 'door', offsetMm: 2100, widthMm: 750, heightMm: 2050, sillHeightMm: 0, swingDirection: 'in-right' },
      ],
    },
    // 공용욕실 하단 벽
    {
      id: 'w_int_bath1_bot',
      start: { x: 12900, y: 5400 },
      end: { x: 14700, y: 5400 },
      thicknessMm: 150,
      materialId: 'light-gray',
      openings: [],
    },
  ],
  rooms: [
    {
      id: 'r_mbal',
      name: '안방 발코니 (추정)',
      polygon: [
        { x: 0, y: 450 },
        { x: 3000, y: 450 },
        { x: 3000, y: 2050 },
        { x: 0, y: 2050 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_bath2',
      name: '부부욕실 (추정)',
      polygon: [
        { x: 3000, y: 0 },
        { x: 5400, y: 0 },
        { x: 5400, y: 2050 },
        { x: 3000, y: 2050 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_master',
      name: '안방 (추정)',
      polygon: [
        { x: 0, y: 2050 },
        { x: 3800, y: 2050 },
        { x: 3800, y: 6380 },
        { x: 0, y: 6380 },
      ],
      floorMaterialId: 'natural-wood',
    },
    {
      id: 'r_master_ext',
      name: '안방 확장',
      polygon: [
        { x: 0, y: 6380 },
        { x: 3000, y: 6380 },
        { x: 3000, y: 9180 },
        { x: 0, y: 9180 },
      ],
      floorMaterialId: 'natural-wood',
    },
    {
      id: 'r_dress',
      name: '드레스룸 (추정)',
      polygon: [
        { x: 3800, y: 3400 },
        { x: 5400, y: 3400 },
        { x: 5400, y: 4900 },
        { x: 3800, y: 4900 },
      ],
      floorMaterialId: 'walnut-wood',
    },
    {
      id: 'r_kbal',
      name: '주방 발코니 (추정)',
      polygon: [
        { x: 5400, y: 450 },
        { x: 8500, y: 450 },
        { x: 8500, y: 2050 },
        { x: 5400, y: 2050 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_util',
      name: '다용도실 (추정)',
      polygon: [
        { x: 8500, y: 450 },
        { x: 10950, y: 450 },
        { x: 10950, y: 2050 },
        { x: 8500, y: 2050 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_ent',
      name: '현관 (추정)',
      polygon: [
        { x: 10950, y: 450 },
        { x: 13500, y: 450 },
        { x: 13500, y: 2400 },
        { x: 10950, y: 2400 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_bath1',
      name: '공용욕실 (추정)',
      polygon: [
        { x: 12900, y: 2400 },
        { x: 14700, y: 2400 },
        { x: 14700, y: 5400 },
        { x: 12900, y: 5400 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_kitchen_hall',
      name: '주방 · 복도 (추정)',
      polygon: [
        { x: 5400, y: 2050 },
        { x: 10950, y: 2050 },
        { x: 10950, y: 4600 },
        { x: 12900, y: 4600 },
        { x: 12900, y: 5400 },
        { x: 14700, y: 5400 },
        { x: 14700, y: 6380 },
        { x: 3800, y: 6380 },
        { x: 3800, y: 4900 },
        { x: 5400, y: 4900 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_study',
      name: '방4',
      polygon: [
        { x: 3000, y: 6380 },
        { x: 5400, y: 6380 },
        { x: 5400, y: 11850 },
        { x: 3000, y: 11850 },
      ],
      floorMaterialId: 'natural-wood',
    },
    {
      id: 'r_living',
      name: '거실',
      polygon: [
        { x: 5400, y: 6380 },
        { x: 10200, y: 6380 },
        { x: 10200, y: 11850 },
        { x: 5400, y: 11850 },
      ],
      floorMaterialId: 'beige-porcelain',
    },
    {
      id: 'r_room2',
      name: '방2 (추정)',
      polygon: [
        { x: 10200, y: 6380 },
        { x: 12900, y: 6380 },
        { x: 12900, y: 11850 },
        { x: 10200, y: 11850 },
      ],
      floorMaterialId: 'natural-wood',
    },
    {
      id: 'r_room3',
      name: '방3 (우측 사선방)',
      polygon: [
        { x: 12900, y: 6380 },
        { x: 16200, y: 6380 },
        { x: 17150, y: 10680 },
        { x: 12900, y: 10680 },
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
