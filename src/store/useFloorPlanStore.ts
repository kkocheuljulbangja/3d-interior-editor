import { create } from 'zustand';
import type {
  AiAnalysisState,
  DoorStyle,
  EditorTool,
  FloorPlanProject,
  FurnitureCategory,
  FurnitureItem,
  LayoutSlotKey,
  Opening,
  OpeningStyle,
  OpeningType,
  Point2D,
  RenderHistoryItem,
  RenderQuality,
  SelectionTarget,
  UnderlayState,
  Wall,
  WindowStyle,
} from '../types/floorplan';
import { getPresetForOpening } from '../data/openingCatalog';
import {
  FURNITURE_CATALOG,
  getFurnitureAiStyleDesc,
  getFurnitureMinElevationMm,
  isLightFixture,
} from '../data/furnitureCatalog';
import type { LightingPreset } from '../data/materialCatalog';

export type CameraMode = 'orbit' | 'eye_level';

export type ViewLayoutMode = 'split' | '2d' | '3d';

export type FurnitureAlignMode =
  | 'left'
  | 'centerX'
  | 'right'
  | 'top'
  | 'centerY'
  | 'bottom'
  | 'distributeX'
  | 'distributeY';

export interface CameraRequest {
  id: number;
  mode: CameraMode;
  position: [number, number, number];
  target: [number, number, number];
  /** true이면 애니메이션 없이 즉시 해당 위치로 스냅 (2D 카메라/타겟 드래그용) */
  immediate?: boolean;
}

export interface LiveCameraPoseMm {
  position: { x: number; y: number; z: number }; // x, y: 평면 mm, z: 바닥 높이 mm
  target: { x: number; y: number; z: number };
}
import {
  EMPTY_PROJECT,
  SAMPLE_PROJECT,
  SAMPLE_UNDERLAY_CONFIG,
} from '../data/sampleProject';
import { createId, resizeWallEnd } from '../utils/geometry';

interface FloorPlanStore {
  project: FloorPlanProject;
  activeTool: EditorTool;
  selectedDoorStyle: DoorStyle;
  selectedWindowStyle: WindowStyle;
  orthoSnap: boolean;
  gridSnapMm: number;
  selection: SelectionTarget;
  underlay: UnderlayState;
  history: FloorPlanProject[];
  future: FloorPlanProject[];
  ai: AiAnalysisState;

  // 2단계: 조명 · 천장 · 카메라 투어 상태
  lightingPreset: LightingPreset;
  lightingIntensity: number; // 0.5 ~ 1.4
  nightMoodMode: boolean;
  showCeiling: boolean;
  cameraMode: CameraMode;
  activeRoomCameraId: string | null;
  cameraRequest: CameraRequest | null;
  /** 풀프레임 기준 카메라 렌즈 초점거리 (12mm 초광각 ~ 50mm 표준, 기본 24mm) */
  focalLengthMm: number;
  /** 2D 평면도에 카메라/타겟/시야각 부채꼴 표시 여부 */
  showCameraIn2D: boolean;
  /** 3D 뷰포트 16:9 렌더링 구도 틀(세이프 프레임) 표시 여부 */
  viewportAspect16x9: boolean;
  /** 현재 3D 뷰포트의 실시간 카메라 위치 & 타겟 위치 (mm) */
  liveCameraPose: LiveCameraPoseMm;

  // 2단계 액션
  setLightingPreset: (preset: LightingPreset) => void;
  setLightingIntensity: (intensity: number) => void;
  toggleNightMoodMode: () => void;
  toggleShowCeiling: () => void;
  setFocalLengthMm: (mm: number) => void;
  toggleShowCameraIn2D: () => void;
  toggleViewportAspect16x9: () => void;
  syncLiveCameraPose: (pose: LiveCameraPoseMm) => void;
  setManualCameraPose: (
    patch: {
      position?: Partial<{ x: number; y: number; z: number }>;
      target?: Partial<{ x: number; y: number; z: number }>;
    },
    immediate?: boolean
  ) => void;
  applyWallMaterialToAll: (materialId: string) => void;
  applyFloorMaterialToAll: (floorMaterialId: string) => void;
  focusOverviewCamera: () => void;
  focusRoomCamera: (roomId: string, mode?: CameraMode) => void;
  setCameraMode: (mode: CameraMode) => void;

  // AI 도면 자동 3D 변환
  checkAiServerHealth: () => Promise<void>;
  analyzeFloorPlanImage: (
    image: { dataUrl: string; mimeType: string; width: number; height: number },
    options?: { userNote?: string; includeAnswers?: boolean }
  ) => Promise<void>;
  setAiQuestionAnswer: (id: string, answer: string) => void;
  clearAiError: () => void;

  // 도구 및 옵션
  setActiveTool: (tool: EditorTool) => void;
  setSelectedDoorStyle: (style: DoorStyle) => void;
  setSelectedWindowStyle: (style: WindowStyle) => void;
  toggleOrthoSnap: () => void;
  setGridSnapMm: (mm: number) => void;
  setSelection: (target: SelectionTarget) => void;
  deleteSelected: () => void;

  // 프로젝트 메타
  setProjectName: (name: string) => void;
  setCeilingHeightMm: (mm: number) => void;
  loadProject: (proj: FloorPlanProject) => void;
  loadSampleProject: () => void;
  resetEmptyProject: () => void;
  undo: () => void;
  redo: () => void;

  // 밑그림 및 축척 보정
  setUnderlayImage: (dataUrl: string, naturalWidth: number, naturalHeight: number) => void;
  clearUnderlayImage: () => void;
  setUnderlayOpacity: (opacity: number) => void;
  toggleUnderlayVisible: () => void;
  applyCalibration: (pixelDistance: number, realLengthMm: number) => void;

  // 벽체 CRUD
  addWall: (start: Point2D, end: Point2D, thicknessMm?: number) => string;
  updateWall: (wallId: string, patch: Partial<Omit<Wall, 'id' | 'openings'>>) => void;
  updateWallLength: (wallId: string, newLengthMm: number) => void;
  rescaleEntireProjectByWall: (wallId: string, targetLengthMm: number) => void;
  deleteWall: (wallId: string) => void;

  // 개구부(문/창문) CRUD
  addOpening: (
    wallId: string,
    type: OpeningType,
    offsetMm: number,
    options?: { style?: OpeningStyle; widthMm?: number }
  ) => string;
  pushHistorySnapshot: () => void;
  updateOpening: (wallId: string, openingId: string, patch: Partial<Omit<Opening, 'id'>>) => void;
  updateOpeningLive: (wallId: string, openingId: string, patch: Partial<Omit<Opening, 'id'>>) => void;
  deleteOpening: (wallId: string, openingId: string) => void;

  // 방(다각형) CRUD
  addRoom: (polygon: Point2D[], name?: string) => string;
  updateRoom: (roomId: string, patch: { name?: string; floorMaterialId?: string }) => void;
  deleteRoom: (roomId: string) => void;

  // 3단계: 가구 CRUD & 안 A/B/C 비교 슬롯 & 클립보드 복붙 & 다중 선택 정렬(Align)
  layoutSlots: Record<LayoutSlotKey, FurnitureItem[] | null>;
  activeSlot: LayoutSlotKey | null;
  selectedFurnitureIds: string[];
  clipboardFurniture: FurnitureItem | null;
  clipboardPasteCount: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  clearToast: () => void;
  toggleFurnitureMultiSelect: (id: string) => void;
  selectSameCategoryFurniture: (id: string) => void;
  alignSelectedFurniture: (mode: FurnitureAlignMode) => void;
  addFurniture: (category: FurnitureCategory, position?: Point2D) => string;
  updateFurniture: (
    id: string,
    patch: Partial<Omit<FurnitureItem, 'id' | 'category'>>
  ) => void;
  updateFurnitureLive: (
    id: string,
    patch: Partial<Omit<FurnitureItem, 'id' | 'category'>>
  ) => void;
  rotateFurniture: (id: string, deltaDeg: number) => void;
  toggleFlipFurniture: (id: string) => void;
  duplicateFurniture: (id: string) => string | null;
  copySelectedFurniture: () => boolean;
  pasteFurniture: () => string | null;
  duplicateSelectedFurniture: () => string | null;
  deleteFurniture: (id: string) => void;
  saveLayoutSlot: (slot: LayoutSlotKey) => void;
  loadLayoutSlot: (slot: LayoutSlotKey) => void;

