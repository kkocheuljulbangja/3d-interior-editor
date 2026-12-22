import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Camera, Compass, Eye, EyeOff, Layers, RectangleHorizontal, RotateCcw } from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import { getPresetForOpening } from '../data/openingCatalog';
import {
  getFloorMaterial,
  getLightingPreset,
  getWallMaterial,
} from '../data/materialCatalog';
import { getFloorTexture } from '../utils/textures';
import { getConflictingFurnitureIds } from '../utils/clearance';
import { isLightFixture } from '../data/furnitureCatalog';
import { FurnitureMesh3D } from './FurnitureMesh3D';
import { DraggablePanel } from './DraggablePanel';
import type { FurnitureItem, Opening, Room, Wall } from '../types/floorplan';

const MM_TO_M = 0.001;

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

  if (preset.category === 'window') {
    const mullionCount =
      preset.style === 'full_window'
        ? Math.max(2, Math.round(wM / 1.1))
        : preset.style === 'small_window'
          ? 0
          : 1;

    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
        <mesh>
          <boxGeometry
            args={[Math.max(0.05, wM - frameThick), Math.max(0.05, hM - frameThick), 0.025]}
          />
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

  if (preset.style === 'entrance_door') {
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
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
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[wM - frameThick * 2, hM - frameThick, 0.07]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#3b4252'}
            roughness={0.5}
            metalness={0.25}
          />
        </mesh>
        <mesh position={[wM * 0.34, -0.05, 0.055]}>
          <boxGeometry args={[0.07, 0.26, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (preset.style === 'sliding_door') {
    const panelW = (wM - frameThick * 2) * 0.54;
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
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
        <mesh position={[-wM * 0.21, -frameThick / 2, 0.03]}>
          <boxGeometry args={[panelW, hM - frameThick, 0.035]} />
          <meshStandardMaterial
            color={selected ? '#f472b6' : '#cbd5e1'}
            transparent
            opacity={0.55}
            roughness={0.2}
          />
        </mesh>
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

  if (preset.style === 'pocket_door') {
    const leafW = (wM - frameThick * 2) * 0.55;
    return (
      <group position={[cx, cy, 0]} onClick={handleClick}>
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
        <mesh position={[-wM / 2 + frameThick + leafW / 2, -frameThick / 2, 0]}>
          <boxGeometry args={[leafW, hM - frameThick, 0.04]} />
          <meshStandardMaterial color={selected ? '#f472b6' : '#e5d5c0'} roughness={0.65} />
        </mesh>
        <mesh position={[-wM / 2 + frameThick + leafW - 0.06, -0.05, 0.025]}>
          <boxGeometry args={[0.03, 0.14, 0.015]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  const leafW = Math.max(0.2, wM - frameThick * 2);
  return (
    <group position={[cx, cy, 0]} onClick={handleClick}>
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
      <group position={[-wM / 2 + frameThick, -frameThick / 2, 0]} rotation={[0, 0.56, 0]}>
        <mesh position={[leafW / 2, 0, 0]}>
          <boxGeometry args={[leafW, hM - frameThick, 0.04]} />
          <meshStandardMaterial color={selected ? '#f472b6' : '#ede4d8'} roughness={0.65} />
        </mesh>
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
  selectedWallSide?: 'front' | 'back' | 'both';
  selectedOpeningId: string | null;
  onSelectWall: (wallId: string, side: 'front' | 'back' | 'both') => void;
  onSelectOpening: (wallId: string, openingId: string) => void;
}> = React.memo(({
  wall,
  ceilingHeightMm,
  selectedWall,
  selectedWallSide,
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
          segs.push({ key: `pier_${idx}`, x: cursor + w / 2 - len / 2, y: h / 2, w, h });
        }
        const opW = item.end - item.start;
        const opCenterX = (item.start + item.end) / 2 - len / 2;

        if (item.sill > 0.02) {
          segs.push({ key: `sill_${idx}`, x: opCenterX, y: item.sill / 2, w: opW, h: item.sill });
        }
        if (h - item.top > 0.02) {
          const headH = h - item.top;
          segs.push({ key: `head_${idx}`, x: opCenterX, y: item.top + headH / 2, w: opW, h: headH });
        }
        cursor = Math.max(cursor, item.end);
      });

      if (len - cursor > 0.01) {
        const w = len - cursor;
        segs.push({ key: 'pier_end', x: cursor + w / 2 - len / 2, y: h / 2, w, h });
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

  const baseMat = getWallMaterial(wall.materialId);
  const frontMat = getWallMaterial(wall.materialIdFront ?? wall.materialId);
  const backMat = getWallMaterial(wall.materialIdBack ?? wall.materialId);

  // 선택 시에도 실제 벽지 색상을 보라색으로 가리지 않고 그대로 보여주어 실시간 비교 가능!
  const frontColor = frontMat.color;
  const backColor = backMat.color;
  const edgeColor = baseMat.color;

  return (
    <group position={[midX, 0, midZ]} rotation={[0, angleY, 0]}>
      {segments.map((seg) => (
        <mesh
          key={seg.key}
          position={[seg.x, seg.y, 0]}
          onClick={(e) => {
            e.stopPropagation();
            const nz = e.face?.normal?.z ?? 0;
            const clickedSide: 'front' | 'back' | 'both' =
              nz > 0.5 ? 'front' : nz < -0.5 ? 'back' : 'both';
            onSelectWall(wall.id, clickedSide);
          }}
        >
          <boxGeometry args={[seg.w, seg.h, thicknessM]} />
          {/* BoxGeometry 6면: 0:+X, 1:-X, 2:+Y(상단), 3:-Y(하단), 4:+Z(앞면), 5:-Z(뒷면) */}
          <meshStandardMaterial attach="material-0" color={edgeColor} roughness={baseMat.roughness} />
          <meshStandardMaterial attach="material-1" color={edgeColor} roughness={baseMat.roughness} />
          <meshStandardMaterial attach="material-2" color={edgeColor} roughness={baseMat.roughness} />
          <meshStandardMaterial attach="material-3" color={edgeColor} roughness={baseMat.roughness} />
          <meshStandardMaterial attach="material-4" color={frontColor} roughness={frontMat.roughness} />
          <meshStandardMaterial attach="material-5" color={backColor} roughness={backMat.roughness} />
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
            onSelect={() => onSelectOpening(wall.id, op.id)}
          />
        );
      })}

      {/* 선택된 벽면(앞면/뒷면/양면)을 가리지 않고 상단/하단 얇은 네온 테두리로만 표시 */}
      {selectedWall && (
        <group>
          <mesh position={[0, heightM + 0.025, 0]}>
            <boxGeometry args={[lengthM + 0.02, 0.04, thicknessM + 0.03]} />
            <meshBasicMaterial color="#a78bfa" />
          </mesh>
          {(selectedWallSide === 'front' || selectedWallSide === 'both' || !selectedWallSide) && (
            <mesh position={[0, 0.03, thicknessM / 2 + 0.015]}>
              <boxGeometry args={[lengthM, 0.04, 0.015]} />
              <meshBasicMaterial color="#c084fc" />
            </mesh>
          )}
          {(selectedWallSide === 'back' || selectedWallSide === 'both' || !selectedWallSide) && (
            <mesh position={[0, 0.03, -thicknessM / 2 - 0.015]}>
              <boxGeometry args={[lengthM, 0.04, 0.015]} />
              <meshBasicMaterial color="#c084fc" />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
});

const RoomFloorAndCeiling3D: React.FC<{
  room: Room;
  ceilingHeightMm: number;
  showCeiling: boolean;
  lightColor: string;
  selected: boolean;
  onSelect: (roomId: string) => void;
}> = React.memo(({ room, ceilingHeightMm, showCeiling, lightColor, selected, onSelect }) => {
  const { geometry, outlineGeometry, centerM } = useMemo(() => {
    if (room.polygon.length < 3) {
      return {
        geometry: null,
        outlineGeometry: null,
        centerM: [0, 0] as [number, number],
      };
    }
    const shape = new THREE.Shape();
    const borderPts: THREE.Vector3[] = [];
    let sx = 0;
    let sy = 0;
    room.polygon.forEach((pt, idx) => {
      const x = pt.x * MM_TO_M;
      const y = -pt.y * MM_TO_M;
      sx += pt.x * MM_TO_M;
      sy += pt.y * MM_TO_M;
      borderPts.push(new THREE.Vector3(pt.x * MM_TO_M, 0.02, pt.y * MM_TO_M));
      if (idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    const outlineGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
    return {
      geometry: new THREE.ShapeGeometry(shape),
      outlineGeometry: outlineGeo,
      centerM: [sx / room.polygon.length, sy / room.polygon.length] as [number, number],
    };
  }, [room.polygon]);

  const floorMat = getFloorMaterial(room.floorMaterialId);
  const texture = useMemo(() => getFloorTexture(room.floorMaterialId), [room.floorMaterialId]);

  if (!geometry) return null;

  const ceilY = ceilingHeightMm * MM_TO_M;

  return (
    <group>
      {/* 바닥 텍스처 메쉬: 선택 시에도 보라색으로 가리지 않고 실제 바닥재 텍스처를 그대로 표시! */}
      <mesh
        geometry={geometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(room.id);
        }}
      >
        <meshStandardMaterial
          map={texture}
          color="#ffffff"
          side={THREE.DoubleSide}
          roughness={floorMat.roughness}
        />
      </mesh>

      {/* 선택된 방 바닥은 외곽 테두리 선으로만 표시 */}
      {selected && outlineGeometry && (
        <lineLoop geometry={outlineGeometry}>
          <lineBasicMaterial color="#34d399" />
        </lineLoop>
      )}

      {/* 천장 및 중앙 LED 다운라이트 (천장 켜기 모드 시: 방 위 정확한 위치 + 위에서 내려다볼 땐 투명하게 BackSide 적용) */}
      {showCeiling && (
        <group>
          <mesh
            geometry={geometry}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, ceilY - 0.005, 0]}
          >
            <meshStandardMaterial color="#f8f7f4" roughness={0.9} side={THREE.BackSide} />
          </mesh>
          <mesh position={[centerM[0], ceilY - 0.025, centerM[1]]}>
            <cylinderGeometry args={[0.16, 0.16, 0.02, 20]} />
            <meshBasicMaterial color={lightColor} />
          </mesh>
        </group>
      )}
    </group>
  );
});

const MAX_ACTIVE_POINT_LIGHTS = 8;

interface ClusteredLight {
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number;
  distance: number;
}

/**
 * 스마트 광원 풀(Pool) & 공간 클러스터링 리그
 * - 조명이 20~50개 누적돼도 WebGL <pointLight>를 항상 최대 8개 고정 풀로 유지해
 *   셰이더 재컴파일 스파이크(뚝 끊김)와 GPU 과부하를 근본적으로 차단합니다.
 */
const SmartLightRig: React.FC<{ furniture: FurnitureItem[] }> = React.memo(({ furniture }) => {
  const clusters = useMemo<ClusteredLight[]>(() => {
    const lights = furniture.filter((f) => isLightFixture(f.category));
    if (lights.length === 0) return [];

    // 1) 2.2m 이내 인접한 조명들을 하나의 대표 광원으로 자동 병합
    const rawClusters: {
      sx: number;
      sy: number;
      sz: number;
      count: number;
      powerSum: number;
      maxDist: number;
      color: string;
    }[] = [];

    const CLUSTER_RADIUS_M = 2.2;
    for (const item of lights) {
      const lx = item.position.x * MM_TO_M;
      const lz = item.position.y * MM_TO_M;
      const ly = Math.max(0.2, (item.position.z || 0) * MM_TO_M - 0.1);
      const power = item.lightIntensity ?? 1.4;
      const baseIntensity =
        item.category === 'pendant_light'
          ? 3.2 * power
          : item.category === 't5_indirect'
            ? 3.4 * power
            : item.category === 'wall_sconce'
              ? 2.4 * power
              : 2.8 * power;
      const baseDist =
        item.category === 't5_indirect'
          ? Math.max(5.0, item.dimensionsMm.width * MM_TO_M + 3.2)
          : 5.5;

      let merged = false;
      for (const c of rawClusters) {
        const cx = c.sx / c.count;
        const cz = c.sz / c.count;
        if (Math.hypot(lx - cx, lz - cz) <= CLUSTER_RADIUS_M) {
          c.sx += lx;
          c.sy += ly;
          c.sz += lz;
          c.count += 1;
          c.powerSum += baseIntensity;
          c.maxDist = Math.max(c.maxDist, baseDist + Math.min(2.5, c.count * 0.35));
          merged = true;
          break;
        }
      }
      if (!merged) {
        rawClusters.push({
          sx: lx,
          sy: ly,
          sz: lz,
          count: 1,
          powerSum: baseIntensity,
          maxDist: baseDist,
          color: item.color,
        });
      }
    }

    // 2) 밝기 가중치 상위 8개 클러스터 선택
    return rawClusters
      .sort((a, b) => b.powerSum - a.powerSum)
      .slice(0, MAX_ACTIVE_POINT_LIGHTS)
      .map((c) => ({
        x: c.sx / c.count,
        y: c.sy / c.count,
        z: c.sz / c.count,
        color: c.color,
        // 여러 조명이 합쳐져도 과노출(하얗게 날아감)되지 않도록 로그 스케일 보정
        intensity: Math.min(11, c.powerSum / Math.pow(c.count, 0.55)),
        distance: Math.min(9.5, c.maxDist),
      }));
  }, [furniture]);

  // 항상 8개 슬롯을 고정 렌더링해 WebGL 셰이더 재컴파일 방지!
  return (
    <group>
      {Array.from({ length: MAX_ACTIVE_POINT_LIGHTS }).map((_, idx) => {
        const c = clusters[idx];
        return (
          <pointLight
            key={idx}
            position={c ? [c.x, c.y, c.z] : [0, -100, 0]}
            color={c ? c.color : '#ffffff'}
            intensity={c ? c.intensity : 0}
            distance={c ? c.distance : 1}
            decay={1.8}
          />
        );
      })}
    </group>
  );
});

/** 시선 높이(0.1~2.0m) & 타겟 높이(0.0~2.3m) 세로 슬라이더 — liveCameraPose를 독립 구독해 3D 씬 리렌더링 방지 */
const CameraHeightSliders: React.FC = React.memo(() => {
  const liveCameraPose = useFloorPlanStore((s) => s.liveCameraPose);
  const setManualCameraPose = useFloorPlanStore((s) => s.setManualCameraPose);

  const heightTrackRef = useRef<HTMLDivElement>(null);
  const targetTrackRef = useRef<HTMLDivElement>(null);
  const [draggingSlider, setDraggingSlider] = useState<'eye' | 'target' | null>(null);

  const applyEyeHeightFromClientY = useCallback(
    (clientY: number) => {
      const track = heightTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      const nextZ = Math.round((100 + ratio * 1900) / 20) * 20;
      setManualCameraPose({ position: { z: nextZ } }, true);
    },
    [setManualCameraPose]
  );

  const applyTargetHeightFromClientY = useCallback(
    (clientY: number) => {
      const track = targetTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      const nextTargetZ = Math.round((ratio * 2300) / 20) * 20;
      setManualCameraPose({ target: { z: nextTargetZ } }, true);
    },
    [setManualCameraPose]
  );

  useEffect(() => {
    if (!draggingSlider) return;
    const onMove = (e: PointerEvent) => {
      if (draggingSlider === 'eye') applyEyeHeightFromClientY(e.clientY);
      else applyTargetHeightFromClientY(e.clientY);
    };
    const onUp = () => setDraggingSlider(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [draggingSlider, applyEyeHeightFromClientY, applyTargetHeightFromClientY]);

  const clampedEyeMm = Math.max(100, Math.min(2000, liveCameraPose.position.z));
  const eyeHeightPct = ((clampedEyeMm - 100) / 1900) * 100;
  const clampedTargetMm = Math.max(0, Math.min(2300, liveCameraPose.target.z));
  const targetHeightPct = (clampedTargetMm / 2300) * 100;

  return (
    <div className="absolute bottom-[154px] left-2.5 z-20 flex items-stretch gap-1.5 select-none pointer-events-none">
      {/* 1) 시선 높이 슬라이더 (컴팩트 사이즈 · 드래그 이동 가능) */}
      <DraggablePanel
        handleTitle="상단 손잡이를 끌어서 '시선 높이' 패널 위치를 자유롭게 옮겨봐"
        className="pointer-events-auto bg-slate-950/85 backdrop-blur-sm border border-slate-700/80 rounded-xl px-2 pb-2 pt-0.5 shadow-xl items-center gap-0.5"
      >
        <div
          className="flex flex-col items-center gap-1"
          title="마우스로 위아래 드래그해 카메라 시선 높이(0.1m~2.0m) 조절"
        >
          <span className="text-[9px] font-bold text-sky-300 leading-none">시선 높이</span>
          <span className="text-[10px] font-mono font-bold text-white leading-none">
            {(clampedEyeMm / 1000).toFixed(2)}m
          </span>
          <div className="flex items-center gap-1 py-0.5">
            <div className="flex flex-col justify-between h-24 text-[8px] font-mono text-slate-400 leading-none">
              <span>2.0m</span>
              <span>1.0m</span>
              <span>바닥</span>
            </div>
            <div
              ref={heightTrackRef}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraggingSlider('eye');
                applyEyeHeightFromClientY(e.clientY);
              }}
              className="relative w-4 h-24 rounded-full bg-slate-900 border border-slate-700 cursor-ns-resize touch-none flex justify-center"
            >
              <div
                className="absolute bottom-0 left-0 right-0 rounded-full bg-gradient-to-t from-sky-600/70 to-emerald-400/80 pointer-events-none"
                style={{ height: `${eyeHeightPct}%` }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-sky-500 shadow-md pointer-events-none"
                style={{ bottom: `${eyeHeightPct}%` }}
              />
            </div>
          </div>
        </div>
      </DraggablePanel>

      {/* 2) 타겟 높이 슬라이더 (컴팩트 사이즈 · 드래그 이동 가능) */}
      <DraggablePanel
        handleTitle="상단 손잡이를 끌어서 '타겟 높이' 패널 위치를 자유롭게 옮겨봐"
        className="pointer-events-auto bg-slate-950/85 backdrop-blur-sm border border-slate-700/80 rounded-xl px-2 pb-2 pt-0.5 shadow-xl items-center gap-0.5"
      >
        <div
          className="flex flex-col items-center gap-1"
          title="마우스로 위아래 드래그해 카메라가 바라보는 타겟 높이(0.0m~2.3m) 조절"
        >
          <span className="text-[9px] font-bold text-amber-300 leading-none">타겟 높이</span>
          <span className="text-[10px] font-mono font-bold text-white leading-none">
            {(clampedTargetMm / 1000).toFixed(2)}m
          </span>
          <div className="flex items-center gap-1 py-0.5">
            <div className="flex flex-col justify-between h-24 text-[8px] font-mono text-slate-400 leading-none">
              <span>2.3m</span>
              <span>1.2m</span>
              <span>바닥</span>
            </div>
            <div
              ref={targetTrackRef}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDraggingSlider('target');
                applyTargetHeightFromClientY(e.clientY);
              }}
              className="relative w-4 h-24 rounded-full bg-slate-900 border border-slate-700 cursor-ns-resize touch-none flex justify-center"
            >
              <div
                className="absolute bottom-0 left-0 right-0 rounded-full bg-gradient-to-t from-amber-600/70 to-yellow-400/80 pointer-events-none"
                style={{ height: `${targetHeightPct}%` }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-amber-500 shadow-md pointer-events-none"
                style={{ bottom: `${targetHeightPct}%` }}
              />
            </div>
          </div>
        </div>
      </DraggablePanel>
    </div>
  );
});

type MoveDir = 'forward' | 'backward' | 'left' | 'right';

/** 35mm 풀프레임 센서(높이 24mm) 기준 초점거리(mm) -> 수직 시야각(vFOV, 도) 변환 */
function focalLengthToVFov(focalLengthMm: number): number {
  const safeF = Math.max(10, Math.min(85, focalLengthMm));
  return (2 * Math.atan(24 / (2 * safeF)) * 180) / Math.PI;
}

/** 부드러운 카메라 이동 + 풀프레임 렌즈 FOV + 2D 카메라/타겟 양방향 동기화 + WASD 평행 이동 */
const CameraRig: React.FC<{
  defaultCenter: [number, number, number];
  controlsEnabled: boolean;
  pressedDirsRef: React.MutableRefObject<Set<MoveDir>>;
}> = ({ defaultCenter, controlsEnabled, pressedDirsRef }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const cameraRequest = useFloorPlanStore((s) => s.cameraRequest);
  const cameraMode = useFloorPlanStore((s) => s.cameraMode);
  const focalLengthMm = useFloorPlanStore((s) => s.focalLengthMm);
  const syncLiveCameraPose = useFloorPlanStore((s) => s.syncLiveCameraPose);
  const forwardVecRef = useRef(new THREE.Vector3());
  const rightVecRef = useRef(new THREE.Vector3());
  const moveDeltaRef = useRef(new THREE.Vector3());
  const upVecRef = useRef(new THREE.Vector3(0, 1, 0));
  const lastSyncRef = useRef(0);

  // 선택된 풀프레임 렌즈 초점거리(12mm~50mm) + 창 비율에 따라 실제 광각/표준 FOV 적용
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const baseVFov = focalLengthToVFov(focalLengthMm);
    const aspect = size.width / Math.max(1, size.height);
    const adjustedFov =
      aspect < 1.05
        ? Math.min(110, baseVFov / Math.max(0.65, aspect / 1.05))
        : baseVFov;
    camera.fov = adjustedFov;
    camera.updateProjectionMatrix();
  }, [camera, focalLengthMm, size.width, size.height]);

  const animRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });

  useEffect(() => {
    if (!cameraRequest) return;
    const nextPos = new THREE.Vector3(...cameraRequest.position);
    const nextTarget = new THREE.Vector3(...cameraRequest.target);
    if (cameraRequest.immediate && controlsRef.current) {
      animRef.current.active = false;
      camera.position.copy(nextPos);
      controlsRef.current.target.copy(nextTarget);
      controlsRef.current.update();
      return;
    }
    animRef.current = {
      active: true,
      pos: nextPos,
      target: nextTarget,
    };
  }, [cameraRequest, camera]);

  const pushLivePose = () => {
    if (!controlsRef.current) return;
    const now = performance.now();
    if (now - lastSyncRef.current < 80) return;
    lastSyncRef.current = now;
    const p = camera.position;
    const t = controlsRef.current.target;
    syncLiveCameraPose({
      position: {
        x: Math.round(p.x * 1000),
        y: Math.round(p.z * 1000),
        z: Math.round(p.y * 1000),
      },
      target: {
        x: Math.round(t.x * 1000),
        y: Math.round(t.z * 1000),
        z: Math.round(t.y * 1000),
      },
    });
  };

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    // 1. WASD / 방향키 / 화면 키패드 누름 시 현재 각도를 유지한 채 전후좌우 평행 이동
    const dirs = pressedDirsRef.current;
    if (dirs.size > 0) {
      animRef.current.active = false;
      const forward = forwardVecRef.current;
      camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
      forward.normalize();

      const right = rightVecRef.current.crossVectors(forward, upVecRef.current).normalize();
      const move = moveDeltaRef.current.set(0, 0, 0);

      if (dirs.has('forward')) move.add(forward);
      if (dirs.has('backward')) move.sub(forward);
      if (dirs.has('right')) move.add(right);
      if (dirs.has('left')) move.sub(right);

      if (move.lengthSq() > 0) {
        move.normalize();
        const speed = cameraMode === 'eye_level' ? 4.2 : 8.5; // m/s
        move.multiplyScalar(speed * Math.min(delta, 0.05));
        camera.position.add(move);
        controlsRef.current.target.add(move);
        controlsRef.current.update();
        pushLivePose();
      }
      return;
    }

    // 2. 방별 원클릭 이동 애니메이션
    if (!animRef.current.active) return;
    const t = Math.min(1, delta * 5.5);
    camera.position.lerp(animRef.current.pos, t);
    controlsRef.current.target.lerp(animRef.current.target, t);
    controlsRef.current.update();
    pushLivePose();

    if (
      camera.position.distanceTo(animRef.current.pos) < 0.04 &&
      controlsRef.current.target.distanceTo(animRef.current.target) < 0.04
    ) {
      camera.position.copy(animRef.current.pos);
      controlsRef.current.target.copy(animRef.current.target);
      controlsRef.current.update();
      animRef.current.active = false;
      lastSyncRef.current = 0;
      pushLivePose();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={controlsEnabled}
      target={defaultCenter}
      makeDefault
      maxPolarAngle={cameraMode === 'eye_level' ? Math.PI * 0.85 : Math.PI / 2 - 0.04}
      minDistance={0.25}
      maxDistance={45}
      onStart={() => {
        animRef.current.active = false;
      }}
      onChange={pushLivePose}
    />
  );
};

/** 오른쪽 3D 뷰포트 위에 실제 AI 실사 렌더링과 동일한 16:9 영역을 보여주는 세이프 프레임 오버레이 */
const SafeFrame16x9Overlay: React.FC<{
  containerRef: React.RefObject<HTMLDivElement | null>;
}> = React.memo(({ containerRef }) => {
  const [box, setBox] = useState<{
    w: number;
    h: number;
    frameW: number;
    frameH: number;
    padX: number;
    padY: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;
      const targetRatio = 16 / 9;
      const curRatio = w / h;
      let frameW = w;
      let frameH = h;
      if (curRatio > targetRatio) {
        frameH = h;
        frameW = h * targetRatio;
      } else {
        frameW = w;
        frameH = w / targetRatio;
      }
      setBox({
        w,
        h,
        frameW,
        frameH,
        padX: (w - frameW) / 2,
        padY: (h - frameH) / 2,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef]);

  if (!box) return null;

  return (
    <div className="absolute inset-0 z-[5] pointer-events-none overflow-hidden select-none">
      {/* 상하 레터박스 또는 좌우 필러박스 어두운 마스크 (렌더링 시 잘릴 바깥 영역) */}
      {box.padY > 1 && (
        <>
          <div
            className="absolute top-0 left-0 right-0 bg-slate-950/72"
            style={{ height: `${box.padY}px` }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 bg-slate-950/72"
            style={{ height: `${box.padY}px` }}
          />
        </>
      )}
      {box.padX > 1 && (
        <>
          <div
            className="absolute top-0 bottom-0 left-0 bg-slate-950/72"
            style={{ width: `${box.padX}px` }}
          />
          <div
            className="absolute top-0 bottom-0 right-0 bg-slate-950/72"
            style={{ width: `${box.padX}px` }}
          />
        </>
      )}

      {/* 실제 16:9 렌더링 영역 프레임 + 은은한 3분할 구도선 */}
      <div
        className="absolute border-2 border-amber-400/90 shadow-[0_0_0_1px_rgba(15,23,42,0.8)]"
        style={{
          left: `${box.padX}px`,
          top: `${box.padY}px`,
          width: `${box.frameW}px`,
          height: `${box.frameH}px`,
        }}
      >
        {/* 3분할 구도 가이드선 (사진/인테리어 구도용) */}
        <div className="absolute top-1/3 left-0 right-0 h-px bg-amber-300/20" />
        <div className="absolute top-2/3 left-0 right-0 h-px bg-amber-300/20" />
        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-amber-300/20" />
        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-amber-300/20" />

        {/* 좌상단 16:9 프레임 배지 */}
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-300">
          16:9 렌더링 구도 틀 (Full HD)
        </div>
      </div>
    </div>
  );
});

export const Viewport3D: React.FC = () => {
  // liveCameraPose를 제외하고 필요한 슬라이스만 개별 구독 -> 카메라 이동 시 3D 씬 전체 리렌더링 차단!
  const project = useFloorPlanStore((s) => s.project);
  const activeTool = useFloorPlanStore((s) => s.activeTool);
  const selection = useFloorPlanStore((s) => s.selection);
  const lightingPreset = useFloorPlanStore((s) => s.lightingPreset);
  const lightingIntensity = useFloorPlanStore((s) => s.lightingIntensity);
  const nightMoodMode = useFloorPlanStore((s) => s.nightMoodMode);
  const showCeiling = useFloorPlanStore((s) => s.showCeiling);
  const cameraMode = useFloorPlanStore((s) => s.cameraMode);
  const activeRoomCameraId = useFloorPlanStore((s) => s.activeRoomCameraId);
  const focalLengthMm = useFloorPlanStore((s) => s.focalLengthMm);
  const viewportAspect16x9 = useFloorPlanStore((s) => s.viewportAspect16x9);
  const show3DHud = useFloorPlanStore((s) => s.show3DHud);
  const setSelection = useFloorPlanStore((s) => s.setSelection);
  const deleteWall = useFloorPlanStore((s) => s.deleteWall);
  const deleteOpening = useFloorPlanStore((s) => s.deleteOpening);
  const deleteRoom = useFloorPlanStore((s) => s.deleteRoom);
  const deleteFurniture = useFloorPlanStore((s) => s.deleteFurniture);
  const pushHistorySnapshot = useFloorPlanStore((s) => s.pushHistorySnapshot);
  const updateFurnitureLive = useFloorPlanStore((s) => s.updateFurnitureLive);
  const toggleShowCeiling = useFloorPlanStore((s) => s.toggleShowCeiling);
  const focusOverviewCamera = useFloorPlanStore((s) => s.focusOverviewCamera);
  const focusRoomCamera = useFloorPlanStore((s) => s.focusRoomCamera);
  const setCameraMode = useFloorPlanStore((s) => s.setCameraMode);
  const setFocalLengthMm = useFloorPlanStore((s) => s.setFocalLengthMm);
  const toggleViewportAspect16x9 = useFloorPlanStore((s) => s.toggleViewportAspect16x9);
  const toggleShow3DHud = useFloorPlanStore((s) => s.toggleShow3DHud);
  const triggerPanelReset = useFloorPlanStore((s) => s.triggerPanelReset);
  const openRenderStudio = useFloorPlanStore((s) => s.openRenderStudio);

  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // WASD / 방향키 + 화면 좌하단 키패드 이동 상태
  const pressedDirsRef = useRef<Set<MoveDir>>(new Set());
  const [activeKeys, setActiveKeys] = useState<Record<MoveDir, boolean>>({
    forward: false,
    backward: false,
    left: false,
    right: false,
  });

  const setMoveDir = (dir: MoveDir, pressed: boolean) => {
    if (pressed) pressedDirsRef.current.add(dir);
    else pressedDirsRef.current.delete(dir);
    setActiveKeys((prev) => (prev[dir] === pressed ? prev : { ...prev, [dir]: pressed }));
  };

  useEffect(() => {
    const mapKeyToDir = (e: KeyboardEvent): MoveDir | null => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') return 'forward';
      if (k === 's' || e.key === 'ArrowDown') return 'backward';
      if (k === 'a' || e.key === 'ArrowLeft') return 'left';
      if (k === 'd' || e.key === 'ArrowRight') return 'right';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = mapKeyToDir(e);
      if (!dir) return;
      e.preventDefault();
      setMoveDir(dir, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapKeyToDir(e);
      if (!dir) return;
      setMoveDir(dir, false);
    };

    const onBlur = () => {
      pressedDirsRef.current.clear();
      setActiveKeys({ forward: false, backward: false, left: false, right: false });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // 3D 화면 가구 직접 드래그 이동 상태
  const [dragging3D, setDragging3D] = useState<{
    id: string;
    offsetXMm: number;
    offsetYMm: number;
    zMm: number;
  } | null>(null);

  useEffect(() => {
    if (!dragging3D) return;
    const stopDrag = () => setDragging3D(null);
    window.addEventListener('pointerup', stopDrag);
    return () => window.removeEventListener('pointerup', stopDrag);
  }, [dragging3D]);

  const handle3DFurnitureDragStart = useCallback(
    (itemId: string, e: ThreeEvent<PointerEvent>) => {
      if (activeTool === 'eraser') return;
      const item = useFloorPlanStore
        .getState()
        .project.furniture.find((f) => f.id === itemId);
      if (!item) return;
      setSelection({ type: 'furniture', id: item.id });
      pushHistorySnapshot();
      setDragging3D({
        id: item.id,
        offsetXMm: e.point.x * 1000 - item.position.x,
        offsetYMm: e.point.z * 1000 - item.position.y,
        zMm: item.position.z,
      });
    },
    [activeTool, setSelection, pushHistorySnapshot]
  );

  const handleSelectRoom3D = useCallback(
    (roomId: string) => {
      if (activeTool === 'eraser') deleteRoom(roomId);
      else setSelection({ type: 'room', id: roomId });
    },
    [activeTool, deleteRoom, setSelection]
  );

  const handleSelectWall3D = useCallback(
    (wallId: string, side: 'front' | 'back' | 'both') => {
      if (activeTool === 'eraser') deleteWall(wallId);
      else setSelection({ type: 'wall', id: wallId, side });
    },
    [activeTool, deleteWall, setSelection]
  );

  const handleSelectOpening3D = useCallback(
    (wallId: string, openingId: string) => {
      if (activeTool === 'eraser') deleteOpening(wallId, openingId);
      else setSelection({ type: 'opening', wallId, openingId });
    },
    [activeTool, deleteOpening, setSelection]
  );

  const handleSelectFurniture3D = useCallback(
    (itemId: string) => {
      if (activeTool === 'eraser') deleteFurniture(itemId);
      else setSelection({ type: 'furniture', id: itemId });
    },
    [activeTool, deleteFurniture, setSelection]
  );

  const handleCaptureSnapshot = () => {
    // 선택 와이어프레임이 스냅샷에 찍히지 않도록 잠시 해제한 뒤 다음 프레임에 캡처
    setSelection(null);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const canvas = canvasContainerRef.current?.querySelector('canvas');
        if (!canvas) return;
        const dataUrl = canvas.toDataURL('image/png');
        openRenderStudio(dataUrl);
      });
    });
  };

  const lightCfg = getLightingPreset(lightingPreset);
  const conflictingFurnitureIds = useMemo(
    () => getConflictingFurnitureIds(project.furniture, project.walls),
    [project.furniture, project.walls]
  );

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
    <div ref={canvasContainerRef} className="relative w-full h-full bg-slate-900">
      {/* 상단 3D 상태 배지 & 렌즈 초점거리(12mm/16mm 광각 등) + 시점 모드 전환 */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          <span className="px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-xs font-semibold text-slate-200 shadow">
            3D · {lightCfg.label}
          </span>
          {/* 풀프레임 렌즈 초점거리 원클릭 선택 */}
          <div
            className="flex items-center bg-slate-900/90 border border-slate-700 rounded-md p-0.5 gap-0.5"
            title="카메라 렌즈 초점거리 선택 (12mm·16mm 초광각 ~ 50mm 표준)"
          >
            <span className="text-[10px] text-slate-400 px-1.5 font-semibold">렌즈</span>
            {[12, 16, 24, 35, 50].map((mm) => (
              <button
                key={mm}
                type="button"
                onClick={() => setFocalLengthMm(mm)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition ${
                  focalLengthMm === mm
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {mm}mm
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={focusOverviewCamera}
            title="집 전체를 위에서 내려다보는 3D 조감도 시점으로 이동"
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
              cameraMode === 'orbit' && !activeRoomCameraId
                ? 'bg-violet-600 border-violet-400 text-white'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> 전체 조감도
          </button>

          <button
            type="button"
            onClick={() => setCameraMode('eye_level')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
              cameraMode === 'eye_level'
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            title="실제 사람 눈높이(지상 1600mm)에서 집 안을 둘러봐"
          >
            <Eye className="w-3.5 h-3.5" /> 눈높이 (1600mm)
          </button>

          <button
            type="button"
            onClick={toggleShowCeiling}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
              showCeiling
                ? 'bg-amber-600/80 border-amber-400 text-white'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            title="천장 및 매립 LED 조명 보이기/숨기기"
          >
            <Layers className="w-3.5 h-3.5" /> {showCeiling ? '천장 켜짐' : '천장 숨김'}
          </button>

          <button
            type="button"
            onClick={toggleViewportAspect16x9}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
              viewportAspect16x9
                ? 'bg-amber-600/85 border-amber-300 text-white shadow'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            title="AI 실사 렌더링 결과와 동일한 16:9 구도 틀(세이프 프레임) 보이기/숨기기"
          >
            <RectangleHorizontal className="w-3.5 h-3.5" /> 16:9 틀
          </button>

          <button
            type="button"
            onClick={toggleShow3DHud}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border transition ${
              !show3DHud
                ? 'bg-emerald-600/85 border-emerald-300 text-white shadow'
                : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="시선·타겟 높이, WASD, 방별 시점, AI 버튼을 한 번에 숨기거나 다시 표시 (단축키: H)"
          >
            {show3DHud ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{show3DHud ? '조작판 숨김' : '조작판 표시'}</span>
          </button>

          <button
            type="button"
            onClick={triggerPanelReset}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border bg-slate-900/90 border-slate-700 text-sky-300 hover:bg-slate-800 hover:text-white transition"
            title="마우스로 옮겨둔 시선·타겟 높이, WASD, 방별 시점, AI 수정창을 원래 위치로 한 번에 되돌려"
          >
            <RotateCcw className="w-3.5 h-3.5" /> 위치 초기화
          </button>

          <button
            type="button"
            onClick={handleCaptureSnapshot}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 text-white shadow-md border border-fuchsia-400/50 transition"
            title="현재 3D 화면 구도 그대로 AI 사진급 실사 이미지로 변환!"
          >
            <Camera className="w-3.5 h-3.5" /> AI 실사 렌더링
          </button>
        </div>
      </div>

      {/* ★ 16:9 렌더링 구도 틀 (세이프 프레임) 오버레이 */}
      {viewportAspect16x9 && <SafeFrame16x9Overlay containerRef={canvasContainerRef} />}

      {/* ★ 3D 화면 왼쪽: 시선 높이 + 타겟 높이 (조작판 표시 모드일 때만 렌더링) */}
      {show3DHud && <CameraHeightSliders />}

      {/* ★ 3D 화면 왼쪽 하단: WASD + 방향키 전후좌우 이동 키패드 (컴팩트 사이즈 · 드래그 이동 가능) */}
      {show3DHud && (
      <DraggablePanel
        handleTitle="상단 손잡이를 끌어서 WASD 이동 키패드 위치를 자유롭게 옮겨봐"
        className="absolute bottom-14 left-2.5 z-20 bg-slate-950/85 backdrop-blur-sm border border-slate-700/80 rounded-xl px-1.5 pb-1.5 pt-0.5 shadow-xl select-none"
      >
        <div
          title="키보드 WASD / 방향키 또는 버튼을 꾹 눌러 현재 각도 그대로 전후좌우 이동"
        >
          <div className="grid grid-cols-3 gap-1 w-[108px]">
          <div />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setMoveDir('forward', true);
            }}
            onPointerUp={() => setMoveDir('forward', false)}
            onPointerLeave={() => setMoveDir('forward', false)}
            className={`h-8 rounded-md border flex flex-col items-center justify-center leading-none transition ${
              activeKeys.forward
                ? 'bg-violet-600 border-violet-300 text-white scale-95 shadow'
                : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="text-[8px]">▲</span>
            <span className="text-[10px] font-bold">W</span>
          </button>
          <div />

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setMoveDir('left', true);
            }}
            onPointerUp={() => setMoveDir('left', false)}
            onPointerLeave={() => setMoveDir('left', false)}
            className={`h-8 rounded-md border flex flex-col items-center justify-center leading-none transition ${
              activeKeys.left
                ? 'bg-violet-600 border-violet-300 text-white scale-95 shadow'
                : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="text-[8px]">◀</span>
            <span className="text-[10px] font-bold">A</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setMoveDir('backward', true);
            }}
            onPointerUp={() => setMoveDir('backward', false)}
            onPointerLeave={() => setMoveDir('backward', false)}
            className={`h-8 rounded-md border flex flex-col items-center justify-center leading-none transition ${
              activeKeys.backward
                ? 'bg-violet-600 border-violet-300 text-white scale-95 shadow'
                : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="text-[10px] font-bold">S</span>
            <span className="text-[8px]">▼</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setMoveDir('right', true);
            }}
            onPointerUp={() => setMoveDir('right', false)}
            onPointerLeave={() => setMoveDir('right', false)}
            className={`h-8 rounded-md border flex flex-col items-center justify-center leading-none transition ${
              activeKeys.right
                ? 'bg-violet-600 border-violet-300 text-white scale-95 shadow'
                : 'bg-slate-900/90 border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span className="text-[8px]">▶</span>
            <span className="text-[10px] font-bold">D</span>
          </button>
        </div>
        <div className="text-[8px] text-slate-400 text-center mt-0.5">
          WASD 이동
        </div>
        </div>
      </DraggablePanel>
      )}

      {/* 하단 방별 원클릭 시점 이동 바 (좌측 손잡이로 드래그 이동 가능) */}
      {show3DHud && project.rooms.length > 0 && (
        <DraggablePanel
          handlePosition="left"
          handleTitle="왼쪽 손잡이를 끌어서 '방별 시점' 바 위치를 자유롭게 옮겨봐"
          className="absolute bottom-3 left-3 right-3 z-10 bg-slate-950/85 backdrop-blur-sm border border-slate-800 rounded-xl p-1.5 shadow-xl"
        >
          <div className="flex-1 flex items-center gap-1.5 overflow-x-auto min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 px-1.5 shrink-0">
              방별 시점:
            </span>
            {project.rooms.map((room) => {
              const isActive = activeRoomCameraId === room.id;
              const shortName = room.name.replace(/\s*\(추정\)/g, '');
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => focusRoomCamera(room.id)}
                  title={`${shortName} 안으로 카메라 시점 바로 이동`}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition border ${
                    isActive
                      ? 'bg-violet-600 border-violet-400 text-white shadow'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {shortName}
                </button>
              );
            })}
          </div>
        </DraggablePanel>
      )}

      <Canvas
        dpr={[1, 1.5]}
        gl={{ preserveDrawingBuffer: true, antialias: true, powerPreference: 'high-performance' }}
        camera={{
          position: [center[0] + 2, 14, center[2] + 15],
          fov: 45,
          near: 0.1,
          far: 150,
        }}
        onPointerMissed={() => setSelection(null)}
      >
        <color attach="background" args={[nightMoodMode ? '#0b1020' : lightCfg.bgColor]} />
        <ambientLight
          color={lightCfg.ambientColor}
          intensity={(nightMoodMode ? 0.16 : 0.72) * lightingIntensity}
        />
        <hemisphereLight
          args={[
            lightCfg.ambientColor,
            '#475569',
            (nightMoodMode ? 0.1 : 0.35) * lightingIntensity,
          ]}
        />
        <directionalLight
          color={lightCfg.dirColor}
          position={[14, 22, 14]}
          intensity={(nightMoodMode ? 0.18 : 0.85) * lightingIntensity}
        />
        <directionalLight
          color={lightCfg.ambientColor}
          position={[-12, 14, -10]}
          intensity={(nightMoodMode ? 0.08 : 0.4) * lightingIntensity}
        />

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

        <SmartLightRig furniture={project.furniture} />

        {project.rooms.map((room) => (
          <RoomFloorAndCeiling3D
            key={room.id}
            room={room}
            ceilingHeightMm={project.meta.ceilingHeightMm}
            showCeiling={showCeiling}
            lightColor={lightCfg.dirColor}
            selected={selection?.type === 'room' && selection.id === room.id}
            onSelect={handleSelectRoom3D}
          />
        ))}

        {project.walls.map((wall) => (
          <WallMesh3D
            key={wall.id}
            wall={wall}
            ceilingHeightMm={project.meta.ceilingHeightMm}
            selectedWall={selection?.type === 'wall' && selection.id === wall.id}
            selectedWallSide={
              selection?.type === 'wall' && selection.id === wall.id
                ? selection.side ?? 'both'
                : undefined
            }
            selectedOpeningId={
              selection?.type === 'opening' && selection.wallId === wall.id
                ? selection.openingId
                : null
            }
            onSelectWall={handleSelectWall3D}
            onSelectOpening={handleSelectOpening3D}
          />
        ))}

        {project.furniture.map((item) => (
          <FurnitureMesh3D
            key={item.id}
            item={item}
            ceilingHeightMm={project.meta.ceilingHeightMm}
            selected={selection?.type === 'furniture' && selection.id === item.id}
            hasConflict={conflictingFurnitureIds.has(item.id)}
            onSelect={handleSelectFurniture3D}
            onDragStart={handle3DFurnitureDragStart}
          />
        ))}

        {/* 3D 가구 드래그 이동용 투명 바닥 평면 */}
        {dragging3D && (
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[center[0], dragging3D.zMm * MM_TO_M + 0.02, center[2]]}
            onPointerMove={(e) => {
              e.stopPropagation();
              const nextX = Math.round((e.point.x * 1000 - dragging3D.offsetXMm) / 25) * 25;
              const nextY = Math.round((e.point.z * 1000 - dragging3D.offsetYMm) / 25) * 25;
              updateFurnitureLive(dragging3D.id, {
                position: { x: nextX, y: nextY, z: dragging3D.zMm },
              });
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              setDragging3D(null);
            }}
          >
            <planeGeometry args={[120, 120]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}

        <CameraRig
          defaultCenter={center}
          controlsEnabled={!dragging3D}
          pressedDirsRef={pressedDirsRef}
        />
      </Canvas>
    </div>
  );
};
