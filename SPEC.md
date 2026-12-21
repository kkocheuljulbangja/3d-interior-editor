# 범용 3D 인테리어 에디터 설계 기준서 (SPEC.md)

> 이 문서는 **범용 3D 인테리어 에디터** 프로젝트의 모든 개발 단계에서 공통으로 참조하는 단일 설계 기준 문서입니다.

## 1. 프로젝트 개요 및 핵심 설계 철학

- **목표**: 평면도 이미지나 방 사진에 실제 치수(`mm`)를 결합해 3D 공간을 세우고, 360도 회전·확대/축소·벽지/바닥재 실시간 교체·가구 이동/배치를 자유롭게 실험한 뒤 원하는 구도만 **AI 실사 이미지**로 재렌더링하는 범용 웹 앱.
- **역할 분리 원칙**:
  - **웹 3D 엔진 (브라우저)**: 치수 검증, 동선·간섭 확인, 반복 배치 실험을 비용 없이 100% 정확하고 가볍게 처리(밝고 깔끔한 모델하우스 수준 유지).
  - **AI 실사 렌더링 (4단계~)**: 실제 조명, 그림자, 사진급 마감재 질감 표현을 전담.
- **공간 모델링 원칙**:
  - 모든 벽은 단순 직사각형이 아니라 **시작점과 끝점 좌표로 연결하는 폴리곤(다각형) 방식**으로 설계해 돌출 기둥과 사선 외벽까지 예외 없이 표현.
  - **좌표·단위 규칙**:
    - 2D 평면 좌표 `(x, y)`는 3D 공간의 `(x, z)` 평면에 대응하며, `position.z`(mm)는 3D 높이(`y`)에 대응.
    - 내부 3D 좌표는 `1 unit = 1m`로 통일, 사용자 화면의 모든 치수 입력 및 거리 표기는 건축 표준 **`mm`** 단위 사용.
    - 개구부 `offsetMm`은 벽 시작점(`start`)으로부터 **개구부 중심**까지의 거리(`mm`)로 통일.
  - **기본 천장고**: `2300mm`.

## 2. 테스트 기준 도면 치수 (참고용)

- 기본 천장 높이: `2300mm`
- 거실: `4800 x 5470mm`
- 방4(서재): 도면 표기 `2400 x 5200mm` (샘플 프로젝트 `sampleProject.ts`에서는 거실 남쪽 외벽 라인과 일치시키기 위해 `2400 x 5470mm` 폴리곤 적용)
- 방3(우측 끝방): `3300 x 4300mm` (우측 외벽 사선 구조 포함)
- 안방 확장: `3000 x 2800mm`
- 긴 외벽은 방 경계(T자 교차점)마다 분할해 각 방별 실제 벽 길이를 표시하며, 선택 벽 기준 **전체 도면 1:1 축척 자동 보정** 지원.

## 3. 기술 스택

- **프론트엔드**: React, Vite, TypeScript, Tailwind CSS
- **2D 도면 편집기**: HTML5 Canvas 또는 SVG 기반 정밀 편집 (밑그림 업로드·투명도·축척 보정·직각/사선 벽 그리기·개구부 배치)
- **3D 엔진**: Three.js (`@react-three/fiber`, `@react-three/drei`)
- **상태 관리**: Zustand (2D 평면도와 3D 뷰어가 단일 표준 JSON 상태를 실시간 공유)
- **백엔드 프록시 (4단계~)**: Node.js Express (Gemini API 키 보호, 접속 PIN 잠금, 일일 렌더링 횟수 제한)
- **AI 엔진 (4~5단계)**: Gemini 멀티모달 API(도면/사진 → JSON 초안 추출) 및 이미지 생성/편집 API(3D 스냅샷 → 실사 재렌더링)

## 4. 핵심 데이터 구조 (표준 JSON 스키마)

모든 2D 편집, 3D 렌더링, JSON 저장/불러오기는 아래 단일 데이터 구조를 공유합니다.