  // 4단계: AI 실사 재렌더링 & 전후 비교 갤러리 & AI 텍스트 명령 수정
  renderStudioOpen: boolean;
  pendingSnapshotUrl: string | null;
  isRenderingPhotoreal: boolean;
  renderError: string | null;
  renderHistory: RenderHistoryItem[];
  activeRenderId: string | null;
  viewResetTick: number;
  panelResetTick: number;
  /** 화면 표시 모드: 'split'(2D+3D 반반) | '2d'(2D 전체) | '3d'(3D 전체) */
  viewLayout: ViewLayoutMode;
  /** 좌측 가구 사이드바 열림 여부 */
  leftSidebarOpen: boolean;
  /** 우측 속성 사이드바 열림 여부 */
  rightSidebarOpen: boolean;
  /** 3D 뷰포트 위 플로팅 조작판(시선·타겟 높이, WASD, 방별 시점, AI 버튼) 표시 여부 */
  show3DHud: boolean;
  setViewLayout: (mode: ViewLayoutMode) => void;
  setLeftSidebarOpen: (open: boolean) => void;
  setRightSidebarOpen: (open: boolean) => void;
  toggleFocusMode: () => void;
  toggleShow3DHud: () => void;
  aiCommandBusy: boolean;
  aiCommandReply: string | null;
  aiCommandError: string | null;
  runAiEditCommand: (instruction: string) => Promise<void>;
  clearAiCommandStatus: () => void;
  triggerViewReset: () => void;
  triggerPanelReset: () => void;
  openRenderStudio: (snapshotUrl: string) => void;
  closeRenderStudio: () => void;
  setActiveRenderId: (id: string | null) => void;
  runPhotorealRender: (
    styleMemo: string,
    quality?: RenderQuality,
    pin?: string
  ) => Promise<void>;
}

const cloneProject = (p: FloorPlanProject): FloorPlanProject =>
  JSON.parse(JSON.stringify(p));

