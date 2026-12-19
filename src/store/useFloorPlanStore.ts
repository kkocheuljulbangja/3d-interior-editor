import { create } from 'zustand';
import type {
  EditorTool,
  FloorPlanProject,
  Opening,
  OpeningType,
  Point2D,
  SelectionTarget,
  UnderlayState,
  Wall,
} from '../types/floorplan';
import { EMPTY_PROJECT, SAMPLE_PROJECT } from '../data/sampleProject';
import { createId, resizeWallEnd } from '../utils/geometry';

interface FloorPlanStore {
  project: FloorPlanProject;
  activeTool: EditorTool;
  orthoSnap: boolean;
  gridSnapMm: number;
  selection: SelectionTarget;
  underlay: UnderlayState;
  history: FloorPlanProject[];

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

export const useFloorPlanStore = create<FloorPlanStore>((set) => ({
  project: cloneProject(SAMPLE_PROJECT),
  activeTool: 'select',
  orthoSnap: true,
  gridSnapMm: 50,
  selection: null,
  underlay: {
    dataUrl: null,
    naturalWidth: 0,
    naturalHeight: 0,
    offsetXMm: 0,
    offsetYMm: 0,
    pixelsPerMm: 0.1,
    opacity: 0.45,
    visible: true,
  },
  history: [],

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
