# 범용 3D 인테리어 에디터 설계 기준서 (SPEC.md)

> 이 문서는 **범용 3D 인테리어 에디터** 프로젝트의 모든 개발 단계에서 공통으로 참조하는 단일 설계 기준 문서입니다.

## 1. 프로젝트 개요 및 핵심 설계 철학

- **목표**: 평면도 이미지나 방 사진에 실제 치수(`mm`)를 결합해 3D 공간을 세우고, 360도 회전·확대/축소·벽지/바닥재 실시간 교체·가구 이동/배치를 자유롭게 실험한 뒤 원하는 구도만 **AI 실사 이미지**로 재렌더링하는 범용 웹 앱.
- **역할 분리 원칙**:
  - **웹 3D 엔진 (브라우저)**: 치수 검증, 동선·간섭 확인, 반복 배치 실험을 비용 없이 100% 정확하고 가볍게 처리(밝고 깔끔한 모델하우스 수준 유지).
  - **AI 실사 렌더링 (4단계~)**: 실제 조명, 그림자, 사진급 마감재 질감 표현을 전담.
- **공간 모델링 원칙**:
  - 모든 벽은 단순 직사각형이 아니라 **시작점과 끝점 좌표로 연결하는 폴리곤(다각형) 방식**으로 설계해 돌출 기둥과 사선 외벽까지 예외 없이 표현.
  - **단위 규칙**: 내부 3D 좌표는 `1 unit = 1m`로 통일, 사용자 화면의 모든 치수 입력 및 거리 표기는 건축 표준 **`mm`** 단위 사용.
  - **기본 천장고**: `2300mm`.

## 2. 테스트 기준 도면 치수 (참고용)

- 기본 천장 높이: `2300mm`
- 거실: `4800 x 5470mm`
- 방4(서재): `2400 x 5200mm`
- 방3(우측 끝방): `3300 x 4300mm` (우측 외벽 사선 구조 포함)
- 안방 확장: `3000 x 2800mm`
- 가려지거나 해상도가 낮은 구역(안방, 방2, 주방, 복도, 문·창문 세부 치수)은 **도면 트레이싱 축척 보정** 및 **실측값 직접 덮어쓰기 UI**로 보정.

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
  /** 벽 시작점(start)으로부터 개구부 중심 또는 시작 위치까지의 거리 (mm) */
  offsetMm: number;
  widthMm: number;
  heightMm: number;
  /** 창틀 하단 높이 (문은 0, 일반 창문 예: 900mm) */
  sillHeightMm: number;
  /** 방문 열림 방향 및 반경 표시용 (선택) */
  swingDirection?: 'in-left' | 'in-right' | 'out-left' | 'out-right';
}

export interface Wall {
  id: string;
  /** 평면 좌표 (mm 단위) */
  start: { x: number; y: number };
  end: { x: number; y: number };
  /** 벽 두께 (기본 150mm) */
  thicknessMm: number;
  /** 벽지 재질 ID (예: 'warm-white', 'light-gray', 'beige', 'point-sage') */
  materialId: string;
  openings: Opening[];
}

export interface Room {
  id: string;
  name: string;
  /** 다각형 꼭짓점 좌표 목록 (mm 단위) */
  polygon: Array<{ x: number; y: number }>;
  /** 바닥재 ID (예: 'beige-porcelain', 'natural-wood', 'walnut-wood', 'herringbone') */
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
  position: { x: number; y: number; z: number }; // mm
  rotationDeg: number;
  dimensionsMm: { width: number; depth: number; height: number };
  color: string;
  material: 'wood' | 'fabric' | 'leather' | 'white' | 'metal';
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

## 5. 5단계 구현 로드맵 및 검증 기준

1. **1단계: 프로젝트 세팅 및 2D 도면 트레이싱과 치수 입력기**
   - React + Vite + TypeScript + Tailwind + Three.js + Zustand 기본 구성, 좌측 2D 도면 / 우측 3D 뷰 분할 화면.
   - 도면 이미지 업로드 및 투명도 조절, 두 점 선택 후 실제 길이(mm) 입력으로 전체 비율을 환산하는 축척 보정 도구.
   - 직각 스냅과 사선 외벽을 모두 지원하는 벽체 그리기, 길이·두께·천장고(`2300mm`) 숫자 수정, 벽 위 문·창문 배치, 방 구획(다각형) 지정, JSON 저장 및 불러오기.
   - **검증 기준**: 사선 외벽과 방 구획을 2D로 깔끔하게 따고 치수 수정 시 즉시 반영되며 JSON 저장/복원이 정상 작동.
2. **2단계: 실시간 3D 공간 생성 및 벽지·바닥재·조명 시뮬레이터**
   - 2D 벽 좌표를 천장고 2300mm 3D 벽체로 세우고 문/창문 실제 개구부·프레임 생성, 방별 다각형 바닥 및 숨김 전환 천장.
   - 360도 회전/줌/이동, 눈높이 시점(1600mm), 방별 원클릭 시점 이동.
   - 집 전체/방별 바닥재·벽지 실시간 교체 팔레트 및 주백색/주광색/전구색 조명 전환·밝기 조절.
   - **검증 기준**: 360도 회전 시 벽면 겹침/깨짐 없음, 개구부 정확, 마감재 즉시 반영.
3. **3단계: 코드형 가구 라이브러리 15종 및 동선·간섭 검증**
   - 파라메트릭 기본 가구 15종 생성, 바닥 드래그 이동, 15도/90도 회전, 복제/삭제, 치수(mm)·색상·재질 조절.
   - 가까운 벽/가구까지 남은 거리(mm) 자동 표시, 방문 열림 반경 간섭 시 붉은 경고 표시.
   - 배치 안 A / B / C 슬롯 저장 및 원클릭 비교 전환.
4. **4단계: AI 실사 재렌더링 및 전후 비교 백엔드 연동**
   - Node.js Express 백엔드 프록시(API 키 격리, PIN 잠금, 일일 횟수 제한).
   - 3D 카메라 고해상도 PNG 캡처 + 마감재/조명/스타일 메모 자동 프롬프트 조합 → 실사 이미지 생성.
   - 좌우 스플릿 전후 비교 슬라이더 및 버전별 갤러리.
5. **5단계: 범용 자동화 확장 (이미지·평면도 자동 3D 초안 추출) 및 웹 배포**
   - 멀티모달 구조화 출력으로 사진/도면 → 표준 JSON 초안 자동 추출 → 2D 반자동 보정 → 3D/AI 렌더링 연결.

## 6. 운영 규칙

- 모든 단계는 반드시 `SPEC.md`를 기준으로 삼아 한 단계씩 구현합니다.
- 각 단계 완료 후 **내장 브라우저에서 직접 동작을 검증**하고 **Git 커밋**으로 저장한 뒤 다음 단계로 넘어갑니다.
- 2~3단계 3D 화면은 가볍고 밝은 모델하우스 스타일을 유지하며, 사진급 표현은 4단계 AI 렌더링에 맡깁니다.
