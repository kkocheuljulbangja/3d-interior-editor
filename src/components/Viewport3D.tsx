import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import type { Room, Wall } from '../types/floorplan';

const MM_TO_M = 0.001;

const WALL_COLORS: Record<string, string> = {
  'warm-white': '#f3efe8',
  'light-gray': '#e2e6eb',
  beige: '#e9decb',
  'point-sage': '#c5d1c4',
};

const FLOOR_COLORS: Record<string, string> = {
  'beige-porcelain': '#dcd3c4',
  'natural-wood': '#cfa676',
  'walnut-wood': '#7e5a3c',
  herringbone: '#c49664',
};

const WallMesh3D: React.FC<{
  wall: Wall;
  ceilingHeightMm: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ wall, ceilingHeightMm, selected, onSelect }) => {
  const { lengthM, thicknessM, heightM, midX, midZ, angleY } = useMemo(() => {
    const dx = (wall.end.x - wall.start.x) * MM_TO_M;
    const dz = (wall.end.y - wall.start.y) * MM_TO_M;
    const len = Math.hypot(dx, dz);
    return {
      lengthM: Math.max(0.05, len),
      thicknessM: Math.max(0.05, wall.thicknessMm * MM_TO_M),
      heightM: ceilingHeightMm * MM_TO_M,
      midX: ((wall.start.x + wall.end.x) / 2) * MM_TO_M,
      midZ: ((wall.start.y + wall.end.y) / 2) * MM_TO_M,
      angleY: -Math.atan2(dz, dx),
    };
  }, [wall, ceilingHeightMm]);

  const wallColor = selected ? '#c4b5fd' : WALL_COLORS[wall.materialId] ?? '#f3efe8';

  return (
    <group position={[midX, 0, midZ]} rotation={[0, angleY, 0]}>
      {/* 벽체 본체 (2단계에서 정밀 개구부 분할 고도화 예정) */}
      <mesh
        position={[0, heightM / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <boxGeometry args={[lengthM, heightM, thicknessM]} />
        <meshStandardMaterial color={wallColor} roughness={0.85} />
      </mesh>

      {/* 개구부(문·창문) 위치 미리보기 프레임 */}
      {wall.openings.map((op) => {
        const localX = op.offsetMm * MM_TO_M - lengthM / 2;
        const wM = op.widthMm * MM_TO_M;
        const hM = op.heightMm * MM_TO_M;
        const yM = op.sillHeightMm * MM_TO_M + hM / 2;
        const color =
          op.type === 'window'
            ? '#7dd3fc'
            : op.type === 'sliding_door'
              ? '#fbbf24'
              : '#6ee7b7';

        return (
          <mesh key={op.id} position={[localX, yM, 0]}>
            <boxGeometry args={[wM, hM, thicknessM + 0.03]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={op.type === 'window' ? 0.55 : 0.8}
              roughness={0.3}
            />
          </mesh>
        );
      })}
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
        color={selected ? '#a78bfa' : FLOOR_COLORS[room.floorMaterialId] ?? '#dcd3c4'}
        side={THREE.DoubleSide}
        roughness={0.8}
      />
    </mesh>
  );
};

export const Viewport3D: React.FC = () => {
  const { project, selection, setSelection } = useFloorPlanStore();

  // 도면 전체 중심점 계산 (카메라 타깃)
  const center = useMemo(() => {
    if (project.walls.length === 0) return [5, 0, 4] as [number, number, number];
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
          실시간 3D 미리보기 (천장고 {project.meta.ceilingHeightMm}mm)
        </span>
        <span className="px-2 py-1 rounded-md bg-slate-900/75 border border-slate-800 text-[11px] text-slate-400">
          좌클릭 회전 · 휠 확대 · 우클릭 이동
        </span>
      </div>

      <Canvas
        camera={{ position: [center[0] + 6, 9, center[2] + 9], fov: 45, near: 0.1, far: 120 }}
        onPointerMissed={() => setSelection(null)}
      >
        <color attach="background" args={['#1e293b']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[12, 18, 10]} intensity={0.85} />
        <directionalLight position={[-10, 10, -8]} intensity={0.35} />

        <Grid
          position={[center[0], 0, center[2]]}
          args={[30, 30]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#334155"
          sectionSize={1}
          sectionThickness={1}
          sectionColor="#475569"
          fadeDistance={35}
        />

        {project.rooms.map((room) => (
          <RoomFloor3D
            key={room.id}
            room={room}
            selected={selection?.type === 'room' && selection.id === room.id}
            onSelect={() => setSelection({ type: 'room', id: room.id })}
          />
        ))}

        {project.walls.map((wall) => (
          <WallMesh3D
            key={wall.id}
            wall={wall}
            ceilingHeightMm={project.meta.ceilingHeightMm}
            selected={
              (selection?.type === 'wall' && selection.id === wall.id) ||
              (selection?.type === 'opening' && selection.wallId === wall.id)
            }
            onSelect={() => setSelection({ type: 'wall', id: wall.id })}
          />
        ))}

        <OrbitControls target={center} makeDefault maxPolarAngle={Math.PI / 2 - 0.04} />
      </Canvas>
    </div>
  );
};