export const useFloorPlanStore = create<FloorPlanStore>((set, get) => ({
  project: cloneProject(SAMPLE_PROJECT),
  activeTool: 'select',
  selectedDoorStyle: 'hinged_door',
  selectedWindowStyle: 'standard_window',
  orthoSnap: true,
  gridSnapMm: 50,
  selection: null,
  underlay: { ...SAMPLE_UNDERLAY_CONFIG },
  history: [],
  future: [],
  lightingPreset: 'neutral',
  lightingIntensity: 1.0,
  nightMoodMode: false,
  showCeiling: false,
  cameraMode: 'orbit',
  activeRoomCameraId: null,
  cameraRequest: null,
  focalLengthMm: 24,
  showCameraIn2D: true,
  viewportAspect16x9: false,
  liveCameraPose: {
    position: { x: 10500, y: 21000, z: 14000 },
    target: { x: 8500, y: 6000, z: 0 },
  },
  layoutSlots: { A: null, B: null, C: null },
  activeSlot: null,
  selectedFurnitureIds: [],
  clipboardFurniture: null,
  clipboardPasteCount: 0,
  toastMessage: null,
  showToast: (msg) => set({ toastMessage: msg }),
  clearToast: () => set({ toastMessage: null }),
  renderStudioOpen: false,
  pendingSnapshotUrl: null,
  isRenderingPhotoreal: false,
  renderError: null,
  renderHistory: [],
  activeRenderId: null,
  viewResetTick: 0,
  panelResetTick: 0,
  viewLayout: 'split',
  leftSidebarOpen: true,
  rightSidebarOpen: true,
  show3DHud: true,
  aiCommandBusy: false,
  aiCommandReply: null,
  aiCommandError: null,
  ai: {
    isAnalyzing: false,
    summary: null,
    error: null,
    errorCode: null,
    questions: [],
    serverHasApiKey: null,
    serverReachable: null,
    dailyRenderLimit: 30,
    dailyRenderRemaining: 30,
    pinRequired: false,
    lastImage: null,
  },

  checkAiServerHealth: async () => {
    try {
      const res = await fetch('/api/health');
      if (!res.ok) throw new Error('health failed');
      const data = await res.json();
      set((s) => ({
        ai: {
          ...s.ai,
          serverReachable: true,
          serverHasApiKey: Boolean(data.hasApiKey),
          dailyRenderLimit: Number(data.dailyRenderLimit ?? 30),
          dailyRenderRemaining: Number(data.dailyRenderRemaining ?? 30),
          pinRequired: Boolean(data.pinRequired),
        },
      }));
    } catch {
      set((s) => ({
        ai: {
          ...s.ai,
          serverReachable: false,
          serverHasApiKey: false,
        },
      }));
    }
  },

  analyzeFloorPlanImage: async (image, options) => {
    const state = get();
    const answered = options?.includeAnswers
      ? state.ai.questions
          .filter((q) => q.answer.trim().length > 0)
          .map((q) => ({ question: q.question, answer: q.answer.trim() }))
      : [];

    set((s) => ({
      ai: {
        ...s.ai,
        isAnalyzing: true,
        error: null,
        errorCode: null,
        lastImage: image,
      },
    }));

    try {
      const res = await fetch('/api/analyze-floorplan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: image.dataUrl,
          mimeType: image.mimeType,
          imageWidth: image.width,
          imageHeight: image.height,
          ceilingHeightMm: state.project.meta.ceilingHeightMm,
          userNote: options?.userNote,
          answers: answered,
          previousProject: options?.includeAnswers ? state.project : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        set((s) => ({
          ai: {
            ...s.ai,
            isAnalyzing: false,
            errorCode: data.error || 'API_ERROR',
            error: data.message || 'AI 도면 분석에 실패했어. 잠시 후 다시 시도해 줘.',
          },
        }));
        return;
      }

      const newProject = data.project as FloorPlanProject;
      const align = data.underlayAlignment || {
        offsetXMm: 0,
        offsetYMm: 0,
        pixelsPerMm: image.width / 14000,
      };

      set((s) => ({
        history: [...s.history.slice(-19), cloneProject(s.project)],
        project: newProject,
        selection: null,
        underlay: {
          dataUrl: image.dataUrl,
          naturalWidth: image.width,
          naturalHeight: image.height,
          offsetXMm: align.offsetXMm,
          offsetYMm: align.offsetYMm,
          pixelsPerMm: align.pixelsPerMm,
          opacity: 0.38,
          visible: true,
        },
        ai: {
          ...s.ai,
          isAnalyzing: false,
          summary: data.summary || 'AI가 도면을 3D로 자동 변환했어!',
          error: null,
          errorCode: null,
          questions: Array.isArray(data.questions)
            ? data.questions.map((q: { id: string; targetRoomName: string; question: string; estimatedText: string }) => ({
                ...q,
                answer: '',
              }))
            : [],
        },
      }));
    } catch {
      set((s) => ({
        ai: {
          ...s.ai,
          isAnalyzing: false,
          errorCode: 'SERVER_OFFLINE',
          error:
            'AI 백엔드 서버(포트 3001)에 연결할 수 없어. 서버가 실행 중인지 확인해 줘!',
        },
      }));
    }
  },

  setAiQuestionAnswer: (id, answer) =>
    set((s) => ({
      ai: {
        ...s.ai,
        questions: s.ai.questions.map((q) => (q.id === id ? { ...q, answer } : q)),
      },
    })),

  clearAiError: () =>
    set((s) => ({
      ai: { ...s.ai, error: null, errorCode: null },
    })),

  setLightingPreset: (preset) => set({ lightingPreset: preset }),
  setLightingIntensity: (intensity) =>
    set({ lightingIntensity: Math.max(0.4, Math.min(1.5, intensity)) }),
  toggleNightMoodMode: () => set((s) => ({ nightMoodMode: !s.nightMoodMode })),
  toggleShowCeiling: () => set((s) => ({ showCeiling: !s.showCeiling })),
  setFocalLengthMm: (mm) =>
    set({ focalLengthMm: Math.max(10, Math.min(85, Math.round(mm) || 24)) }),
  toggleShowCameraIn2D: () => set((s) => ({ showCameraIn2D: !s.showCameraIn2D })),
  toggleViewportAspect16x9: () =>
    set((s) => ({ viewportAspect16x9: !s.viewportAspect16x9 })),
  syncLiveCameraPose: (pose) => set({ liveCameraPose: pose }),
  setManualCameraPose: (patch, immediate = true) => {
    const cur = get().liveCameraPose;
    const nextPos = {
      x: Math.round(patch.position?.x ?? cur.position.x),
      y: Math.round(patch.position?.y ?? cur.position.y),
      z: Math.max(200, Math.min(25000, Math.round(patch.position?.z ?? cur.position.z))),
    };
    const nextTarget = {
      x: Math.round(patch.target?.x ?? cur.target.x),
      y: Math.round(patch.target?.y ?? cur.target.y),
      z: Math.max(0, Math.min(10000, Math.round(patch.target?.z ?? cur.target.z))),
    };
    const nextMode: CameraMode = nextPos.z <= 2600 ? 'eye_level' : 'orbit';
    set({
      cameraMode: nextMode,
      liveCameraPose: { position: nextPos, target: nextTarget },
      cameraRequest: {
        id: Date.now() + Math.random(),
        mode: nextMode,
        position: [nextPos.x * 0.001, nextPos.z * 0.001, nextPos.y * 0.001],
        target: [nextTarget.x * 0.001, nextTarget.z * 0.001, nextTarget.y * 0.001],
        immediate,
      },
    });
  },

  applyWallMaterialToAll: (materialId) =>
    set((s) => ({
      history: [...s.history.slice(-49), cloneProject(s.project)],
      future: [],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) => ({
          ...w,
          materialId,
          materialIdFront: undefined,
          materialIdBack: undefined,
        })),
      },
    })),

  applyFloorMaterialToAll: (floorMaterialId) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        rooms: s.project.rooms.map((r) => ({ ...r, floorMaterialId })),
      },
    })),

  focusOverviewCamera: () => {
    const walls = get().project.walls;
    let cx = 8;
    let cz = 6;
    if (walls.length > 0) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const w of walls) {
        minX = Math.min(minX, w.start.x, w.end.x);
        maxX = Math.max(maxX, w.start.x, w.end.x);
        minY = Math.min(minY, w.start.y, w.end.y);
        maxY = Math.max(maxY, w.start.y, w.end.y);
      }
      cx = ((minX + maxX) / 2) * 0.001;
      cz = ((minY + maxY) / 2) * 0.001;
    }
    set({
      cameraMode: 'orbit',
      activeRoomCameraId: null,
      cameraRequest: {
        id: Date.now(),
        mode: 'orbit',
        position: [cx + 2, 14, cz + 15],
        target: [cx, 0, cz],
      },
    });
  },

  focusRoomCamera: (roomId, forcedMode) => {
    const state = get();
    const room = state.project.rooms.find((r) => r.id === roomId);
    if (!room || room.polygon.length === 0) return;

    const sum = room.polygon.reduce(
      (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
      { x: 0, y: 0 }
    );
    const cx = (sum.x / room.polygon.length) * 0.001;
    const cz = (sum.y / room.polygon.length) * 0.001;
    const mode = forcedMode ?? state.cameraMode;

    if (mode === 'eye_level') {
      // 지상 1600mm 눈높이 시점: 방 중심에서 남향/전면을 바라보도록 배치
      set({
        cameraMode: 'eye_level',
        activeRoomCameraId: roomId,
        cameraRequest: {
          id: Date.now(),
          mode: 'eye_level',
          position: [cx, 1.6, cz - 0.65],
          target: [cx, 1.45, cz + 1.8],
        },
      });
    } else {
      // 조감도: 해당 방 위로 깔끔하게 클로즈업
      set({
        cameraMode: 'orbit',
        activeRoomCameraId: roomId,
        cameraRequest: {
          id: Date.now(),
          mode: 'orbit',
          position: [cx + 1.2, 6.2, cz + 5.2],
          target: [cx, 0.5, cz],
        },
      });
    }
  },

  setCameraMode: (mode) => {
    const state = get();
    if (mode === 'orbit') {
      state.focusOverviewCamera();
      return;
    }
    // 눈높이 모드로 전환 시: 현재 선택된 방 -> 거실 -> 첫 번째 방 순서로 바로 입장!
    const selRoomId = state.selection?.type === 'room' ? state.selection.id : null;
    const targetRoom =
      (state.activeRoomCameraId &&
        state.project.rooms.find((r) => r.id === state.activeRoomCameraId)) ||
      (selRoomId && state.project.rooms.find((r) => r.id === selRoomId)) ||
      state.project.rooms.find((r) => r.name.includes('거실')) ||
      state.project.rooms[0];

    if (targetRoom) {
      state.focusRoomCamera(targetRoom.id, 'eye_level');
    } else {
      set({
        cameraMode: 'eye_level',
        cameraRequest: {
          id: Date.now(),
          mode: 'eye_level',
          position: [5, 1.6, 4],
          target: [5, 1.45, 7],
        },
      });
    }
  },

  setActiveTool: (tool) => set({ activeTool: tool }),
  setSelectedDoorStyle: (style) => set({ selectedDoorStyle: style }),
  setSelectedWindowStyle: (style) => set({ selectedWindowStyle: style }),
  toggleOrthoSnap: () => set((s) => ({ orthoSnap: !s.orthoSnap })),
  setGridSnapMm: (mm) => set({ gridSnapMm: mm }),
  setSelection: (target) =>
    set({
      selection: target,
      selectedFurnitureIds: target?.type === 'furniture' ? [target.id] : [],
    }),

  toggleFurnitureMultiSelect: (id) =>
    set((s) => {
      const exists = s.selectedFurnitureIds.includes(id);
      const nextIds = exists
        ? s.selectedFurnitureIds.filter((fid) => fid !== id)
        : [...s.selectedFurnitureIds, id];
      const nextPrimary = nextIds.length > 0 ? nextIds[nextIds.length - 1] : null;
      return {
        selectedFurnitureIds: nextIds,
        selection: nextPrimary ? { type: 'furniture', id: nextPrimary } : null,
      };
    }),

  selectSameCategoryFurniture: (id) =>
    set((s) => {
      const target = s.project.furniture.find((f) => f.id === id);
      if (!target) return s;
      const sameIds = s.project.furniture
        .filter((f) => f.category === target.category)
        .map((f) => f.id);
      return {
        selectedFurnitureIds: sameIds,
        selection: { type: 'furniture', id },
        toastMessage: `'${target.name}' ${sameIds.length}개 모두 선택됨! 상단 정렬 버튼을 눌러봐`,
      };
    }),

  alignSelectedFurniture: (mode) =>
    set((s) => {
      const ids = s.selectedFurnitureIds;
      if (ids.length < 2) return s;
      const targets = s.project.furniture.filter((f) => ids.includes(f.id));
      if (targets.length < 2) return s;

      // 회전 감안한 각 가구의 대략적인 반폭/반깊이 계산 (끝선 정렬용)
      const getHalfBounds = (f: FurnitureItem) => {
        const rad = (f.rotationDeg * Math.PI) / 180;
        const c = Math.abs(Math.cos(rad));
        const sn = Math.abs(Math.sin(rad));
        const hw = (f.dimensionsMm.width * c + f.dimensionsMm.depth * sn) / 2;
        const hd = (f.dimensionsMm.width * sn + f.dimensionsMm.depth * c) / 2;
        return { hw, hd };
      };

      const posMap = new Map<string, { x: number; y: number }>();

      if (mode === 'left') {
        const minEdge = Math.min(...targets.map((f) => f.position.x - getHalfBounds(f).hw));
        targets.forEach((f) => {
          const { hw } = getHalfBounds(f);
          posMap.set(f.id, { x: Math.round(minEdge + hw), y: f.position.y });
        });
      } else if (mode === 'right') {
        const maxEdge = Math.max(...targets.map((f) => f.position.x + getHalfBounds(f).hw));
        targets.forEach((f) => {
          const { hw } = getHalfBounds(f);
          posMap.set(f.id, { x: Math.round(maxEdge - hw), y: f.position.y });
        });
      } else if (mode === 'centerX') {
        const avgX = Math.round(
          targets.reduce((acc, f) => acc + f.position.x, 0) / targets.length
        );
        targets.forEach((f) => posMap.set(f.id, { x: avgX, y: f.position.y }));
      } else if (mode === 'top') {
        const minEdge = Math.min(...targets.map((f) => f.position.y - getHalfBounds(f).hd));
        targets.forEach((f) => {
          const { hd } = getHalfBounds(f);
          posMap.set(f.id, { x: f.position.x, y: Math.round(minEdge + hd) });
        });
      } else if (mode === 'bottom') {
        const maxEdge = Math.max(...targets.map((f) => f.position.y + getHalfBounds(f).hd));
        targets.forEach((f) => {
          const { hd } = getHalfBounds(f);
          posMap.set(f.id, { x: f.position.x, y: Math.round(maxEdge - hd) });
        });
      } else if (mode === 'centerY') {
        const avgY = Math.round(
          targets.reduce((acc, f) => acc + f.position.y, 0) / targets.length
        );
        targets.forEach((f) => posMap.set(f.id, { x: f.position.x, y: avgY }));
      } else if (mode === 'distributeX' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.position.x - b.position.x);
        const firstX = sorted[0].position.x;
        const lastX = sorted[sorted.length - 1].position.x;
        const step = (lastX - firstX) / (sorted.length - 1);
        sorted.forEach((f, idx) => {
          posMap.set(f.id, { x: Math.round(firstX + step * idx), y: f.position.y });
        });
      } else if (mode === 'distributeY' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.position.y - b.position.y);
        const firstY = sorted[0].position.y;
        const lastY = sorted[sorted.length - 1].position.y;
        const step = (lastY - firstY) / (sorted.length - 1);
        sorted.forEach((f, idx) => {
          posMap.set(f.id, { x: f.position.x, y: Math.round(firstY + step * idx) });
        });
      } else {
        return s;
      }

      const modeLabelMap: Record<FurnitureAlignMode, string> = {
        left: '왼쪽 맞춤',
        centerX: '세로 중앙선 맞춤',
        right: '오른쪽 맞춤',
        top: '위쪽 맞춤',
        centerY: '가로 중앙선 맞춤',
        bottom: '아래쪽 맞춤',
        distributeX: '가로 일정 간격 정렬',
        distributeY: '세로 일정 간격 정렬',
      };

      return {
        history: [...s.history.slice(-49), cloneProject(s.project)],
        future: [],
        project: {
          ...s.project,
          furniture: s.project.furniture.map((f) => {
            const np = posMap.get(f.id);
            return np ? { ...f, position: { ...f.position, x: np.x, y: np.y } } : f;
          }),
        },
        toastMessage: `${targets.length}개 항목 ${modeLabelMap[mode]} 완료!`,
      };
    }),

  deleteSelected: () => {
    const state = get();
    if (state.selectedFurnitureIds.length > 1) {
      const idSet = new Set(state.selectedFurnitureIds);
      set((s) => ({
        history: [...s.history.slice(-49), cloneProject(s.project)],
        future: [],
        project: {
          ...s.project,
          furniture: s.project.furniture.filter((f) => !idSet.has(f.id)),
        },
        selection: null,
        selectedFurnitureIds: [],
        toastMessage: `${idSet.size}개 항목 삭제됨`,
      }));
      return;
    }
    const sel = state.selection;
    if (!sel) return;
    if (sel.type === 'furniture') {
      state.deleteFurniture(sel.id);
    } else if (sel.type === 'opening') {
      state.deleteOpening(sel.wallId, sel.openingId);
    } else if (sel.type === 'wall') {
      state.deleteWall(sel.id);
    } else if (sel.type === 'room') {
      state.deleteRoom(sel.id);
    }
  },

  setProjectName: (name) =>
    set((s) => ({
      project: { ...s.project, meta: { ...s.project.meta, name } },
    })),

  setCeilingHeightMm: (mm) =>
    set((s) => {
      const clamped = Math.max(1800, Math.min(5000, Math.round(mm) || 2300));
      return {
        history: [...s.history.slice(-19), cloneProject(s.project)],
        project: {
          ...s.project,
          meta: { ...s.project.meta, ceilingHeightMm: clamped },
        },
      };
    }),

  loadProject: (proj) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: cloneProject(proj),
      selection: null,
      underlay: {
        ...s.underlay,
        pixelsPerMm: proj.meta.scalePixelPerMm ?? s.underlay.pixelsPerMm,
        opacity: proj.meta.underlayOpacity ?? s.underlay.opacity,
      },
    })),

  loadSampleProject: () =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: cloneProject(SAMPLE_PROJECT),
      underlay: { ...SAMPLE_UNDERLAY_CONFIG },
      selection: null,
    })),

  resetEmptyProject: () =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: cloneProject(EMPTY_PROJECT),
      underlay: {
        dataUrl: null,
        naturalWidth: 0,
        naturalHeight: 0,
        offsetXMm: 0,
        offsetYMm: 0,
        pixelsPerMm: 0.1,
        opacity: 0.45,
        visible: false,
      },
      selection: null,
      activeRoomCameraId: null,
      layoutSlots: { A: null, B: null, C: null },
      activeSlot: null,
      ai: {
        ...s.ai,
        summary: null,
        error: null,
        errorCode: null,
        questions: [],
        lastImage: null,
      },
    })),

  undo: () =>
    set((s) => {
      if (s.history.length === 0) return s;
      const curStr = JSON.stringify(s.project);
      let idx = s.history.length - 1;
      // 클릭만 해서 쌓인 동일 스냅샷은 자동으로 건너뛰고 실제 변경 전 상태로 이동!
      while (idx >= 0 && JSON.stringify(s.history[idx]) === curStr) {
        idx -= 1;
      }
      if (idx < 0) {
        return { history: [] };
      }
      const previous = s.history[idx];
      return {
        project: cloneProject(previous),
        history: s.history.slice(0, idx),
        future: [...s.future.slice(-49), cloneProject(s.project)],
        selection: null,
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[s.future.length - 1];
      return {
        project: cloneProject(next),
        history: [...s.history.slice(-49), cloneProject(s.project)],
        future: s.future.slice(0, -1),
        selection: null,
      };
    }),

  setUnderlayImage: (dataUrl, naturalWidth, naturalHeight) =>
    set((s) => {
      // 기본 폭을 약 10,000mm(10m)에 맞춰 초기 배치
      const initialPixelsPerMm = naturalWidth > 0 ? naturalWidth / 10000 : 0.1;
      return {
        underlay: {
          ...s.underlay,
          dataUrl,
          naturalWidth,
          naturalHeight,
          offsetXMm: 0,
          offsetYMm: 0,
          pixelsPerMm: initialPixelsPerMm,
          visible: true,
        },
        project: {
          ...s.project,
          meta: {
            ...s.project.meta,
            scalePixelPerMm: initialPixelsPerMm,
          },
        },
      };
    }),

  clearUnderlayImage: () =>
    set((s) => ({
      underlay: {
        ...s.underlay,
        dataUrl: null,
        naturalWidth: 0,
        naturalHeight: 0,
      },
    })),

  setUnderlayOpacity: (opacity) =>
    set((s) => ({
      underlay: { ...s.underlay, opacity },
      project: {
        ...s.project,
        meta: { ...s.project.meta, underlayOpacity: opacity },
      },
    })),

  toggleUnderlayVisible: () =>
    set((s) => ({
      underlay: { ...s.underlay, visible: !s.underlay.visible },
    })),

  applyCalibration: (pixelDistance, realLengthMm) =>
    set((s) => {
      if (pixelDistance <= 0 || realLengthMm <= 0) return s;
      const newPixelsPerMm = pixelDistance / realLengthMm;
      return {
        underlay: {
          ...s.underlay,
          pixelsPerMm: newPixelsPerMm,
        },
        project: {
          ...s.project,
          meta: {
            ...s.project.meta,
            scalePixelPerMm: Number(newPixelsPerMm.toFixed(6)),
          },
        },
        activeTool: 'wall',
      };
    }),

  addWall: (start, end, thicknessMm = 150) => {
    const id = createId('w');
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: [
          ...s.project.walls,
          {
            id,
            start: { x: Math.round(start.x), y: Math.round(start.y) },
            end: { x: Math.round(end.x), y: Math.round(end.y) },
            thicknessMm,
            materialId: 'warm-white',
            openings: [],
          },
        ],
      },
      selection: { type: 'wall', id },
    }));
    return id;
  },

  updateWall: (wallId, patch) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId ? { ...w, ...patch } : w
        ),
      },
    })),

  updateWallLength: (wallId, newLengthMm) =>
    set((s) => ({
      history: [...s.history.slice(-49), cloneProject(s.project)],
      future: [],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId ? { ...w, end: resizeWallEnd(w, newLengthMm) } : w
        ),
      },
    })),

  rescaleEntireProjectByWall: (wallId, targetLengthMm) =>
    set((s) => {
      const targetWall = s.project.walls.find((w) => w.id === wallId);
      if (!targetWall || targetLengthMm < 300) return s;
      const curLen = Math.hypot(
        targetWall.end.x - targetWall.start.x,
        targetWall.end.y - targetWall.start.y
      );
      if (curLen < 50) return s;
      const factor = targetLengthMm / curLen;
      const scalePt = (p: Point2D) => ({
        x: Math.round(p.x * factor),
        y: Math.round(p.y * factor),
      });
      return {
        history: [...s.history.slice(-49), cloneProject(s.project)],
        future: [],
        underlay: {
          ...s.underlay,
          offsetXMm: Math.round(s.underlay.offsetXMm * factor),
          offsetYMm: Math.round(s.underlay.offsetYMm * factor),
          pixelsPerMm: s.underlay.pixelsPerMm / factor,
        },
        project: {
          ...s.project,
          meta: {
            ...s.project.meta,
            scalePixelPerMm: s.project.meta.scalePixelPerMm
              ? Number((s.project.meta.scalePixelPerMm / factor).toFixed(6))
              : null,
          },
          walls: s.project.walls.map((w) => ({
            ...w,
            start: scalePt(w.start),
            end: scalePt(w.end),
            openings: w.openings.map((op) => ({
              ...op,
              offsetMm: Math.round(op.offsetMm * factor),
              widthMm: Math.max(400, Math.round(op.widthMm * factor)),
            })),
          })),
          rooms: s.project.rooms.map((r) => ({
            ...r,
            polygon: r.polygon.map(scalePt),
          })),
          furniture: s.project.furniture.map((f) => ({
            ...f,
            position: {
              x: Math.round(f.position.x * factor),
              y: Math.round(f.position.y * factor),
              z: f.position.z,
            },
          })),
        },
      };
    }),

  deleteWall: (wallId) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: s.project.walls.filter((w) => w.id !== wallId),
      },
      selection:
        s.selection?.type === 'wall' && s.selection.id === wallId
          ? null
          : s.selection?.type === 'opening' && s.selection.wallId === wallId
            ? null
            : s.selection,
    })),

  addOpening: (wallId, type, offsetMm, options) => {
    const id = createId('op');
    const preset = getPresetForOpening(type, options?.style);
    const widthMm =
      options?.widthMm && options.widthMm >= 350
        ? Math.round(options.widthMm)
        : preset.defaultWidthMm;
    const newOpening: Opening = {
      id,
      type: preset.baseType,
      style: preset.style,
      offsetMm: Math.round(offsetMm),
      widthMm,
      heightMm: preset.defaultHeightMm,
      sillHeightMm: preset.defaultSillHeightMm,
      ...(preset.style === 'hinged_door' || preset.style === 'entrance_door'
        ? { swingDirection: 'in-left' as const }
        : {}),
    };
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId
            ? { ...w, openings: [...w.openings, newOpening] }
            : w
        ),
      },
      selection: { type: 'opening', wallId, openingId: id },
    }));
    return id;
  },

  pushHistorySnapshot: () =>
    set((s) => {
      const last = s.history[s.history.length - 1];
      if (last && JSON.stringify(last) === JSON.stringify(s.project)) {
        return s;
      }
      return {
        history: [...s.history.slice(-49), cloneProject(s.project)],
        future: [],
      };
    }),

  updateOpening: (wallId, openingId, patch) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId
            ? {
                ...w,
                openings: w.openings.map((op) =>
                  op.id === openingId ? { ...op, ...patch } : op
                ),
              }
            : w
        ),
      },
    })),

  updateOpeningLive: (wallId, openingId, patch) =>
    set((s) => ({
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId
            ? {
                ...w,
                openings: w.openings.map((op) =>
                  op.id === openingId ? { ...op, ...patch } : op
                ),
              }
            : w
        ),
      },
    })),

  deleteOpening: (wallId, openingId) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId
            ? { ...w, openings: w.openings.filter((op) => op.id !== openingId) }
            : w
        ),
      },
      selection: { type: 'wall', id: wallId },
    })),

  addRoom: (polygon, name) => {
    const id = createId('r');
    set((s) => {
      const roomName = name ?? `방 ${s.project.rooms.length + 1}`;
      return {
        history: [...s.history.slice(-19), cloneProject(s.project)],
        project: {
          ...s.project,
          rooms: [
            ...s.project.rooms,
            {
              id,
              name: roomName,
              polygon: polygon.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
              floorMaterialId: 'natural-wood',
            },
          ],
        },
        selection: { type: 'room', id },
      };
    });
    return id;
  },

  updateRoom: (roomId, patch) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        rooms: s.project.rooms.map((r) =>
          r.id === roomId ? { ...r, ...patch } : r
        ),
      },
    })),

  deleteRoom: (roomId) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        rooms: s.project.rooms.filter((r) => r.id !== roomId),
      },
      selection:
        s.selection?.type === 'room' && s.selection.id === roomId
          ? null
          : s.selection,
    })),

  addFurniture: (category, position) => {
    const preset = FURNITURE_CATALOG.find((c) => c.category === category) ?? FURNITURE_CATALOG[0];
    const state = get();
    // 기본 생성 위치: 전달받은 위치 -> 현재 선택/활성 방 중심 -> 거실 중심 -> (7500, 8800)
    let targetPos: Point2D = position ?? { x: 7500, y: 8800 };
    if (!position) {
      const selRoomId = state.selection?.type === 'room' ? state.selection.id : null;
      const targetRoom =
        (selRoomId && state.project.rooms.find((r) => r.id === selRoomId)) ||
        (state.activeRoomCameraId &&
          state.project.rooms.find((r) => r.id === state.activeRoomCameraId)) ||
        state.project.rooms.find((r) => r.name.includes('거실')) ||
        state.project.rooms[0];
      if (targetRoom && targetRoom.polygon.length > 0) {
        const sum = targetRoom.polygon.reduce(
          (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
          { x: 0, y: 0 }
        );
        // 같은 자리에 겹치지 않도록 가구 개수에 따라 살짝 오프셋
        const jitter = (state.project.furniture.length % 5) * 140 - 280;
        targetPos = {
          x: Math.round(sum.x / targetRoom.polygon.length + jitter),
          y: Math.round(sum.y / targetRoom.polygon.length + jitter),
        };
      }
    }

    const id = createId('f');
    const newItem: FurnitureItem = {
      id,
      category: preset.category,
      name: preset.name,
      position: { x: targetPos.x, y: targetPos.y, z: preset.elevationMm ?? 0 },
      rotationDeg: 0,
      dimensionsMm: { ...preset.dimensionsMm },
      color: preset.color,
      material: preset.material,
    };

    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      activeTool: 'select',
      project: {
        ...s.project,
        furniture: [...s.project.furniture, newItem],
      },
      selection: { type: 'furniture', id },
    }));
    return id;
  },

  updateFurniture: (id, patch) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        furniture: s.project.furniture.map((f) => {
          if (f.id !== id) return f;
          const merged = { ...f, ...patch };
          const minZ = getFurnitureMinElevationMm(f.category);
          if (merged.position.z < minZ) {
            merged.position = { ...merged.position, z: minZ };
          }
          return merged;
        }),
      },
    })),

  updateFurnitureLive: (id, patch) =>
    set((s) => ({
      project: {
        ...s.project,
        furniture: s.project.furniture.map((f) => {
          if (f.id !== id) return f;
          const merged = { ...f, ...patch };
          const minZ = getFurnitureMinElevationMm(f.category);
          if (merged.position.z < minZ) {
            merged.position = { ...merged.position, z: minZ };
          }
          return merged;
        }),
      },
    })),

  rotateFurniture: (id, deltaDeg) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        furniture: s.project.furniture.map((f) =>
          f.id === id
            ? { ...f, rotationDeg: ((f.rotationDeg + deltaDeg) % 360 + 360) % 360 }
            : f
        ),
      },
    })),

  toggleFlipFurniture: (id) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        furniture: s.project.furniture.map((f) =>
          f.id === id ? { ...f, flippedX: !f.flippedX } : f
        ),
      },
    })),

  duplicateFurniture: (id) => {
    const state = get();
    const orig = state.project.furniture.find((f) => f.id === id);
    if (!orig) return null;
    const newId = createId('f');
    // 조명 기구는 일렬 배치하기 편하게 회전 방향 따라 깔끔한 간격으로 옆에 복제
    const isLight = isLightFixture(orig.category);
    const stepX = isLight
      ? orig.category === 't5_indirect'
        ? Math.max(400, orig.dimensionsMm.width + 100)
        : 600
      : 250;
    const stepY = isLight ? 0 : 250;
    const rad = (orig.rotationDeg * Math.PI) / 180;
    const dx = isLight ? Math.round(Math.cos(rad) * stepX) : stepX;
    const dy = isLight ? Math.round(Math.sin(rad) * stepX) : stepY;

    const copy: FurnitureItem = {
      ...JSON.parse(JSON.stringify(orig)),
      id: newId,
      position: {
        x: orig.position.x + dx,
        y: orig.position.y + dy,
        z: orig.position.z,
      },
    };
    set((s) => ({
      history: [...s.history.slice(-49), cloneProject(s.project)],
      future: [],
      project: {
        ...s.project,
        furniture: [...s.project.furniture, copy],
      },
      selection: { type: 'furniture', id: newId },
      toastMessage: `'${orig.name}' 복제 완료!`,
    }));
    return newId;
  },

  copySelectedFurniture: () => {
    const state = get();
    const sel = state.selection;
    if (!sel || sel.type !== 'furniture') return false;
    const orig = state.project.furniture.find((f) => f.id === sel.id);
    if (!orig) return false;
    set({
      clipboardFurniture: JSON.parse(JSON.stringify(orig)),
      clipboardPasteCount: 0,
      toastMessage: `'${orig.name}' 복사됨! Ctrl+V로 연속 붙여넣기`,
    });
    return true;
  },

  pasteFurniture: () => {
    const state = get();
    const clip = state.clipboardFurniture;
    if (!clip) return null;
    const nextCount = state.clipboardPasteCount + 1;
    const newId = createId('f');
    const isLight = isLightFixture(clip.category);
    const step = isLight
      ? clip.category === 't5_indirect'
        ? Math.max(400, clip.dimensionsMm.width + 100)
        : 600
      : 250;
    const rad = (clip.rotationDeg * Math.PI) / 180;
    const dx = isLight ? Math.round(Math.cos(rad) * step * nextCount) : step * nextCount;
    const dy = isLight ? Math.round(Math.sin(rad) * step * nextCount) : step * nextCount;

    const copy: FurnitureItem = {
      ...JSON.parse(JSON.stringify(clip)),
      id: newId,
      position: {
        x: clip.position.x + dx,
        y: clip.position.y + dy,
        z: clip.position.z,
      },
    };
    set((s) => ({
      history: [...s.history.slice(-49), cloneProject(s.project)],
      future: [],
      clipboardPasteCount: nextCount,
      project: {
        ...s.project,
        furniture: [...s.project.furniture, copy],
      },
      selection: { type: 'furniture', id: newId },
      toastMessage: `'${clip.name}' 붙여넣기 (${nextCount}번째)`,
    }));
    return newId;
  },

  duplicateSelectedFurniture: () => {
    const state = get();
    if (state.selection?.type !== 'furniture') return null;
    return state.duplicateFurniture(state.selection.id);
  },

  deleteFurniture: (id) =>
    set((s) => ({
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        furniture: s.project.furniture.filter((f) => f.id !== id),
      },
      selection:
        s.selection?.type === 'furniture' && s.selection.id === id ? null : s.selection,
    })),

  saveLayoutSlot: (slot) =>
    set((s) => ({
      layoutSlots: {
        ...s.layoutSlots,
        [slot]: JSON.parse(JSON.stringify(s.project.furniture)),
      },
      activeSlot: slot,
    })),

  loadLayoutSlot: (slot) =>
    set((s) => {
      const saved = s.layoutSlots[slot];
      if (!saved) return s;
      return {
        history: [...s.history.slice(-19), cloneProject(s.project)],
        project: {
          ...s.project,
          furniture: JSON.parse(JSON.stringify(saved)),
        },
        activeSlot: slot,
        selection: null,
      };
    }),

  clearAiCommandStatus: () => set({ aiCommandReply: null, aiCommandError: null }),

  runAiEditCommand: async (instruction) => {
    const trimmed = instruction.trim();
    if (!trimmed) return;
    set({ aiCommandBusy: true, aiCommandError: null });

    const state = get();
    const sceneSummary = {
      ceilingHeightMm: state.project.meta.ceilingHeightMm,
      lightingPreset: state.lightingPreset,
      nightMoodMode: state.nightMoodMode,
      showCeiling: state.showCeiling,
      focalLengthMm: state.focalLengthMm,
      rooms: state.project.rooms.map((r) => ({
        id: r.id,
        name: r.name,
        floorMaterialId: r.floorMaterialId,
      })),
      furniture: state.project.furniture.map((f) => ({
        id: f.id,
        category: f.category,
        name: f.name,
        x: f.position.x,
        y: f.position.y,
        z: f.position.z,
        widthMm: f.dimensionsMm.width,
        depthMm: f.dimensionsMm.depth,
        heightMm: f.dimensionsMm.height,
        rotationDeg: f.rotationDeg,
        color: f.color,
      })),
    };

    try {
      const res = await fetch('/api/ai-edit-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction: trimmed, sceneSummary }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        set({
          aiCommandBusy: false,
          aiCommandError: data.message || 'AI 명령 처리에 실패했어. 다시 시도해 줘.',
        });
        return;
      }

      const actions = Array.isArray(data.actions) ? data.actions : [];
      if (actions.length > 0) {
        // 모든 AI 수정 사항을 1개의 Undo 스냅샷으로 묶어 Ctrl+Z 한 방에 원복 가능!
        const cur = get();
        const nextProject = cloneProject(cur.project);
        let nextLightingPreset = cur.lightingPreset;
        let nextLightingIntensity = cur.lightingIntensity;
        let nextNightMoodMode = cur.nightMoodMode;
        let nextShowCeiling = cur.showCeiling;
        let nextFocalLengthMm = cur.focalLengthMm;
        let nextViewportAspect16x9 = cur.viewportAspect16x9;
        let pendingCameraRoomId: string | null = null;
        let pendingCameraMode: CameraMode | null = null;

        const findRoomByKeyword = (kw?: string) => {
          if (!kw) return nextProject.rooms.find((r) => r.name.includes('거실')) || nextProject.rooms[0];
          const clean = String(kw).replace(/\s+/g, '').toLowerCase();
          return (
            nextProject.rooms.find((r) =>
              r.name.replace(/\s+/g, '').toLowerCase().includes(clean)
            ) ||
            nextProject.rooms.find((r) => r.name.includes('거실')) ||
            nextProject.rooms[0]
          );
        };

        const getRoomCenter = (room: FloorPlanProject['rooms'][number] | undefined): Point2D => {
          if (!room || room.polygon.length === 0) return { x: 7500, y: 8800 };
          const sum = room.polygon.reduce(
            (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
            { x: 0, y: 0 }
          );
          return {
            x: Math.round(sum.x / room.polygon.length),
            y: Math.round(sum.y / room.polygon.length),
          };
        };

        for (const act of actions) {
          if (!act || typeof act !== 'object') continue;
          const t = String(act.type || '');

          if (t === 'set_wall_material_all' && typeof act.materialId === 'string') {
            nextProject.walls = nextProject.walls.map((w) => ({
              ...w,
              materialId: act.materialId,
              materialIdFront: undefined,
              materialIdBack: undefined,
            }));
          } else if (t === 'set_room_floor' && typeof act.floorMaterialId === 'string') {
            const kw = String(act.roomNameKeyword || 'ALL');
            if (kw.toUpperCase() === 'ALL' || kw.includes('전체')) {
              nextProject.rooms = nextProject.rooms.map((r) => ({
                ...r,
                floorMaterialId: act.floorMaterialId,
              }));
            } else {
              const clean = kw.replace(/\s+/g, '').toLowerCase();
              nextProject.rooms = nextProject.rooms.map((r) =>
                r.name.replace(/\s+/g, '').toLowerCase().includes(clean)
                  ? { ...r, floorMaterialId: act.floorMaterialId }
                  : r
              );
            }
          } else if (t === 'add_furniture' && typeof act.category === 'string') {
            const preset = FURNITURE_CATALOG.find((c) => c.category === act.category);
            if (!preset) continue;
            const room = findRoomByKeyword(act.roomNameKeyword);
            const center = getRoomCenter(room);
            const count = Math.max(1, Math.min(12, Math.round(Number(act.count) || 1)));
            const layout = act.layout === 'column' ? 'column' : 'row';
            const spacing = Math.max(
              250,
              Math.min(2400, Math.round(Number(act.spacingMm) || (isLightFixture(preset.category) ? 900 : 700)))
            );
            const minZ = getFurnitureMinElevationMm(preset.category);
            const zVal = Math.max(
              minZ,
              Math.min(2500, Math.round(Number(act.zMm ?? preset.elevationMm ?? 0)))
            );
            const rotDeg = ((Math.round(Number(act.rotationDeg) || 0) % 360) + 360) % 360;

            for (let i = 0; i < count; i++) {
              const offsetIndex = i - (count - 1) / 2;
              const px = layout === 'row' ? Math.round(center.x + offsetIndex * spacing) : center.x;
              const py = layout === 'column' ? Math.round(center.y + offsetIndex * spacing) : center.y;
              nextProject.furniture.push({
                id: createId('f'),
                category: preset.category,
                name: preset.name,
                position: { x: px, y: py, z: zVal },
                rotationDeg: rotDeg,
                dimensionsMm: {
                  width: Math.max(80, Math.round(Number(act.widthMm) || preset.dimensionsMm.width)),
                  depth: Math.max(40, Math.round(Number(act.depthMm) || preset.dimensionsMm.depth)),
                  height: Math.max(40, Math.round(Number(act.heightMm) || preset.dimensionsMm.height)),
                },
                color: typeof act.color === 'string' && act.color.startsWith('#') ? act.color : preset.color,
                material: preset.material,
                ...(act.lightIntensity !== undefined
                  ? { lightIntensity: Math.max(0.2, Math.min(3.0, Number(act.lightIntensity) || 1.4)) }
                  : {}),
              });
            }
          } else if (t === 'update_furniture') {
            nextProject.furniture = nextProject.furniture.map((f) => {
              const matchId = act.targetId && f.id === act.targetId;
              const matchCat = act.targetCategory && f.category === act.targetCategory;
              const matchName =
                act.targetNameKeyword &&
                f.name.toLowerCase().includes(String(act.targetNameKeyword).toLowerCase());
              if (!matchId && !matchCat && !matchName) return f;
              const minZ = getFurnitureMinElevationMm(f.category);
              return {
                ...f,
                ...(typeof act.color === 'string' && act.color.startsWith('#') ? { color: act.color } : {}),
                ...(act.rotationDeg !== undefined
                  ? { rotationDeg: ((Math.round(Number(act.rotationDeg)) % 360) + 360) % 360 }
                  : {}),
                ...(typeof act.flippedX === 'boolean' ? { flippedX: act.flippedX } : {}),
                ...(act.lightIntensity !== undefined
                  ? { lightIntensity: Math.max(0.2, Math.min(3.0, Number(act.lightIntensity) || 1.4)) }
                  : {}),
                position: {
                  ...f.position,
                  ...(act.zMm !== undefined
                    ? { z: Math.max(minZ, Math.min(2500, Math.round(Number(act.zMm)))) }
                    : {}),
                },
                dimensionsMm: {
                  width: act.widthMm ? Math.max(80, Math.round(Number(act.widthMm))) : f.dimensionsMm.width,
                  depth: act.depthMm ? Math.max(40, Math.round(Number(act.depthMm))) : f.dimensionsMm.depth,
                  height: act.heightMm ? Math.max(40, Math.round(Number(act.heightMm))) : f.dimensionsMm.height,
                },
              };
            });
          } else if (t === 'delete_furniture') {
            if (act.deleteAll) {
              nextProject.furniture = [];
            } else {
              nextProject.furniture = nextProject.furniture.filter((f) => {
                if (act.targetId && f.id === act.targetId) return false;
                if (act.targetCategory && f.category === act.targetCategory) return false;
                if (
                  act.targetNameKeyword &&
                  f.name.toLowerCase().includes(String(act.targetNameKeyword).toLowerCase())
                ) {
                  return false;
                }
                return true;
              });
            }
          } else if (t === 'align_furniture' && act.targetCategory) {
            const matched = nextProject.furniture.filter((f) => f.category === act.targetCategory);
            if (matched.length >= 2) {
              if (act.mode === 'centerY') {
                const avgY = Math.round(matched.reduce((a, f) => a + f.position.y, 0) / matched.length);
                matched.forEach((f) => {
                  f.position.y = avgY;
                });
              } else if (act.mode === 'centerX') {
                const avgX = Math.round(matched.reduce((a, f) => a + f.position.x, 0) / matched.length);
                matched.forEach((f) => {
                  f.position.x = avgX;
                });
              } else if (act.mode === 'distributeX' && matched.length >= 3) {
                const sorted = [...matched].sort((a, b) => a.position.x - b.position.x);
                const firstX = sorted[0].position.x;
                const step = (sorted[sorted.length - 1].position.x - firstX) / (sorted.length - 1);
                sorted.forEach((f, idx) => {
                  f.position.x = Math.round(firstX + step * idx);
                });
              } else if (act.mode === 'distributeY' && matched.length >= 3) {
                const sorted = [...matched].sort((a, b) => a.position.y - b.position.y);
                const firstY = sorted[0].position.y;
                const step = (sorted[sorted.length - 1].position.y - firstY) / (sorted.length - 1);
                sorted.forEach((f, idx) => {
                  f.position.y = Math.round(firstY + step * idx);
                });
              }
            }
          } else if (t === 'set_ceiling_height' && act.ceilingHeightMm) {
            nextProject.meta.ceilingHeightMm = Math.max(
              1800,
              Math.min(5000, Math.round(Number(act.ceilingHeightMm)))
            );
          } else if (t === 'set_lighting') {
            if (
              act.lightingPreset === 'daylight' ||
              act.lightingPreset === 'neutral' ||
              act.lightingPreset === 'warm'
            ) {
              nextLightingPreset = act.lightingPreset;
            }
            if (act.lightingIntensity !== undefined) {
              nextLightingIntensity = Math.max(0.4, Math.min(1.5, Number(act.lightingIntensity) || 1.0));
            }
            if (typeof act.nightMoodMode === 'boolean') {
              nextNightMoodMode = act.nightMoodMode;
            }
            if (typeof act.showCeiling === 'boolean') {
              nextShowCeiling = act.showCeiling;
            }
          } else if (t === 'set_camera') {
            if (act.focalLengthMm) {
              nextFocalLengthMm = Math.max(10, Math.min(85, Math.round(Number(act.focalLengthMm))));
            }
            if (typeof act.viewportAspect16x9 === 'boolean') {
              nextViewportAspect16x9 = act.viewportAspect16x9;
            }
            if (act.cameraMode === 'eye_level' || act.cameraMode === 'orbit') {
              pendingCameraMode = act.cameraMode;
            }
            if (act.roomNameKeyword) {
              const room = findRoomByKeyword(act.roomNameKeyword);
              if (room) pendingCameraRoomId = room.id;
            }
          }
        }

        set((s) => ({
          history: [...s.history.slice(-49), cloneProject(s.project)],
          future: [],
          project: nextProject,
          lightingPreset: nextLightingPreset,
          lightingIntensity: nextLightingIntensity,
          nightMoodMode: nextNightMoodMode,
          showCeiling: nextShowCeiling,
          focalLengthMm: nextFocalLengthMm,
          viewportAspect16x9: nextViewportAspect16x9,
          aiCommandBusy: false,
          aiCommandReply: data.reply || '요청한 대로 수정 완료했어!',
          aiCommandError: null,
          toastMessage: `✨ AI 수정 완료! (Ctrl+Z로 되돌리기 가능)`,
        }));

        if (pendingCameraRoomId) {
          get().focusRoomCamera(pendingCameraRoomId, pendingCameraMode ?? 'eye_level');
        } else if (pendingCameraMode) {
          get().setCameraMode(pendingCameraMode);
        }
      } else {
        set({
          aiCommandBusy: false,
          aiCommandReply: data.reply || '이해했지만 바꿀 항목을 찾지 못했어. 조금 더 구체적으로 말해 줘!',
          aiCommandError: null,
        });
      }
    } catch {
      set({
        aiCommandBusy: false,
        aiCommandError: 'AI 서버에 연결할 수 없어. 잠시 후 다시 시도해 줘!',
      });
    }
  },

  setViewLayout: (mode) => set({ viewLayout: mode }),
  setLeftSidebarOpen: (open) => set({ leftSidebarOpen: open }),
  setRightSidebarOpen: (open) => set({ rightSidebarOpen: open }),
  toggleFocusMode: () =>
    set((s) => {
      const anyOpen = s.leftSidebarOpen || s.rightSidebarOpen;
      return {
        leftSidebarOpen: !anyOpen,
        rightSidebarOpen: !anyOpen,
        toastMessage: anyOpen
          ? '넓게 보기(집중 모드) 켜짐! 양쪽 패널을 접었어'
          : '양쪽 패널을 다시 펼쳤어!',
      };
    }),
  toggleShow3DHud: () =>
    set((s) => ({
      show3DHud: !s.show3DHud,
      toastMessage: !s.show3DHud
        ? '3D 조작판 표시 켜짐 (단축키 H)'
        : '3D 조작판 숨김! 화면을 탁 트이게 볼 수 있어 (단축키 H)',
    })),

  triggerViewReset: () => {
    get().focusOverviewCamera();
    set((s) => ({
      viewResetTick: s.viewResetTick + 1,
      panelResetTick: s.panelResetTick + 1,
      viewLayout: 'split',
      show3DHud: true,
    }));
  },

  triggerPanelReset: () => {
    set((s) => ({
      panelResetTick: s.panelResetTick + 1,
      toastMessage: '모든 패널 위치를 원래대로 초기화했어!',
    }));
  },

  openRenderStudio: (snapshotUrl) =>
    set({
      renderStudioOpen: true,
      pendingSnapshotUrl: snapshotUrl,
      renderError: null,
    }),

  closeRenderStudio: () => set({ renderStudioOpen: false }),

  setActiveRenderId: (id) => set({ activeRenderId: id }),

  runPhotorealRender: async (styleMemo, quality = 'draft', pin) => {
    const state = get();
    const snapshot = state.pendingSnapshotUrl;
    if (!snapshot) return;

    set({ isRenderingPhotoreal: true, renderError: null });

    // 테스트 저화질(draft) 모드에서는 입력 스냅샷도 640x360 16:9 JPEG로 경량화해 크레딧 최소화
    const prepareSnapshot = (srcDataUrl: string, targetQuality: RenderQuality) =>
      new Promise<{ dataUrl: string; mimeType: string }>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const targetW = targetQuality === 'final' ? 1280 : 640;
          const targetH = targetQuality === 'final' ? 720 : 360;
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ dataUrl: srcDataUrl, mimeType: 'image/png' });
            return;
          }
          // 16:9 중앙 크롭(cover)으로 비율 맞춤
          const srcRatio = img.width / Math.max(1, img.height);
          const dstRatio = targetW / targetH;
          let sx = 0;
          let sy = 0;
          let sw = img.width;
          let sh = img.height;
          if (srcRatio > dstRatio) {
            sw = img.height * dstRatio;
            sx = (img.width - sw) / 2;
          } else {
            sh = img.width / dstRatio;
            sy = (img.height - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
          if (targetQuality === 'draft') {
            resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.78), mimeType: 'image/jpeg' });
          } else {
            resolve({ dataUrl: canvas.toDataURL('image/png'), mimeType: 'image/png' });
          }
        };
        img.onerror = () => resolve({ dataUrl: srcDataUrl, mimeType: 'image/png' });
        img.src = srcDataUrl;
      });

    const prepared = await prepareSnapshot(snapshot, quality);

    const wallMatIds = Array.from(new Set(state.project.walls.map((w) => w.materialId)));
    const floorMatIds = Array.from(new Set(state.project.rooms.map((r) => r.floorMaterialId)));
    const activeRoom =
      state.activeRoomCameraId &&
      state.project.rooms.find((r) => r.id === state.activeRoomCameraId);
    const lightingLabelMap = {
      daylight: '주광색 (6000K 밝은 백색광)',
      neutral: '주백색 (4200K 자연광)',
      warm: '전구색 (3000K 따뜻한 호텔 조명)',
    };
    const furnitureSummary =
      state.project.furniture.length > 0
        ? state.project.furniture
            .map((f) => {
              const styleDesc = getFurnitureAiStyleDesc(f.category);
              return styleDesc
                ? `${f.name} [${styleDesc}] (color:${f.color}, material:${f.material})`
                : `${f.name}(${f.material}, color:${f.color})`;
            })
            .join('; ')
        : '현재 배치된 가구 없음 (빈 실내 공간)';

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (pin) headers['x-access-pin'] = pin;

      const res = await fetch('/api/render-photoreal', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          snapshotBase64: prepared.dataUrl,
          snapshotMimeType: prepared.mimeType,
          quality,
          styleMemo,
          wallSummary: wallMatIds.join(', '),
          floorSummary: floorMatIds.join(', '),
          lightingLabel: lightingLabelMap[state.lightingPreset],
          ceilingHeightMm: state.project.meta.ceilingHeightMm,
          roomName: activeRoom ? activeRoom.name : state.project.meta.name,
          furnitureSummary,
          cameraMode: state.cameraMode,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        set({
          isRenderingPhotoreal: false,
          renderError: data.message || 'AI 실사 렌더링에 실패했어.',
        });
        return;
      }

      const newItem: RenderHistoryItem = {
        id: createId('ren'),
        createdAt: new Date().toLocaleTimeString('ko-KR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        styleMemo: styleMemo || '모던 미니멀 인테리어',
        lightingLabel: lightingLabelMap[state.lightingPreset],
        quality,
        originalSnapshotUrl: prepared.dataUrl,
        renderedImageUrl: data.renderedDataUrl,
        usedModel: data.usedModel || 'gemini-3.1-flash-image',
      };

      set((s) => ({
        isRenderingPhotoreal: false,
        renderError: null,
        renderHistory: [newItem, ...s.renderHistory],
        activeRenderId: newItem.id,
        ai: {
          ...s.ai,
          dailyRenderLimit: Number(data.dailyRenderLimit ?? s.ai.dailyRenderLimit),
          dailyRenderRemaining: Number(data.dailyRenderRemaining ?? s.ai.dailyRenderRemaining),
        },
      }));
    } catch {
      set({
        isRenderingPhotoreal: false,
        renderError: 'AI 백엔드 서버(포트 3001)에 연결할 수 없어.',
      });
    }
  },
}));