```ts
export type OpeningType = 'door' | 'window' | 'sliding_door';

export interface Opening {
  id: string;
  type: OpeningType;
  /** 세부 스타일 (일반 여닫이·문틀만·현관문·슬라이딩·포켓 / 이중창·통창·환기창·분합창) */
  style?: OpeningStyle;
  /** 벽 시작점(start)으로부터 개구부 중심까지의 거리 (mm) */
  offsetMm: number;
  widthMm: number;
  heightMm: number;
  /** 창틀 하단 높이 (문은 0, 일반 창문 예: 900mm) */
  sillHeightMm: number;
  /** 방문 열림 방향 및 90° 간섭 반경 판정용 (선택) */
  swingDirection?: 'in-left' | 'in-right' | 'out-left' | 'out-right';
}

export interface Wall {
  id: string;
  /** 평면 좌표 (mm 단위) */
  start: { x: number; y: number };
  end: { x: number; y: number };
  /** 벽 두께 (기본 150mm) */
  thicknessMm: number;
  /** 벽지 재질 ID (6종: warm-white, light-gray, beige, point-sage, point-navy, point-terracotta) */
  materialId: string;
  /** 앞면(+Z) / 뒷면(-Z) 개별 벽지 ID (미지정 시 materialId 사용) */
  materialIdFront?: string;
  materialIdBack?: string;
  openings: Opening[];
}

export interface Room {
  id: string;
  name: string;
  /** 다각형 꼭짓점 좌표 목록 (mm 단위) */
  polygon: Array<{ x: number; y: number }>;
  /** 바닥재 ID (10종: beige-porcelain, natural-wood, walnut-wood, herringbone, light-marble, gray-tile, black-porcelain, terrazzo-tile, wood-tile, hexa-tile) */
  floorMaterialId: string;
}

/** 6개 그룹 46종 파라메트릭 가구·욕실·주방·조명·커튼/블라인드·거울 카테고리 (src/data/furnitureCatalog.ts 참조) */
export interface FurnitureItem {
  id: string;
  category: FurnitureCategory;
  name: string;
  position: { x: number; y: number; z: number }; // mm (z: 바닥에서 띄운 높이)
  rotationDeg: number;
  flippedX?: boolean;
  dimensionsMm: { width: number; depth: number; height: number };
  color: string;
  material: 'wood' | 'fabric' | 'leather' | 'white' | 'metal';
  lightIntensity?: number; // 조명 기구 개별 밝기 배율
}

export interface FloorPlanProject {
  version: '1.0';
  meta: {
    name: string;
    unit: 'mm';
    ceilingHeightMm: number; // 기본 2300
    scalePixelPerMm: number | null;
    underlayOpacity?: number;
  };
  walls: Wall[];
  rooms: Room[];
  furniture: FurnitureItem[];
}
```

## 5. 구현 현황 (1~4단계 완료 및 실서비스 배포)

1. **1단계 (완료): 2D/3D 기본 엔진 및 실제 아파트 1:1 변환**
   - React + Vite + TypeScript + Tailwind + Three.js + Zustand 기반 2D/3D 가변 분할 편집기(태블릿 터치/펜슬 지원).
   - 문 5종·창문 4종 드래그 배치 및 3핸들 조절, 벽 그리기/삭제/방 경계 T자 분할, 선택 벽 기준 전체 도면 1:1 치수 보정, 50단계 Undo/Redo(`Ctrl+Z`/`Ctrl+Y`).
2. **1.5단계 (완료): 도면 이미지 원클릭 AI 자동 3D 변환**
   - Node.js Express 백엔드(`server/index.mjs`) + `gemini-3.1-pro-preview(thinking=HIGH)` 정규화 좌표(0~1000) 기반 정밀 mm 환산, 130mm 끝점 자석 스냅, T자 교차점 벽 자동 분할, 추정 치수 한글 질문 보정.
   - `ACCESS_PIN` 보호, 한국 시간(KST) 자정 초기화 일일 횟수 제한, `400/404/429/503` 예비 모델 자동 폴백.
3. **2단계 (완료): 벽지·바닥재·조명 시뮬레이터 및 전문가 카메라/뷰포트**
   - 벽 앞·뒷면 개별 벽지 6종, Canvas 프로시저럴 바닥재 10종(마루·포세린·테라조·육각 타일 등), 천장 토글(`BackSide`).
   - 풀프레임 렌즈 초점거리(12/16/24/35/50mm), 시선·타겟 높이 듀얼 드래그 슬라이더, 2D 카메라/타겟 양방향 연동, `WASD`/방향키 이동, **3D 16:9 구도 틀(세이프 프레임)**.
   - 다운라이트·T5 간접조명·펜던트·벽부등 + 야간 무드 모드 + **스마트 광원 풀링(최대 8개 고정 풀)** 성능 최적화.
4. **3단계 (완료): 파라메트릭 가구·욕실·커튼·거울 46종 & 정렬(Align) 도구**
   - 6개 그룹 46종(주방 상부장 높이 제한, 좌우 반전, 실시간 광학 반사 거울 `RealMirrorPlane`, 커튼·블라인드), 2D/3D 직접 드래그·회전·크기 조절, 안 A/B/C 비교 슬롯.
   - `Ctrl+C / Ctrl+V / Ctrl+D` 연속 복사·붙여넣기, 2D 자석 가이드선, 다중 선택(`Shift+클릭` / 같은 종류 전체 선택) + 8종 정렬·등간격 배치, 높이(Z)·열림 방향 반영 방문 간섭 경고.
5. **4단계 (완료): AI 실사 재렌더링 스튜디오 & Render 웹 배포**
   - `gemini-3.1-flash-image` 16:9 2단계 품질(테스트 저화질 512px / 최종 Full HD 2K), 눈높이/조감도 전용 프롬프트, 전후 비교 슬라이더, 전체화면 400% 확대/팬, 버전 갤러리.
   - Render 라이브 배포 (`https://threed-interior-editor.onrender.com`).

## 6. 운영 규칙

- 모든 단계는 반드시 `SPEC.md`를 기준으로 삼아 한 단계씩 구현합니다.
- 각 단계 완료 후 **내장 브라우저에서 직접 동작을 검증**하고 **Git 커밋**으로 저장한 뒤 다음 단계로 넘어갑니다.
- 2~3단계 3D 화면은 가볍고 밝은 모델하우스 스타일을 유지하며, 사진급 표현은 4단계 AI 렌더링에 맡깁니다.
