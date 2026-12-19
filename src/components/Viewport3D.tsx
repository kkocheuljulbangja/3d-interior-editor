import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import { getPresetForOpening } from '../data/openingCatalog';
import type { Opening, Room, Wall } from '../types/floorplan';

const MM_TO_M = 0.001;

const WALL_COLORS: Record<string, string> = {
  'warm-white': '#f4f0e8',
  'light-gray': '#e4e8ee',
  beige: '#eadfce',
  'point-sage': '#c5d1c4',
};

const FLOOR_COLORS: Record<string, string> = {
  'beige-porcelain': '#ded5c7',
  'natural-wood': '#cfa777',
  'walnut-wood': '#856042',
  herringbone: '#c59766',
};

interface WallBoxSegment {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const OpeningMesh3D: React.FC<{
  op: Opening;
  wM: number;
  hM: number;
  cx: number;
  cy: number;
  thicknessM: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ op, wM, hM, cx, cy, thicknessM, selected, onSelect }) => {
  const preset = getPresetForOpening(op.type, op.style);
  const frameThick = 0.045;
  const frameColor = selected
    ? '#f472b6'
    : preset.style === 'entrance_door'
      ? '#334155'
      : preset.style === 'sliding_door'
        ? '#475569'
        : preset.category === 'window'
          ? '#f8fafc'
          : '#d6c5b3';

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelect();
  };

  // === 창문 4종 ===
  if (preset.category === 'window') {
    const mullionCount =
      preset.style === 'full_window'
        ? Math.max(2, Math.round(wM / 1.1))
        : preset.style === 'small_window'
          ? 0
          : 1;

    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
        {/* 반투명 유리 */}
        <mesh>
          <boxGeometry args={[Math.max(0.05, wM - frameThick), Math.max(0.05, hM - frameThick), 0.025]} />
          <meshStandardMaterial
            color={
              selected
                ? '#f9a8d4'
                : preset.style === 'small_window'
                  ? '#cffafe'
                  : preset.style === 'balcony_window'
                    ? '#bae6fd'
                    : '#93c5fd'
            }
            transparent
            opacity={preset.style === 'small_window' ? 0.55 : 0.32}
            roughness={0.15}
          />
        </mesh>

        {/* 상/하/좌/우 창틀 */}
        <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
          <boxGeometry args={[wM, frameThick, thicknessM * 0.78]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[0, -hM / 2 + frameThick / 2, 0]}>
          <boxGeometry args={[wM, frameThick, thicknessM * 0.78]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM * 0.78]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM * 0.78]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>

        {/* 세로 창살(분할 바) */}
        {Array.from({ length: mullionCount }).map((_, idx) => {
          const frac = (idx + 1) / (mullionCount + 1);
          const mx = -wM / 2 + frac * wM;
          return (
            <mesh key={idx} position={[mx, 0, 0]}>
              <boxGeometry args={[0.035, hM - frameThick, thicknessM * 0.55]} />
              <meshStandardMaterial color={frameColor} roughness={0.45} />
            </mesh>
          );
        })}
      </group>
    );
  }

  // === 문 5종 ===
  // 1) 문틀만 (오픈 게이트)
  if (preset.style === 'open_arch') {
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
        <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
          <boxGeometry args={[wM, frameThick, thicknessM + 0.03]} />
          <meshStandardMaterial color={frameColor} roughness={0.6} />
        </mesh>
        <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.03]} />
          <meshStandardMaterial color={frameColor} roughness={0.6} />
        </mesh>
        <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.03]} />
          <meshStandardMaterial color={frameColor} roughness={0.6} />
        </mesh>
      </group>
    );
  }

  // 2) 현관문 (두꺼운 다크 방화문 + 디지털 도어락)
  if (preset.style === 'entrance_door') {
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
        {/* 외곽 철제 프레임 */}
        <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
          <boxGeometry args={[wM, frameThick, thicknessM + 0.03]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} />
        </mesh>
        <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.03]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} />
        </mesh>
        <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.03]} />
          <meshStandardMaterial color={frameColor} roughness={0.4} />
        </mesh>
        {/* 두꺼운 현관문짝 */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[wM - frameThick * 2, hM - frameThick, 0.07]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#3b4252'}
            roughness={0.5}
            metalness={0.25}
          />
        </mesh>
        {/* 디지털 도어락/손잡이 */}
        <mesh position={[wM * 0.34, -0.05, 0.055]}>
          <boxGeometry args={[0.07, 0.26, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  // 3) 슬라이딩 도어 (노출형 2짝 연동 중문)
  if (preset.style === 'sliding_door') {
    const panelW = (wM - frameThick * 2) * 0.54;
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
        {/* 상단 레일 & 양측 프레임 */}
        <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
          <boxGeometry args={[wM, frameThick * 1.2, thicknessM + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.45} />
        </mesh>
        {/* 좌측 슬라이딩 패널 (유리) */}
        <mesh position={[-wM * 0.21, -frameThick / 2, 0.03]}>
          <boxGeometry args={[panelW, hM - frameThick, 0.035]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#cbd5e1'}
            transparent
            opacity={0.55}
            roughness={0.2}
          />
        </mesh>
        {/* 우측 슬라이딩 패널 (살짝 어긋난 이중 레일) */}
        <mesh position={[wM * 0.21, -frameThick / 2, -0.03]}>
          <boxGeometry args={[panelW, hM - frameThick, 0.035]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#94a3b8'}
            transparent
            opacity={0.55}
            roughness={0.2}
          />
        </mesh>
      </group>
    );
  }

  // 4) 포켓 미닫이 (벽 속으로 반쯤 들어가 있는 도어)
  if (preset.style === 'pocket_door') {
    const leafW = (wM - frameThick * 2) * 0.55;
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
        {/* 상단 포켓 레일 & 프레임 */}
        <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
          <boxGeometry args={[wM, frameThick, thicknessM + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.55} />
        </mesh>
        <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.55} />
        </mesh>
        <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
          <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
          <meshStandardMaterial color={frameColor} roughness={0.55} />
        </mesh>
        {/* 벽 속에서 반쯤 나와 있는 문짝 */}
        <mesh position={[-wM / 2 + frameThick + leafW / 2, -frameThick / 2, 0]}>
          <boxGeometry args={[leafW, hM - frameThick, 0.04]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#e5d5c0'}
            roughness={0.65}
          />
        </mesh>
        {/* 매립 손잡이 */}
        <mesh position={[-wM / 2 + frameThick + leafW - 0.06, -0.05, 0.025]}>
          <boxGeometry args={[0.03, 0.14, 0.015]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  // 5) 기본: 일반 여닫이문 (살짝 열린 문짝 + 손잡이)
  const leafW = Math.max(0.2, wM - frameThick * 2);
  return (
    <group position={[cx, cy, 0]} onClick={handleClick}>
      {/* 문틀 */}
      <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
        <boxGeometry args={[wM, frameThick, thicknessM + 0.02]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} />
      </mesh>
      <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
        <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} />
      </mesh>
      <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
        <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
        <meshStandardMaterial color={frameColor} roughness={0.6} />
      </mesh>
      {/* 경첩 기준으로 약 32도 살짝 열린 문짝 */}
      <group position={[-wM / 2 + frameThick, -frameThick / 2, 0]} rotation={[0, 0.56, 0]}>
        <mesh position={[leafW / 2, 0, 0]}>
          <boxGeometry args={[leafW, hM - frameThick, 0.04]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#ede4d8'}
            roughness={0.65}
          />
        </mesh>
        {/* 도어 손잡이 */}
        <mesh position={[leafW - 0.08, -0.05, 0.035]}>
          <boxGeometry args={[0.1, 0.03, 0.05]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};

const WallMesh3D: React.FC<{
  wall: Wall;
  ceilingHeightMm: number;
  selectedWall: boolean;
  selectedOpeningId: string | null;
  onSelectWall: () => void;
  onSelectOpening: (openingId: string) => void;
}> = ({
  wall,
  ceilingHeightMm,
  selectedWall,
  selectedOpeningId,
  onSelectWall,
  onSelectOpening,
}) => {
  const { lengthM, thicknessM, heightM, midX, midZ, angleY, segments, openingsData } =
    useMemo(() => {
      const dx = (wall.end.x - wall.start.x) * MM_TO_M;
      const dz = (wall.end.y - wall.start.y) * MM_TO_M;
      const len = Math.max(0.05, Math.hypot(dx, dz));
      const thick = Math.max(0.05, wall.thicknessMm * MM_TO_M);
      const h = ceilingHeightMm * MM_TO_M;

      const sorted = [...wall.openings]
        .map((op) => {
          const halfW = (op.widthMm * MM_TO_M) / 2;
          const center = op.offsetMm * MM_TO_M;
          const start = Math.max(0.02, center - halfW);
          const end = Math.min(len - 0.02, center + halfW);
          const sill = Math.max(0, Math.min(h - 0.1, op.sillHeightMm * MM_TO_M));
          const top = Math.min(h - 0.02, sill + op.heightMm * MM_TO_M);
          return { op, start, end, sill, top };
        })
        .filter((o) => o.end - o.start > 0.05)
        .sort((a, b) => a.start - b.start);

      const segs: WallBoxSegment[] = [];
      let cursor = 0;

      sorted.forEach((item, idx) => {
        if (item.start > cursor + 0.01) {
          const w = item.start - cursor;
          segs.push({
            key: `pier_${idx}`,
            x: cursor + w / 2 - len / 2,
            y: h / 2,
            w,
            h,
          });
        }
        const opW = item.end - item.start;
        const opCenterX = (item.start + item.end) / 2 - len / 2;

        if (item.sill > 0.02) {
          segs.push({
            key: `sill_${idx}`,
            x: opCenterX,
            y: item.sill / 2,
            w: opW,
            h: item.sill,
          });
        }
        if (h - item.top > 0.02) {
          const headH = h - item.top;
          segs.push({
            key: `head_${idx}`,
            x: opCenterX,
            y: item.top + headH / 2,
            w: opW,
            h: headH,
          });
        }
        cursor = Math.max(cursor, item.end);
      });

      if (len - cursor > 0.01) {
        const w = len - cursor;
        segs.push({
          key: 'pier_end',
          x: cursor + w / 2 - len / 2,
          y: h / 2,
          w,
          h,
        });
      }

      return {
        lengthM: len,
        thicknessM: thick,
        heightM: h,
        midX: ((wall.start.x + wall.end.x) / 2) * MM_TO_M,
        midZ: ((wall.start.y + wall.end.y) / 2) * MM_TO_M,
        angleY: -Math.atan2(dz, dx),
        segments: segs,
        openingsData: sorted,
      };
    }, [wall, ceilingHeightMm]);

  const wallColor = selectedWall ? '#c4b5fd' : WALL_COLORS[wall.materialId] ?? '#f4f0e8';

  return (
    <group position={[midX, 0, midZ]} rotation={[0, angleY, 0]}>
      {segments.map((seg) => (
        <mesh
          key={seg.key}
          position={[seg.x, seg.y, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectWall();
          }}
        >
          <boxGeometry args={[seg.w, seg.h, thicknessM]} />
          <meshStandardMaterial color={wallColor} roughness={0.85} />
        </mesh>
      ))}

      {openingsData.map(({ op, start, end, sill, top }) => {
        const wM = end - start;
        const hM = top - sill;
        const cx = (start + end) / 2 - lengthM / 2;
        const cy = sill + hM / 2;
        return (
          <OpeningMesh3D
            key={op.id}
            op={op}
            wM={wM}
            hM={hM}
            cx={cx}
            cy={cy}
            thicknessM={thicknessM}
            selected={selectedOpeningId === op.id}
            onSelect={() => onSelectOpening(op.id)}
          />
        );
      })}

      {selectedWall && (
        <mesh position={[0, heightM + 0.02, 0]}>
          <boxGeometry args={[lengthM, 0.03, thicknessM + 0.02]} />
          <meshBasicMaterial color="#a78bfa" />
        </mesh>
      )}
    </group>
  );
};

const RoomFloor3D: React.FC<{ room: Room; selected: boolean; onSelect: () => void }> = ({
  room,
  selected,
  onSelect,
}) => {
  const geometry = useMemo(() => {
    if (room.polygon.length < 3) return null;
    const shape = new THREE.Shape();
    room.polygon.forEach((pt, idx) => {
      const x = pt.x * MM_TO_M;
      const y = -pt.y * MM_TO_M;
      if (idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [room.polygon]);

  if (!geometry) return null;

  return (
    <mesh
      geometry={geometry}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.005, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <meshStandardMaterial
        color={selected ? '#a78bfa' : FLOOR_COLORS[room.floorMaterialId] ?? '#ded5c7'}
        side={THREE.DoubleSide}
        roughness={0.82}
      />
    </mesh>
  );
};

export const Viewport3D: React.FC = () => {
  const {
    project,
    activeTool,
    selection,
    setSelection,
    deleteWall,
    deleteOpening,
    deleteRoom,
  } = useFloorPlanStore();

  const center = useMemo(() => {
    if (project.walls.length === 0) return [8, 0, 6] as [number, number, number];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const w of project.walls) {
      minX = Math.min(minX, w.start.x, w.end.x);
      maxX = Math.max(maxX, w.start.x, w.end.x);
      minY = Math.min(minY, w.start.y, w.end.y);
      maxY = Math.max(maxY, w.start.y, w.end.y);
    }
    return [((minX + maxX) / 2) * MM_TO_M, 0, ((minY + maxY) / 2) * MM_TO_M] as [
      number,
      number,
      number,
    ];
  }, [project.walls]);

  return (
    <div className="relative w-full h-full bg-slate-900">
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 pointer-events-none">
        <span className="px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-xs font-semibold text-slate-200 shadow">
          실시간 3D 모델하우스 (천장고 {project.meta.ceilingHeightMm}mm)
        </span>
        <span className="px-2 py-1 rounded-md bg-slate-900/75 border border-slate-800 text-[11px] text-slate-400">
          벽·문·창문 클릭 선택 · Delete 삭제
        </span>
      </div>

      <Canvas
        camera={{
          position: [center[0] + 2, 14, center[2] + 15],
          fov: 45,
          near: 0.1,
          far: 150,
        }}
        onPointerMissed={() => setSelection(null)}
      >
        <color attach="background" args={['#1e293b']} />
        <ambientLight intensity={0.78} />
        <directionalLight position={[14, 22, 14]} intensity={0.85} />
        <directionalLight position={[-12, 14, -10]} intensity={0.4} />

        <Grid
          position={[center[0], 0, center[2]]}
          args={[40, 40]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#334155"
          sectionSize={1}
          sectionThickness={1}
          sectionColor="#475569"
          fadeDistance={45}
        />

        {project.rooms.map((room) => (
          <RoomFloor3D
            key={room.id}
            room={room}
            selected={selection?.type === 'room' && selection.id === room.id}
            onSelect={() => {
              if (activeTool === 'eraser') deleteRoom(room.id);
              else setSelection({ type: 'room', id: room.id });
            }}
          />
        ))}

        {project.walls.map((wall) => (
          <WallMesh3D
            key={wall.id}
            wall={wall}
            ceilingHeightMm={project.meta.ceilingHeightMm}
            selectedWall={selection?.type === 'wall' && selection.id === wall.id}
            selectedOpeningId={
              selection?.type === 'opening' && selection.wallId === wall.id
                ? selection.openingId
                : null
            }
            onSelectWall={() => {
              if (activeTool === 'eraser') deleteWall(wall.id);
              else setSelection({ type: 'wall', id: wall.id });
            }}
            onSelectOpening={(openingId) => {
              if (activeTool === 'eraser') deleteOpening(wall.id, openingId);
              else setSelection({ type: 'opening', wallId: wall.id, openingId });
            }}
          />
        ))}

        <OrbitControls target={center} makeDefault maxPolarAngle={Math.PI / 2 - 0.04} />
      </Canvas>
    </div>
  );
};
