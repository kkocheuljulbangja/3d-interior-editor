import { create } from 'zustand';
import type {
  AiAnalysisState,
  EditorTool,
  FloorPlanProject,
  Opening,
  OpeningType,
  Point2D,
  SelectionTarget,
  UnderlayState,
  Wall,
} from '../types/floorplan';
import {
  EMPTY_PROJECT,
  SAMPLE_PROJECT,
  SAMPLE_UNDERLAY_CONFIG,
} from '../data/sampleProject';
import { createId, resizeWallEnd } from '../utils/geometry';

interface FloorPlanStore {
  project: FloorPlanProject;
  activeTool: EditorTool;
  orthoSnap: boolean;
  gridSnapMm: number;
  selection: SelectionTarget;
  underlay: UnderlayState;
  history: FloorPlanProject[];
  ai: AiAnalysisState;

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
  toggleOrthoSnap: () => void;
  setGridSnapMm: (mm: number) => void;
  setSelection: (target: SelectionTarget) => void;

  // 프로젝트 메타
  setProjectName: (name: string) => void;
  setCeilingHeightMm: (mm: number) => void;
  loadProject: (proj: FloorPlanProject) => void;
  loadSampleProject: () => void;
  resetEmptyProject: () => void;
  undo: () => void;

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
  deleteWall: (wallId: string) => void;

  // 개구부(문/창문) CRUD
  addOpening: (wallId: string, type: OpeningType, offsetMm: number) => string;
  updateOpening: (wallId: string, openingId: string, patch: Partial<Omit<Opening, 'id'>>) => void;
  deleteOpening: (wallId: string, openingId: string) => void;

  // 방(다각형) CRUD
  addRoom: (polygon: Point2D[], name?: string) => string;
  updateRoom: (roomId: string, patch: { name?: string; floorMaterialId?: string }) => void;
  deleteRoom: (roomId: string) => void;
}

const cloneProject = (p: FloorPlanProject): FloorPlanProject =>
  JSON.parse(JSON.stringify(p));

export const useFloorPlanStore = create<FloorPlanStore>((set, get) => ({
  project: cloneProject(SAMPLE_PROJECT),
  activeTool: 'select',
  orthoSnap: true,
  gridSnapMm: 50,
  selection: null,
  underlay: { ...SAMPLE_UNDERLAY_CONFIG },
  history: [],
  ai: {
    isAnalyzing: false,
    summary: null,
    error: null,
    errorCode: null,
    questions: [],
    serverHasApiKey: null,
    serverReachable: null,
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
      // 생성된 벽의 전체 범위를 계산해 업로드 이미지를 밑그림으로 자동 정렬
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const w of newProject.walls) {
        minX = Math.min(minX, w.start.x, w.end.x);
        maxX = Math.max(maxX, w.start.x, w.end.x);
        minY = Math.min(minY, w.start.y, w.end.y);
        maxY = Math.max(maxY, w.start.y, w.end.y);
      }
      const planW = Math.max(1000, maxX - minX);
      const box = data.underlayBox || {
        minXRatio: 0.08,
        maxXRatio: 0.92,
        minYRatio: 0.12,
        maxYRatio: 0.88,
      };
      const usedWidthPx = Math.max(
        50,
        image.width * Math.max(0.2, (box.maxXRatio ?? 0.92) - (box.minXRatio ?? 0.08))
      );
      const pixelsPerMm = usedWidthPx / planW;
      const offsetXMm = minX - (image.width * (box.minXRatio ?? 0.08)) / pixelsPerMm;
      const offsetYMm = minY - (image.height * (box.minYRatio ?? 0.12)) / pixelsPerMm;

      set((s) => ({
        history: [...s.history.slice(-19), cloneProject(s.project)],
        project: newProject,
        selection: null,
        underlay: {
          dataUrl: image.dataUrl,
          naturalWidth: image.width,
          naturalHeight: image.height,
          offsetXMm,
          offsetYMm,
          pixelsPerMm,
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

  setActiveTool: (tool) => set({ activeTool: tool }),
  toggleOrthoSnap: () => set((s) => ({ orthoSnap: !s.orthoSnap })),
  setGridSnapMm: (mm) => set({ gridSnapMm: mm }),
  setSelection: (target) => set({ selection: target }),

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
      selection: null,
    })),

  undo: () =>
    set((s) => {
      if (s.history.length === 0) return s;
      const previous = s.history[s.history.length - 1];
      return {
        project: previous,
        history: s.history.slice(0, -1),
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
      history: [...s.history.slice(-19), cloneProject(s.project)],
      project: {
        ...s.project,
        walls: s.project.walls.map((w) =>
          w.id === wallId ? { ...w, end: resizeWallEnd(w, newLengthMm) } : w
        ),
      },
    })),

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

  addOpening: (wallId, type, offsetMm) => {
    const id = createId('op');
    const defaults: Record<OpeningType, Omit<Opening, 'id' | 'type' | 'offsetMm'>> = {
      door: { widthMm: 900, heightMm: 2100, sillHeightMm: 0, swingDirection: 'in-left' },
      window: { widthMm: 1500, heightMm: 1200, sillHeightMm: 900 },
      sliding_door: { widthMm: 1800, heightMm: 2150, sillHeightMm: 0 },
    };
    const newOpening: Opening = {
      id,
      type,
      offsetMm: Math.round(offsetMm),
      ...defaults[type],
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
}));
