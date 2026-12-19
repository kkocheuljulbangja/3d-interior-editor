import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import type { Room, Wall } from '../types/floorplan';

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

const WallMesh3D: React.FC<{
  wall: Wall;
  ceilingHeightMm: number;
  selected: boolean;
  onSelect: () => void;
}> = ({ wall, ceilingHeightMm, selected, onSelect }) => {
  const { lengthM, thicknessM, heightM, midX, midZ, angleY, segments, openingsData } =
    useMemo(() => {
      const dx = (wall.end.x - wall.start.x) * MM_TO_M;
      const dz = (wall.end.y - wall.start.y) * MM_TO_M;
      const len = Math.max(0.05, Math.hypot(dx, dz));
      const thick = Math.max(0.05, wall.thicknessMm * MM_TO_M);
      const h = ceilingHeightMm * MM_TO_M;

      // 개구부를 벽 시작점 기준 위치 순으로 정렬해 실제 구멍이 뚫린 벽 조각으로 분할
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
        // 개구부 왼쪽 기둥 벽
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

        // 개구부 아래쪽 벽 (창문 하단 벽)
        if (item.sill > 0.02) {
          segs.push({
            key: `sill_${idx}`,
            x: opCenterX,
            y: item.sill / 2,
            w: opW,
            h: item.sill,
          });
        }
        // 개구부 위쪽 벽 (인방/헤더)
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

      // 마지막 남은 우측 벽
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

  const wallColor = selected ? '#c4b5fd' : WALL_COLORS[wall.materialId] ?? '#f4f0e8';

  return (
    <group position={[midX, 0, midZ]} rotation={[0, angleY, 0]}>
      {/* 구멍이 실제로 뚫린 분할 벽체 */}
      {segments.map((seg) => (
        <mesh
          key={seg.key}
          position={[seg.x, seg.y, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
        >
          <boxGeometry args={[seg.w, seg.h, thicknessM]} />
          <meshStandardMaterial color={wallColor} roughness={0.85} />
        </mesh>
      ))}

      {/* 창문 유리 & 프레임 / 문틀 표현 */}
      {openingsData.map(({ op, start, end, sill, top }) => {
        const wM = end - start;
        const hM = top - sill;
        const cx = (start + end) / 2 - lengthM / 2;
        const cy = sill + hM / 2;
        const frameThick = 0.04;

        if (op.type === 'window' || op.type === 'sliding_door') {
          return (
            <group key={op.id} position={[cx, cy, 0]}>
              {/* 반투명 유리 */}
              <mesh>
                <boxGeometry args={[wM - frameThick, hM - frameThick, 0.025]} />
                <meshStandardMaterial
                  color={op.type === 'window' ? '#93c5fd' : '#bae6fd'}
                  transparent
                  opacity={0.32}
                  roughness={0.15}
                />
              </mesh>
              {/* 상/하/좌/우 창틀 프레임 */}
              <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
                <boxGeometry args={[wM, frameThick, thicknessM * 0.7]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.5} />
              </mesh>
              <mesh position={[0, -hM / 2 + frameThick / 2, 0]}>
                <boxGeometry args={[wM, frameThick, thicknessM * 0.7]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.5} />
              </mesh>
              <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
                <boxGeometry args={[frameThick, hM, thicknessM * 0.7]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.5} />
              </mesh>
              <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
                <boxGeometry args={[frameThick, hM, thicknessM * 0.7]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.5} />
              </mesh>
            </group>
          );
        }

        // 방문: 깔끔한 문틀(좌/우/상단)만 세워 내부가 시원하게 보이도록 처리
        return (
          <group key={op.id} position={[cx, cy, 0]}>
            <mesh position={[0, hM / 2 - frameThick / 2, 0]}>
              <boxGeometry args={[wM, frameThick, thicknessM + 0.02]} />
              <meshStandardMaterial color="#d6c5b3" roughness={0.6} />
            </mesh>
            <mesh position={[-wM / 2 + frameThick / 2, 0, 0]}>
              <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
              <meshStandardMaterial color="#d6c5b3" roughness={0.6} />
            </mesh>
            <mesh position={[wM / 2 - frameThick / 2, 0, 0]}>
              <boxGeometry args={[frameThick, hM, thicknessM + 0.02]} />
              <meshStandardMaterial color="#d6c5b3" roughness={0.6} />
            </mesh>
          </group>
        );
      })}

      {/* 선택 시 바닥 가이드 라인 */}
      {selected && (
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
  const { project, selection, setSelection } = useFloorPlanStore();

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
          좌클릭 회전 · 휠 확대 · 우클릭 이동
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
