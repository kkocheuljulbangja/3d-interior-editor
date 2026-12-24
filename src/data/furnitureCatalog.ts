import type { FurnitureCategory, FurnitureItem } from '../types/floorplan';

export interface FurniturePreset {
  category: FurnitureCategory;
  name: string;
  group:
    | '디자이너 명품'
    | '거실·침실'
    | '주방·다이닝'
    | '조명 디자인'
    | '커튼·블라인드'
    | '화장실·욕실'
    | '수납·서재·기타';
  dimensionsMm: { width: number; depth: number; height: number };
  /** 바닥으로부터 띄우는 높이 (mm, 벽 돌출장·욕실 거울·주방 상부장용) */
  elevationMm?: number;
  /** 최소 설치 높이 (mm, 주방 상부장처럼 위쪽에만 부착되어야 하는 가구 제한용) */
  minElevationMm?: number;
  /** 마우스 크기 조절 가능 여부 (기본 true, 양변기만 false) */
  resizable?: boolean;
  color: string;
  material: FurnitureItem['material'];
  shortIcon: string;
  /** 마우스 호버 말풍선에 표시되는 쉬운 한글 스타일·특징 설명 */
  koDesc?: string;
  /** AI 실사 렌더링(Pro 엔진)에 자동 전달되는 디자인 스타일 설명 */
  aiStyleDesc?: string;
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
    category: 'bed_single',
    name: '침대 (싱글·SS)',
    group: '거실·침실',
    dimensionsMm: { width: 1150, depth: 2050, height: 900 },
    color: '#e6dfd3',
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
  {
    category: 'coffee_table',
    name: '거실 소파 테이블',
    group: '거실·침실',
    dimensionsMm: { width: 1200, depth: 600, height: 400 },
    color: '#d2b086',
    material: 'wood',
    shortIcon: '☕',
  },
  {
    category: 'side_table',
    name: '침대 협탁',
    group: '거실·침실',
    dimensionsMm: { width: 450, depth: 450, height: 520 },
    color: '#c9a47a',
    material: 'wood',
    shortIcon: '🪑',
  },
  {
    category: 'rug',
    name: '거실 러그 · 카펫',
    group: '거실·침실',
    dimensionsMm: { width: 2400, depth: 1700, height: 20 },
    color: '#e2dcd0',
    material: 'fabric',
    shortIcon: '🧶',
  },
  {
    category: 'potted_plant',
    name: '대형 실내 화분',
    group: '거실·침실',
    dimensionsMm: { width: 450, depth: 450, height: 1450 },
    color: '#4d7c57',
    material: 'fabric',
    shortIcon: '🪴',
  },
  {
    category: 'air_conditioner',
    name: '스탠드 에어컨',
    group: '거실·침실',
    dimensionsMm: { width: 420, depth: 380, height: 1870 },
    color: '#f1f5f9',
    material: 'white',
    shortIcon: '❄',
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
    category: 'kitchen_sink',
    name: '주방 싱크대 (하부장)',
    group: '주방·다이닝',
    dimensionsMm: { width: 2400, depth: 650, height: 860 },
    color: '#f3f1ec',
    material: 'white',
    shortIcon: '🚰',
  },
  {
    category: 'kitchen_upper_cabinet',
    name: '주방 상부장',
    group: '주방·다이닝',
    dimensionsMm: { width: 2400, depth: 350, height: 700 },
    elevationMm: 1450,
    minElevationMm: 1350,
    color: '#f7f5f0',
    material: 'white',
    shortIcon: '🗄',
  },
  {
    category: 'kitchen_tall_cabinet',
    name: '주방 키큰장 · 오븐장',
    group: '주방·다이닝',
    dimensionsMm: { width: 650, depth: 650, height: 2200 },
    color: '#f2efe9',
    material: 'white',
    shortIcon: '🍱',
  },
  {
    category: 'bar_stool_table',
    name: '홈바 · 미니 식탁',
    group: '주방·다이닝',
    dimensionsMm: { width: 1400, depth: 500, height: 950 },
    color: '#cfa97e',
    material: 'wood',
    shortIcon: '🍷',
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
  {
    category: 'kimchi_fridge',
    name: '김치냉장고',
    group: '주방·다이닝',
    dimensionsMm: { width: 680, depth: 700, height: 1820 },
    color: '#dde2e8',
    material: 'metal',
    shortIcon: '🥬',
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
    category: 'desk_l',
    name: 'L자 코너 책상',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1600, depth: 1400, height: 740 },
    color: '#cfa97e',
    material: 'wood',
    shortIcon: '🖥',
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
    category: 'display_cabinet',
    name: '유리 장식장 · 진열장',
    group: '수납·서재·기타',
    dimensionsMm: { width: 900, depth: 400, height: 1900 },
    color: '#475569',
    material: 'metal',
    shortIcon: '🏛',
  },
  {
    category: 'shoe_cabinet',
    name: '현관 신발장',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1600, depth: 380, height: 2200 },
    color: '#f3efe8',
    material: 'white',
    shortIcon: '👟',
  },
  {
    category: 'system_hanger',
    name: '드레스룸 시스템 행거',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1800, depth: 480, height: 2100 },
    color: '#d4b48c',
    material: 'wood',
    shortIcon: '🧥',
  },
  {
    category: 'console_table',
    name: '콘솔 · 수납 벤치',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1200, depth: 380, height: 780 },
    color: '#c9a47a',
    material: 'wood',
    shortIcon: '🛋',
  },
  {
    category: 'floor_lamp',
    name: '장스탠드 조명',
    group: '수납·서재·기타',
    dimensionsMm: { width: 380, depth: 380, height: 1650 },
    color: '#fef3c7',
    material: 'metal',
    shortIcon: '💡',
  },
  {
    category: 'vanity',
    name: '화장대 (실시간 거울)',
    group: '수납·서재·기타',
    dimensionsMm: { width: 1000, depth: 450, height: 1350 },
    color: '#f2ece4',
    material: 'white',
    shortIcon: '🪞',
  },
  {
    category: 'full_mirror',
    name: '전신 거울 (실시간 반사)',
    group: '거실·침실',
    dimensionsMm: { width: 700, depth: 60, height: 1850 },
    elevationMm: 0,
    color: '#d4b48c',
    material: 'wood',
    shortIcon: '✨',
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
  // 화장실·욕실 & 벽 돌출장
  {
    category: 'toilet',
    name: '양변기',
    group: '화장실·욕실',
    dimensionsMm: { width: 420, depth: 680, height: 760 },
    resizable: false,
    color: '#f8fafc',
    material: 'white',
    shortIcon: '🚽',
  },
  {
    category: 'vanity_sink',
    name: '세면기 (세면대)',
    group: '화장실·욕실',
    dimensionsMm: { width: 650, depth: 500, height: 820 },
    color: '#f8fafc',
    material: 'white',
    shortIcon: '🚰',
  },
  {
    category: 'bathtub',
    name: '욕조',
    group: '화장실·욕실',
    dimensionsMm: { width: 1600, depth: 750, height: 580 },
    color: '#f1f5f9',
    material: 'white',
    shortIcon: '🛁',
  },
  {
    category: 'shower_glass',
    name: '샤워부스 유리 칸막이',
    group: '화장실·욕실',
    dimensionsMm: { width: 1000, depth: 40, height: 2050 },
    color: '#bae6fd',
    material: 'metal',
    shortIcon: '🚿',
  },
  {
    category: 'bath_mirror',
    name: '욕실 거울 · 거울장',
    group: '화장실·욕실',
    dimensionsMm: { width: 850, depth: 150, height: 700 },
    elevationMm: 1150,
    color: '#e2e8f0',
    material: 'white',
    shortIcon: '🪞',
  },
  {
    category: 'wall_cabinet',
    name: '벽 돌출장 · 아일렛장',
    group: '화장실·욕실',
    dimensionsMm: { width: 1200, depth: 320, height: 650 },
    elevationMm: 1350,
    color: '#f1ece4',
    material: 'white',
    shortIcon: '🗄',
  },
  // 조명 디자인 (실시간 3D 광원 내장!)
  {
    category: 'downlight',
    name: '매립 다운라이트 (3인치)',
    group: '조명 디자인',
    dimensionsMm: { width: 140, depth: 140, height: 40 },
    elevationMm: 2250,
    resizable: false,
    color: '#ffe4b5',
    material: 'metal',
    shortIcon: '🔆',
  },
  {
    category: 't5_indirect',
    name: 'T5 간접조명 바',
    group: '조명 디자인',
    dimensionsMm: { width: 1500, depth: 70, height: 45 },
    elevationMm: 2220,
    color: '#ffd99e',
    material: 'metal',
    shortIcon: '✨',
  },
  {
    category: 'pendant_light',
    name: '식탁 펜던트 조명',
    group: '조명 디자인',
    dimensionsMm: { width: 420, depth: 420, height: 260 },
    elevationMm: 1550,
    color: '#ffe6bd',
    material: 'metal',
    shortIcon: '🏮',
  },
  {
    category: 'wall_sconce',
    name: '벽부등 (업·다운 간접)',
    group: '조명 디자인',
    dimensionsMm: { width: 160, depth: 120, height: 280 },
    elevationMm: 1650,
    color: '#ffd99e',
    material: 'metal',
    shortIcon: '🕯',
  },
  // 커튼 · 블라인드 (색상·크기·높이 자유 조절!)
  {
    category: 'curtain_sheer',
    name: '쉬폰 · 속커튼',
    group: '커튼·블라인드',
    dimensionsMm: { width: 2400, depth: 120, height: 2250 },
    elevationMm: 0,
    color: '#f8f6f2',
    material: 'fabric',
    shortIcon: '🪟',
  },
  {
    category: 'curtain_blackout',
    name: '암막 · 이중 커튼',
    group: '커튼·블라인드',
    dimensionsMm: { width: 2400, depth: 160, height: 2250 },
    elevationMm: 0,
    color: '#dfd5c5',
    material: 'fabric',
    shortIcon: '🎭',
  },
  {
    category: 'blind_venetian',
    name: '우드 · 콤비 블라인드',
    group: '커튼·블라인드',
    dimensionsMm: { width: 1600, depth: 60, height: 1400 },
    elevationMm: 850,
    color: '#cfa676',
    material: 'wood',
    shortIcon: '🪜',
  },

  // 국내외 유명 디자이너·브랜드 스타일 18종
  {
    category: 'sofa_modular_low',
    name: '모듈형 로우 소파 (카멜레온다·토고)',
    group: '디자이너 명품',
    dimensionsMm: { width: 2600, depth: 1050, height: 700 },
    color: '#e5ddd0',
    material: 'fabric',
    shortIcon: '🛋',
    koDesc: '카멜레온다·토고 스타일의 푹신한 퀼팅 블록형 저상 모듈 소파',
    aiStyleDesc:
      'Italian designer modular low-profile tufted sofa (B&B Italia Camaleonda / Ligne Roset Togo style) with plush quilted cushions',
  },
  {
    category: 'sofa_curved_boucle',
    name: '부클레 곡선 라운드 소파',
    group: '디자이너 명품',
    dimensionsMm: { width: 2500, depth: 1050, height: 760 },
    color: '#f2ece1',
    material: 'fabric',
    shortIcon: '🛋',
    koDesc: '부드러운 곡선 실루엣과 포근한 부클레 원단의 유럽풍 라운드 소파',
    aiStyleDesc:
      'Sculptural curved organic ivory bouclé designer sofa (Pierre Augustin Rose / Vlad Kagan style) with soft rounded silhouette',
  },
  {
    category: 'sofa_swing_fabric',
    name: '스윙형 모듈 소파 (에싸·자코모)',
    group: '디자이너 명품',
    dimensionsMm: { width: 2900, depth: 1120, height: 820 },
    color: '#dcd6cc',
    material: 'fabric',
    shortIcon: '🛋',
    koDesc: '국내 인기 에싸·자코모 스타일의 넓고 깊은 스윙 등받이 패브릭 소파',
    aiStyleDesc:
      'Modern Korean luxury wide swing-back modular fabric sofa (ESSA / Jakomo style) with deep plush seats and tailored cushions',
  },
  {
    category: 'lounge_chair_ottoman',
    name: '라운지 체어 & 오토만 (임스 스타일)',
    group: '디자이너 명품',
    dimensionsMm: { width: 850, depth: 1350, height: 840 },
    color: '#3f342d',
    material: 'leather',
    shortIcon: '🪑',
    koDesc: '월넛 곡목 프레임과 고급 가죽 쿠션, 발받침이 세트로 구성된 클래식 1인 라운지 체어',
    aiStyleDesc:
      'Iconic mid-century molded walnut plywood and supple black/espresso leather lounge chair with matching ottoman (Herman Miller Eames style)',
  },
  {
    category: 'accent_chair_boucle',
    name: '라운드 부클레 1인 체어',
    group: '디자이너 명품',
    dimensionsMm: { width: 780, depth: 780, height: 760 },
    color: '#f0eae0',
    material: 'fabric',
    shortIcon: '🪑',
    koDesc: '둥글게 감싸주는 등받이가 아늑한 북유럽 스타일 부클레 포인트 암체어',
    aiStyleDesc:
      'Cozy sculptural curved cream bouclé accent armchair (Gubi Pacha / Fritz Hansen style) with enveloping backrest',
  },
  {
    category: 'bed_hotel_wide',
    name: '호텔식 와이드 패널 침대 (협탁 일체)',
    group: '디자이너 명품',
    dimensionsMm: { width: 2600, depth: 2200, height: 1150 },
    color: '#e8e2d8',
    material: 'fabric',
    shortIcon: '🛏',
    koDesc: '넓은 패브릭 헤드보드에 양쪽 협탁과 따뜻한 간접 LED가 일체형으로 붙은 5성급 호텔 침대',
    aiStyleDesc:
      '5-star luxury Korean hotel king bed with extra-wide upholstered wall headboard panel, integrated floating nightstands, crisp white hotel linens, and warm LED strip backlight',
  },
  {
    category: 'bed_platform_wood',
    name: '저상형 원목 평상 침대',
    group: '디자이너 명품',
    dimensionsMm: { width: 1950, depth: 2250, height: 780 },
    color: '#c99e6e',
    material: 'wood',
    shortIcon: '🛏',
    koDesc: '넓은 원목 평상 데크 위에 매트리스가 낮게 올라가는 차분한 우드 미니멀 침대',
    aiStyleDesc:
      'Japanese-Korean minimalist low-profile solid oak wooden platform bed with wide perimeter deck and soft linen bedding',
  },
  {
    category: 'bed_bunk',
    name: '원목 2층 침대 (키즈·패밀리)',
    group: '디자이너 명품',
    dimensionsMm: { width: 1150, depth: 2100, height: 1750 },
    color: '#d4b083',
    material: 'wood',
    shortIcon: '🛏',
    koDesc: '아이 방이나 패밀리룸에 어울리는 안전가드 포함 북유럽 원목 2층 침대',
    aiStyleDesc:
      'Scandinavian solid birch/oak wood kids bunk bed with safety guardrails and integrated wooden ladder',
  },
  {
    category: 'daybed_minimal',
    name: '미니멀 데이베드 (카우치)',
    group: '디자이너 명품',
    dimensionsMm: { width: 2000, depth: 920, height: 680 },
    color: '#d8cfc2',
    material: 'fabric',
    shortIcon: '🛋',
    koDesc: '원통형 볼스터 쿠션과 슬림한 다리가 돋보이는 서재·창가 휴식용 데이베드',
    aiStyleDesc:
      'Minimalist European designer daybed (Mies van der Rohe / Hay style) with cylindrical bolster pillow and slim legs',
  },
  {
    category: 'dining_oval_ceramic',
    name: '타원형 세라믹 식탁 (6인용)',
    group: '디자이너 명품',
    dimensionsMm: { width: 2000, depth: 950, height: 750 },
    color: '#ece8e1',
    material: 'white',
    shortIcon: '🍽',
    koDesc: '부드러운 타원형 무광 세라믹 상판과 조형적 원기둥 다리의 6인용 고급 식탁 세트',
    aiStyleDesc:
      'Luxury modern oval matte ceramic dining table with sculptural fluted pillar legs and 6 Wishbone/designer wood dining chairs',
  },
  {
    category: 'dining_round_marble',
    name: '원형 대리석 테이블 (튤립 스타일)',
    group: '디자이너 명품',
    dimensionsMm: { width: 1200, depth: 1200, height: 750 },
    color: '#f1f3f5',
    material: 'white',
    shortIcon: '🍽',
    koDesc: '중앙 튤립형 받침대와 화이트 대리석 원형 상판의 4인용 다이닝·카페 테이블',
    aiStyleDesc:
      'Iconic round Carrara marble tulip pedestal dining table (Knoll Saarinen style) with 4 sculptural curved chairs',
  },
  {
    category: 'coffee_table_round_wood',
    name: '원형 원목 소파 테이블',
    group: '디자이너 명품',
    dimensionsMm: { width: 900, depth: 900, height: 360 },
    color: '#c29361',
    material: 'wood',
    shortIcon: '☕',
    koDesc: '따뜻한 원목 질감의 둥근 상판과 3발 다리로 소파 앞을 부드럽게 채워주는 티테이블',
    aiStyleDesc:
      'Scandinavian solid oak round low coffee table with organic beveled edge and sculpted wooden legs',
  },
  {
    category: 'sideboard_midcentury',
    name: '미드센추리 원목 사이드보드',
    group: '디자이너 명품',
    dimensionsMm: { width: 1800, depth: 450, height: 780 },
    color: '#9e7048',
    material: 'wood',
    shortIcon: '🗄',
    koDesc: '월넛 원목 간살 도어와 사선 다리가 어우러진 거실·다이닝 포인트 수납장',
    aiStyleDesc:
      'Mid-century modern walnut slatted-door sideboard credenza with tapered legs and ceramic decor objects on top',
  },
  {
    category: 'pendant_ph5',
    name: '다중 갓 펜던트 (PH5 스타일)',
    group: '디자이너 명품',
    dimensionsMm: { width: 500, depth: 500, height: 280 },
    elevationMm: 1550,
    color: '#fff0d4',
    material: 'metal',
    shortIcon: '💡',
    koDesc: '식탁 위에 눈부심 없이 은은한 빛을 내려주는 북유럽 루이스폴센 PH5 스타일 3단 펜던트 조명',
    aiStyleDesc:
      'Iconic Danish Louis Poulsen PH5 multi-layered architectural pendant lamp casting warm glare-free glow',
  },
  {
    category: 'floor_lamp_arco',
    name: '아치형 플로어 스탠드 (아르코)',
    group: '디자이너 명품',
    dimensionsMm: { width: 420, depth: 1600, height: 2150 },
    color: '#ffe6b8',
    material: 'metal',
    shortIcon: '💡',
    koDesc: '대리석 받침대와 긴 스테인리스 아치로 소파 위를 우아하게 비추는 이탈리아 아르코 스탠드',
    aiStyleDesc:
      'Iconic Italian Flos Arco floor lamp with solid Carrara marble block base, sweeping stainless steel arch, and spun metal dome shade',
  },
  {
    category: 'table_lamp_mushroom',
    name: '버섯 디자인 테이블 램프',
    group: '디자이너 명품',
    dimensionsMm: { width: 320, depth: 320, height: 420 },
    elevationMm: 720,
    color: '#ffe0a8',
    material: 'white',
    shortIcon: '🍄',
    koDesc: '협탁이나 사이드보드 위에 올려두는 둥근 버섯 모양의 포근한 무드 테이블 조명',
    aiStyleDesc:
      'Iconic Murano/Louis Poulsen Panthella opal glass mushroom table lamp emitting soft warm ambient glow',
  },
  {
    category: 'arch_full_mirror',
    name: '대형 아치형 전신 거울 (반사)',
    group: '디자이너 명품',
    dimensionsMm: { width: 800, depth: 50, height: 1850 },
    color: '#d4b483',
    material: 'metal',
    shortIcon: '🪞',
    koDesc: '슬림한 골드 프레임의 아치형 전신 거울 — 3D 화면에서 반대편 공간이 각도에 맞춰 실시간 반사돼',
    aiStyleDesc:
      'Tall luxury arched full-length floor mirror with slim brushed brass/gold frame leaning subtly against wall',
  },
  {
    category: 'fireplace_electric',
    name: '매립형 모던 벽난로 (불멍 콘솔)',
    group: '디자이너 명품',
    dimensionsMm: { width: 1600, depth: 380, height: 850 },
    color: '#f1ede6',
    material: 'white',
    shortIcon: '🔥',
    koDesc: '거실 아트월에 따뜻한 불꽃 분위기를 더해주는 미니멀 스톤 스타일 모던 전기 벽난로',
    aiStyleDesc:
      'Modern minimalist limestone/matte-white linear electric fireplace mantel console with realistic warm glowing flames',
  },
];

export function isLightFixture(category: FurnitureCategory): boolean {
  return (
    category === 'downlight' ||
    category === 't5_indirect' ||
    category === 'pendant_light' ||
    category === 'wall_sconce' ||
    category === 'pendant_ph5' ||
    category === 'floor_lamp_arco' ||
    category === 'table_lamp_mushroom'
  );
}

export function getFurnitureAiStyleDesc(category: FurnitureCategory): string | undefined {
  return FURNITURE_CATALOG.find((c) => c.category === category)?.aiStyleDesc;
}

export const LIGHT_KELVIN_SWATCHES = [
  { label: '3000K 전구색', hex: '#ffd596' },
  { label: '4000K 주백색', hex: '#fff0d4' },
  { label: '6000K 주광색', hex: '#edf6ff' },
];

export function isFurnitureResizable(category: FurnitureCategory): boolean {
  const preset = FURNITURE_CATALOG.find((c) => c.category === category);
  return preset?.resizable !== false;
}

export function getFurnitureMinElevationMm(category: FurnitureCategory): number {
  const preset = FURNITURE_CATALOG.find((c) => c.category === category);
  return preset?.minElevationMm ?? 0;
}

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
