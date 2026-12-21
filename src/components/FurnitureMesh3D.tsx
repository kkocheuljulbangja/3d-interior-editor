import React from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { FurnitureItem } from '../types/floorplan';
import { RealMirrorPlane } from './RealMirrorPlane';

const MM_TO_M = 0.001;

function getMaterialProps(material: FurnitureItem['material']) {
  switch (material) {
    case 'metal':
      return { roughness: 0.3, metalness: 0.55 };
    case 'leather':
      return { roughness: 0.45, metalness: 0.08 };
    case 'fabric':
      return { roughness: 0.92, metalness: 0.0 };
    case 'white':
      return { roughness: 0.4, metalness: 0.05 };
    case 'wood':
    default:
      return { roughness: 0.72, metalness: 0.02 };
  }
}

export const FurnitureMesh3D: React.FC<{
  item: FurnitureItem;
  ceilingHeightMm: number;
  selected: boolean;
  hasConflict: boolean;
  onSelect: () => void;
  onDragStart?: (e: ThreeEvent<PointerEvent>) => void;
}> = ({ item, ceilingHeightMm, selected, hasConflict, onSelect, onDragStart }) => {
  const w = item.dimensionsMm.width * MM_TO_M;
  const d = item.dimensionsMm.depth * MM_TO_M;
  const h = item.dimensionsMm.height * MM_TO_M;
  const x = item.position.x * MM_TO_M;
  const z = item.position.y * MM_TO_M;
  const ceilM = ceilingHeightMm * MM_TO_M;
  const yElev = (item.position.z || 0) * MM_TO_M;
  const rotY = (-item.rotationDeg * Math.PI) / 180;
  const lightPower = item.lightIntensity ?? 1.4;

  const matProps = getMaterialProps(item.material);
  const mainColor = hasConflict ? '#f87171' : selected ? '#38bdf8' : item.color;

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelect();
  };

  const renderShape = () => {
    switch (item.category) {
      case 'bed':
      case 'bed_single':
        return (
          <group>
            {/* 침대 프레임 */}
            <mesh position={[0, h * 0.18, 0]}>
              <boxGeometry args={[w, h * 0.36, d]} />
              <meshStandardMaterial color="#8c6d52" roughness={0.75} />
            </mesh>
            {/* 헤드보드 */}
            <mesh position={[0, h * 0.5, -d / 2 + 0.06]}>
              <boxGeometry args={[w, h, 0.12]} />
              <meshStandardMaterial color="#7d6048" roughness={0.75} />
            </mesh>
            {/* 매트리스 */}
            <mesh position={[0, h * 0.45, 0.04]}>
              <boxGeometry args={[w * 0.94, h * 0.24, d * 0.92]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 베개 (싱글 1개 / 퀸 2개) */}
            {item.category === 'bed_single' ? (
              <mesh position={[0, h * 0.61, -d * 0.32]}>
                <boxGeometry args={[w * 0.54, 0.12, d * 0.16]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
              </mesh>
            ) : (
              <>
                <mesh position={[-w * 0.22, h * 0.61, -d * 0.32]}>
                  <boxGeometry args={[w * 0.34, 0.12, d * 0.16]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.9} />
                </mesh>
                <mesh position={[w * 0.22, h * 0.61, -d * 0.32]}>
                  <boxGeometry args={[w * 0.34, 0.12, d * 0.16]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.9} />
                </mesh>
              </>
            )}
          </group>
        );

      case 'sofa_straight':
        return (
          <group>
            {/* 좌석 */}
            <mesh position={[0, h * 0.26, 0.06]}>
              <boxGeometry args={[w * 0.86, h * 0.42, d * 0.82]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 등받이 */}
            <mesh position={[0, h * 0.55, -d / 2 + d * 0.14]}>
              <boxGeometry args={[w, h * 0.86, d * 0.26]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 양쪽 팔걸이 */}
            <mesh position={[-w / 2 + 0.09, h * 0.38, 0]}>
              <boxGeometry args={[0.18, h * 0.65, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[w / 2 - 0.09, h * 0.38, 0]}>
              <boxGeometry args={[0.18, h * 0.65, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );

      case 'sofa_l': {
        const chaiseX = item.flippedX ? -w * 0.32 : w * 0.32;
        return (
          <group>
            {/* 메인 가로 좌석 */}
            <mesh position={[0, h * 0.25, -d * 0.2]}>
              <boxGeometry args={[w, h * 0.42, d * 0.56]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 등받이 */}
            <mesh position={[0, h * 0.55, -d / 2 + 0.14]}>
              <boxGeometry args={[w, h * 0.86, 0.26]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* L자 카우치 돌출부 (좌우 반전 지원) */}
            <mesh position={[chaiseX, h * 0.25, d * 0.18]}>
              <boxGeometry args={[w * 0.36, h * 0.42, d * 0.64]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );
      }

      case 'recliner':
        return (
          <group>
            <mesh position={[0, h * 0.25, 0.05]}>
              <boxGeometry args={[w * 0.72, h * 0.44, d * 0.82]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[0, h * 0.56, -d * 0.34]}>
              <boxGeometry args={[w * 0.8, h * 0.82, d * 0.28]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w * 0.42, h * 0.36, 0]}>
              <boxGeometry args={[w * 0.16, h * 0.55, d * 0.9]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[w * 0.42, h * 0.36, 0]}>
              <boxGeometry args={[w * 0.16, h * 0.55, d * 0.9]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );

      case 'tv_stand':
        return (
          <group>
            {/* 거실장 본체 */}
            <mesh position={[0, h * 0.18, 0]}>
              <boxGeometry args={[w, h * 0.36, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* TV 패널 */}
            <mesh position={[0, h * 0.66, -d * 0.1]}>
              <boxGeometry args={[w * 0.74, h * 0.56, 0.05]} />
              <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.4} />
            </mesh>
            {/* TV 받침대 */}
            <mesh position={[0, h * 0.38, -d * 0.1]}>
              <boxGeometry args={[w * 0.22, 0.06, 0.18]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
            </mesh>
          </group>
        );

      case 'dining_table':
        return (
          <group>
            {/* 식탁 상판 */}
            <mesh position={[0, h - 0.03, 0]}>
              <boxGeometry args={[w, 0.06, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 다리 4개 */}
            {[
              [-w * 0.44, -d * 0.42],
              [w * 0.44, -d * 0.42],
              [-w * 0.44, d * 0.42],
              [w * 0.44, d * 0.42],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, (h - 0.06) / 2, lz]}>
                <boxGeometry args={[0.06, h - 0.06, 0.06]} />
                <meshStandardMaterial color="#6b5039" roughness={0.75} />
              </mesh>
            ))}
            {/* 의자 4개 */}
            {[-w * 0.25, w * 0.25].map((cx, i) => (
              <React.Fragment key={i}>
                <mesh position={[cx, 0.23, -d / 2 - 0.22]}>
                  <boxGeometry args={[0.42, 0.46, 0.42]} />
                  <meshStandardMaterial color="#e5dfd5" roughness={0.8} />
                </mesh>
                <mesh position={[cx, 0.23, d / 2 + 0.22]}>
                  <boxGeometry args={[0.42, 0.46, 0.42]} />
                  <meshStandardMaterial color="#e5dfd5" roughness={0.8} />
                </mesh>
              </React.Fragment>
            ))}
          </group>
        );

      case 'kitchen_island':
        return (
          <group>
            <mesh position={[0, h * 0.46, 0]}>
              <boxGeometry args={[w * 0.96, h * 0.92, d * 0.9]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[0, h - 0.03, 0]}>
              <boxGeometry args={[w, 0.06, d]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
          </group>
        );

      case 'kitchen_sink': {
        const sinkX = item.flippedX ? w * 0.24 : -w * 0.24;
        const cookX = item.flippedX ? -w * 0.24 : w * 0.24;
        return (
          <group>
            {/* 싱크대 하부장 본체 */}
            <mesh position={[0, h * 0.46, 0]}>
              <boxGeometry args={[w, h * 0.92, d * 0.94]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 인조대리석 상판 */}
            <mesh position={[0, h - 0.03, 0]}>
              <boxGeometry args={[w + 0.02, 0.06, d]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.28} />
            </mesh>
            {/* 스테인리스 개수대 싱크볼 */}
            <mesh position={[sinkX, h + 0.004, 0.02]}>
              <boxGeometry args={[Math.min(0.75, w * 0.32), 0.02, d * 0.66]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
            </mesh>
            {/* 싱크대 수전 */}
            <mesh position={[sinkX, h + 0.14, -d * 0.34]}>
              <cylinderGeometry args={[0.018, 0.022, 0.26, 12]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* 인덕션 쿡탑 */}
            <mesh position={[cookX, h + 0.005, 0]}>
              <boxGeometry args={[Math.min(0.62, w * 0.28), 0.015, d * 0.68]} />
              <meshStandardMaterial color="#1e293b" roughness={0.18} metalness={0.3} />
            </mesh>
          </group>
        );
      }

      case 'kitchen_upper_cabinet': {
        const doorCount = Math.max(2, Math.round(w / 0.6));
        return (
          <group>
            {/* 주방 상부장 본체 */}
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 상부장 문짝 분할선 */}
            {Array.from({ length: doorCount - 1 }).map((_, idx) => {
              const frac = (idx + 1) / doorCount;
              const mx = -w / 2 + frac * w;
              return (
                <mesh key={idx} position={[mx, h / 2, d / 2 + 0.005]}>
                  <boxGeometry args={[0.012, h * 0.94, 0.01]} />
                  <meshStandardMaterial color="#94a3b8" />
                </mesh>
              );
            })}
            {/* 하단 간접 LED 라인 */}
            <mesh position={[0, 0.01, -d * 0.15]}>
              <boxGeometry args={[w * 0.94, 0.015, 0.04]} />
              <meshBasicMaterial color="#fef3c7" />
            </mesh>
          </group>
        );
      }

      case 'refrigerator':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 4도어 분할선 */}
            <mesh position={[0, h / 2, d / 2 + 0.005]}>
              <boxGeometry args={[0.015, h * 0.96, 0.01]} />
              <meshStandardMaterial color="#64748b" />
            </mesh>
            <mesh position={[0, h * 0.45, d / 2 + 0.005]}>
              <boxGeometry args={[w * 0.96, 0.015, 0.01]} />
              <meshStandardMaterial color="#64748b" />
            </mesh>
          </group>
        );

      case 'wardrobe':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 문짝 분할선 */}
            {[-w / 6, w / 6].map((mx, i) => (
              <mesh key={i} position={[mx, h / 2, d / 2 + 0.005]}>
                <boxGeometry args={[0.012, h * 0.98, 0.01]} />
                <meshStandardMaterial color="#94a3b8" />
              </mesh>
            ))}
          </group>
        );

      case 'dresser':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {[0.3, 0.58, 0.84].map((ratio, i) => (
              <mesh key={i} position={[0, h * ratio, d / 2 + 0.008]}>
                <boxGeometry args={[w * 0.9, 0.015, 0.015]} />
                <meshStandardMaterial color="#64748b" />
              </mesh>
            ))}
          </group>
        );

      case 'desk_set':
        return (
          <group>
            <mesh position={[0, h - 0.025, 0]}>
              <boxGeometry args={[w, 0.05, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w / 2 + 0.04, (h - 0.05) / 2, 0]}>
              <boxGeometry args={[0.05, h - 0.05, d * 0.9]} />
              <meshStandardMaterial color="#475569" roughness={0.5} />
            </mesh>
            <mesh position={[w / 2 - 0.04, (h - 0.05) / 2, 0]}>
              <boxGeometry args={[0.05, h - 0.05, d * 0.9]} />
              <meshStandardMaterial color="#475569" roughness={0.5} />
            </mesh>
            {/* 책상 의자 */}
            <mesh position={[0, 0.24, d / 2 + 0.25]}>
              <boxGeometry args={[0.48, 0.48, 0.48]} />
              <meshStandardMaterial color="#334155" roughness={0.8} />
            </mesh>
          </group>
        );

      case 'bookshelf':
        return (
          <group>
            <mesh position={[0, h / 2, -d / 2 + 0.015]}>
              <boxGeometry args={[w, h, 0.03]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w / 2 + 0.02, h / 2, 0]}>
              <boxGeometry args={[0.04, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[w / 2 - 0.02, h / 2, 0]}>
              <boxGeometry args={[0.04, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {[0.04, 0.26, 0.48, 0.72, 0.96].map((r, i) => (
              <mesh key={i} position={[0, h * r, 0]}>
                <boxGeometry args={[w, 0.035, d]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            ))}
          </group>
        );

      case 'vanity':
        return (
          <group>
            <mesh position={[0, h * 0.52, 0]}>
              <boxGeometry args={[w, 0.14, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w / 2 + 0.04, h * 0.24, 0]}>
              <boxGeometry args={[0.05, h * 0.48, d * 0.85]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[w / 2 - 0.04, h * 0.24, 0]}>
              <boxGeometry args={[0.05, h * 0.48, d * 0.85]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 화장대 실시간 반사 거울 */}
            <mesh position={[0, h * 0.8, -d / 2 + 0.03]}>
              <boxGeometry args={[w * 0.66, h * 0.46, 0.03]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <RealMirrorPlane
              width={w * 0.6}
              height={h * 0.41}
              position={[0, h * 0.8, -d / 2 + 0.05]}
            />
          </group>
        );

      case 'washer_tower':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 상/하단 드럼 도어 */}
            {[h * 0.28, h * 0.72].map((dy, i) => (
              <mesh key={i} position={[0, dy, d / 2 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[w * 0.34, w * 0.34, 0.03, 24]} />
                <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.5} />
              </mesh>
            ))}
          </group>
        );

      case 'toilet':
        return (
          <group>
            {/* 뒤쪽 물탱크 */}
            <mesh position={[0, h * 0.56, -d * 0.34]}>
              <boxGeometry args={[w * 0.92, h * 0.84, d * 0.28]} />
              <meshStandardMaterial color={mainColor} roughness={0.22} />
            </mesh>
            {/* 변기 받침 기둥 */}
            <mesh position={[0, h * 0.24, d * 0.04]}>
              <cylinderGeometry args={[w * 0.34, w * 0.28, h * 0.48, 20]} />
              <meshStandardMaterial color={mainColor} roughness={0.22} />
            </mesh>
            {/* 변기 시트/림 */}
            <mesh position={[0, h * 0.52, d * 0.1]}>
              <cylinderGeometry args={[w * 0.44, w * 0.38, 0.09, 24]} />
              <meshStandardMaterial color="#ffffff" roughness={0.18} />
            </mesh>
          </group>
        );

      case 'vanity_sink':
        return (
          <group>
            {/* 하부장 */}
            <mesh position={[0, h * 0.42, 0]}>
              <boxGeometry args={[w * 0.94, h * 0.84, d * 0.9]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 세면대 상판 */}
            <mesh position={[0, h * 0.88, 0]}>
              <boxGeometry args={[w, h * 0.1, d]} />
              <meshStandardMaterial color="#ffffff" roughness={0.2} />
            </mesh>
            {/* 세면 볼 안쪽 */}
            <mesh position={[0, h * 0.935, d * 0.04]}>
              <boxGeometry args={[w * 0.64, 0.02, d * 0.58]} />
              <meshStandardMaterial color="#dbeafe" roughness={0.15} />
            </mesh>
            {/* 수전(수도꼭지) */}
            <mesh position={[0, h * 1.02, -d * 0.32]}>
              <cylinderGeometry args={[0.02, 0.025, 0.16, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        );

      case 'bathtub':
        return (
          <group>
            {/* 욕조 외곽 */}
            <mesh position={[0, h * 0.5, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} roughness={0.22} />
            </mesh>
            {/* 욕조 안쪽 물/파인 부분 표현 */}
            <mesh position={[0, h - 0.01, 0]}>
              <boxGeometry args={[w * 0.84, 0.04, d * 0.76]} />
              <meshStandardMaterial color="#e0f2fe" roughness={0.15} />
            </mesh>
          </group>
        );

      case 'shower_glass':
        return (
          <group>
            {/* 강화유리 칸막이 */}
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, Math.max(0.02, d * 0.4)]} />
              <meshStandardMaterial
                color={selected ? '#38bdf8' : '#bae6fd'}
                transparent
                opacity={0.35}
                roughness={0.1}
                metalness={0.1}
              />
            </mesh>
            {/* 상/하/좌/우 슬림 메탈 프레임 */}
            <mesh position={[0, h - 0.02, 0]}>
              <boxGeometry args={[w, 0.04, Math.max(0.04, d)]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[w, 0.04, Math.max(0.04, d)]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[-w / 2 + 0.02, h / 2, 0]}>
              <boxGeometry args={[0.04, h, Math.max(0.04, d)]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[w / 2 - 0.02, h / 2, 0]}>
              <boxGeometry args={[0.04, h, Math.max(0.04, d)]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        );

      case 'bath_mirror':
        return (
          <group>
            {/* 거울장 본체 */}
            <mesh position={[0, h / 2, -d * 0.08]}>
              <boxGeometry args={[w, h, d * 0.84]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 전면 실시간 반사 거울 */}
            <RealMirrorPlane
              width={w * 0.94}
              height={h * 0.92}
              position={[0, h / 2, d * 0.36]}
            />
          </group>
        );

      case 'full_mirror':
        return (
          <group>
            {/* 전신 거울 프레임 본체 */}
            <mesh position={[0, h / 2, -d * 0.1]}>
              <boxGeometry args={[w, h, Math.max(0.035, d * 0.7)]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 전면 대형 실시간 반사 거울 */}
            <RealMirrorPlane
              width={Math.max(0.1, w - 0.07)}
              height={Math.max(0.2, h - 0.07)}
              position={[0, h / 2, Math.max(0.022, d * 0.3)]}
            />
          </group>
        );

      case 'wall_cabinet':
        return (
          <group>
            {/* 벽 돌출장 / 상부장 본체 */}
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 중앙 문 분할선 */}
            <mesh position={[0, h / 2, d / 2 + 0.005]}>
              <boxGeometry args={[0.014, h * 0.94, 0.01]} />
              <meshStandardMaterial color="#94a3b8" />
            </mesh>
          </group>
        );

      case 'coffee_table':
      case 'side_table':
      case 'console_table':
        return (
          <group>
            <mesh position={[0, h - 0.025, 0]}>
              <boxGeometry args={[w, 0.05, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {[
              [-w * 0.42, -d * 0.4],
              [w * 0.42, -d * 0.4],
              [-w * 0.42, d * 0.4],
              [w * 0.42, d * 0.4],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, (h - 0.05) / 2, lz]}>
                <boxGeometry args={[0.045, h - 0.05, 0.045]} />
                <meshStandardMaterial color="#64748b" roughness={0.6} />
              </mesh>
            ))}
            {item.category !== 'coffee_table' && (
              <mesh position={[0, h * 0.35, 0]}>
                <boxGeometry args={[w * 0.88, 0.03, d * 0.84]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            )}
          </group>
        );

      case 'rug':
        return (
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[w, 0.018, d]} />
            <meshStandardMaterial color={mainColor} roughness={0.96} />
          </mesh>
        );

      case 'potted_plant':
        return (
          <group>
            {/* 세라믹 화분 */}
            <mesh position={[0, h * 0.18, 0]}>
              <cylinderGeometry args={[w * 0.38, w * 0.28, h * 0.36, 18]} />
              <meshStandardMaterial color="#e7e5e4" roughness={0.6} />
            </mesh>
            {/* 줄기 */}
            <mesh position={[0, h * 0.48, 0]}>
              <cylinderGeometry args={[0.025, 0.035, h * 0.4, 10]} />
              <meshStandardMaterial color="#785a3d" roughness={0.85} />
            </mesh>
            {/* 풍성한 초록 잎사귀 */}
            <mesh position={[0, h * 0.72, 0]}>
              <sphereGeometry args={[Math.min(w, d) * 0.48, 16, 14]} />
              <meshStandardMaterial color={selected ? '#38bdf8' : mainColor} roughness={0.85} />
            </mesh>
            <mesh position={[w * 0.16, h * 0.82, d * 0.1]}>
              <sphereGeometry args={[Math.min(w, d) * 0.32, 14, 12]} />
              <meshStandardMaterial color={selected ? '#38bdf8' : '#3f6a49'} roughness={0.85} />
            </mesh>
          </group>
        );

      case 'air_conditioner':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} roughness={0.3} />
            </mesh>
            {/* 상단 원형 바람구 */}
            {[h * 0.78, h * 0.58].map((vy, i) => (
              <mesh key={i} position={[0, vy, d / 2 + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[w * 0.28, w * 0.28, 0.02, 20]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.35} />
              </mesh>
            ))}
          </group>
        );

      case 'kitchen_tall_cabinet':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 빌트인 오븐/전자레인지 공간 */}
            <mesh position={[0, h * 0.52, d / 2 + 0.006]}>
              <boxGeometry args={[w * 0.84, h * 0.24, 0.02]} />
              <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.4} />
            </mesh>
          </group>
        );

      case 'bar_stool_table':
        return (
          <group>
            <mesh position={[0, h - 0.03, 0]}>
              <boxGeometry args={[w, 0.06, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w * 0.44, (h - 0.06) / 2, 0]}>
              <boxGeometry args={[0.06, h - 0.06, d * 0.85]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[w * 0.44, (h - 0.06) / 2, 0]}>
              <boxGeometry args={[0.06, h - 0.06, d * 0.85]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            {[-w * 0.24, w * 0.24].map((sx, i) => (
              <mesh key={i} position={[sx, 0.34, d / 2 + 0.24]}>
                <cylinderGeometry args={[0.16, 0.16, 0.68, 16]} />
                <meshStandardMaterial color="#64748b" roughness={0.7} />
              </mesh>
            ))}
          </group>
        );

      case 'kimchi_fridge':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {[0.25, 0.5, 0.75].map((r, i) => (
              <mesh key={i} position={[0, h * r, d / 2 + 0.006]}>
                <boxGeometry args={[w * 0.94, 0.015, 0.01]} />
                <meshStandardMaterial color="#64748b" />
              </mesh>
            ))}
          </group>
        );

      case 'desk_l': {
        const wingX = item.flippedX ? -w * 0.32 : w * 0.32;
        return (
          <group>
            <mesh position={[0, h - 0.025, -d * 0.25]}>
              <boxGeometry args={[w, 0.05, d * 0.5]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[wingX, h - 0.025, d * 0.18]}>
              <boxGeometry args={[w * 0.36, 0.05, d * 0.64]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w / 2 + 0.04, (h - 0.05) / 2, -d * 0.25]}>
              <boxGeometry args={[0.05, h - 0.05, d * 0.45]} />
              <meshStandardMaterial color="#475569" roughness={0.5} />
            </mesh>
            <mesh position={[wingX, (h - 0.05) / 2, d / 2 - 0.05]}>
              <boxGeometry args={[w * 0.32, h - 0.05, 0.05]} />
              <meshStandardMaterial color="#475569" roughness={0.5} />
            </mesh>
          </group>
        );
      }

      case 'display_cabinet':
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} transparent opacity={0.35} roughness={0.15} />
            </mesh>
            {[0.03, 0.28, 0.52, 0.76, 0.97].map((r, i) => (
              <mesh key={i} position={[0, h * r, 0]}>
                <boxGeometry args={[w, 0.035, d]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} />
              </mesh>
            ))}
          </group>
        );

      case 'shoe_cabinet':
        return (
          <group>
            {/* 하부 띄움(150mm) 현관 신발장 */}
            <mesh position={[0, (h - 0.15) / 2 + 0.15, 0]}>
              <boxGeometry args={[w, h - 0.15, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 하단 간접 LED 라인 */}
            <mesh position={[0, 0.145, 0]}>
              <boxGeometry args={[w * 0.92, 0.02, d * 0.5]} />
              <meshBasicMaterial color="#fde68a" />
            </mesh>
          </group>
        );

      case 'system_hanger':
        return (
          <group>
            {/* 하부 서랍 선반 */}
            <mesh position={[0, h * 0.18, 0]}>
              <boxGeometry args={[w, h * 0.36, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 상단 선반 */}
            <mesh position={[0, h * 0.92, 0]}>
              <boxGeometry args={[w, 0.04, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 금속 기둥 & 옷걸이 봉 */}
            {[-w / 2 + 0.03, 0, w / 2 - 0.03].map((px, i) => (
              <mesh key={i} position={[px, h / 2, -d * 0.4]}>
                <boxGeometry args={[0.035, h, 0.035]} />
                <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
              </mesh>
            ))}
            <mesh position={[0, h * 0.78, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.016, 0.016, w * 0.96, 12]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        );

      case 'floor_lamp':
        return (
          <group>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[w * 0.42, w * 0.45, 0.04, 18]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, h * 0.45, 0]}>
              <cylinderGeometry args={[0.015, 0.018, h * 0.86, 10]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, h * 0.9, 0]}>
              <cylinderGeometry args={[w * 0.32, w * 0.48, h * 0.18, 20]} />
              <meshBasicMaterial color={selected ? '#38bdf8' : mainColor} />
            </mesh>
          </group>
        );

      case 'downlight':
        return (
          <group>
            {/* 매립 3인치 트림 링 */}
            <mesh position={[0, h * 0.5, 0]}>
              <cylinderGeometry args={[w * 0.55, w * 0.55, h, 20]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.4} metalness={0.3} />
            </mesh>
            {/* 발광 LED 렌즈 */}
            <mesh position={[0, 0.005, 0]}>
              <cylinderGeometry args={[w * 0.42, w * 0.42, 0.015, 20]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
            {/* 은은한 빛 번짐(글로우 콘) */}
            <mesh position={[0, -0.35, 0]}>
              <coneGeometry args={[0.45, 0.7, 20, 1, true]} />
              <meshBasicMaterial
                color={item.color}
                transparent
                opacity={0.09}
                depthWrite={false}
                side={2}
              />
            </mesh>
            {/* 실제 3D 실시간 광원 */}
            <pointLight
              position={[0, -0.12, 0]}
              color={item.color}
              intensity={2.8 * lightPower}
              distance={5.5}
              decay={1.8}
            />
          </group>
        );

      case 't5_indirect':
        return (
          <group>
            {/* 알루미늄 간접등 등박스/채널 */}
            <mesh position={[0, h * 0.5, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.3} />
            </mesh>
            {/* 발광 T5 LED 튜브 */}
            <mesh position={[0, h * 0.85, 0]}>
              <boxGeometry args={[w * 0.98, 0.025, d * 0.75]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
            {/* 벽면/천장 간접광 워시 글로우 */}
            <mesh position={[0, -0.18, 0]}>
              <boxGeometry args={[w * 1.04, 0.36, d * 2.8]} />
              <meshBasicMaterial
                color={item.color}
                transparent
                opacity={0.1}
                depthWrite={false}
              />
            </mesh>
            {/* 양쪽 분할 실시간 광원으로 긴 T5 바 전체에 균일한 간접광 연출 */}
            <pointLight
              position={[-w * 0.3, -0.08, 0]}
              color={item.color}
              intensity={2.2 * lightPower}
              distance={4.8}
              decay={1.8}
            />
            <pointLight
              position={[w * 0.3, -0.08, 0]}
              color={item.color}
              intensity={2.2 * lightPower}
              distance={4.8}
              decay={1.8}
            />
          </group>
        );

      case 'pendant_light': {
        const wireLen = Math.max(0.1, ceilM - (yElev + h));
        return (
          <group>
            {/* 천장 연결 와이어 */}
            <mesh position={[0, h + wireLen / 2, 0]}>
              <cylinderGeometry args={[0.008, 0.008, wireLen, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
            </mesh>
            {/* 펜던트 갓 */}
            <mesh position={[0, h * 0.55, 0]}>
              <cylinderGeometry args={[w * 0.22, w * 0.5, h * 0.9, 24]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
            </mesh>
            {/* 내부 전구 발광부 */}
            <mesh position={[0, h * 0.12, 0]}>
              <sphereGeometry args={[w * 0.22, 16, 12]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
            <pointLight
              position={[0, -0.06, 0]}
              color={item.color}
              intensity={3.2 * lightPower}
              distance={5.5}
              decay={1.8}
            />
          </group>
        );
      }

      case 'wall_sconce':
        return (
          <group>
            {/* 벽부등 본체 */}
            <mesh position={[0, h * 0.5, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
            </mesh>
            {/* 위/아래 발광 디퓨저 */}
            <mesh position={[0, h + 0.01, 0]}>
              <boxGeometry args={[w * 0.8, 0.02, d * 0.8]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
            <mesh position={[0, -0.01, 0]}>
              <boxGeometry args={[w * 0.8, 0.02, d * 0.8]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
            <pointLight
              position={[0, h * 0.5, d * 0.9]}
              color={item.color}
              intensity={2.4 * lightPower}
              distance={4.2}
              decay={1.8}
            />
          </group>
        );

      case 'curtain_sheer': {
        const pleatCount = Math.max(6, Math.min(20, Math.round(w / 0.18)));
        const pleatW = w / pleatCount;
        return (
          <group>
            {/* 상단 커튼 레일 */}
            <mesh position={[0, h - 0.015, 0]}>
              <boxGeometry args={[w + 0.04, 0.03, Math.max(0.05, d * 0.5)]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.3} />
            </mesh>
            {/* 반투명 쉬폰 주름 패널 */}
            {Array.from({ length: pleatCount }).map((_, idx) => {
              const px = -w / 2 + pleatW * (idx + 0.5);
              const zOff = idx % 2 === 0 ? d * 0.18 : -d * 0.18;
              return (
                <mesh key={idx} position={[px, (h - 0.03) / 2, zOff]}>
                  <cylinderGeometry
                    args={[pleatW * 0.56, pleatW * 0.56, h - 0.03, 10]}
                  />
                  <meshStandardMaterial
                    color={mainColor}
                    transparent
                    opacity={0.72}
                    roughness={0.95}
                  />
                </mesh>
              );
            })}
          </group>
        );
      }

      case 'curtain_blackout': {
        const sideW = w * 0.34;
        const sidePleats = Math.max(3, Math.min(8, Math.round(sideW / 0.15)));
        const pW = sideW / sidePleats;
        return (
          <group>
            {/* 상단 이중 커튼 레일 */}
            <mesh position={[0, h - 0.015, 0]}>
              <boxGeometry args={[w + 0.06, 0.035, Math.max(0.08, d * 0.75)]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.35} />
            </mesh>
            {/* 가운데 은은한 속커튼 */}
            <mesh position={[0, (h - 0.03) / 2, -d * 0.22]}>
              <boxGeometry args={[w * 0.96, h - 0.04, 0.025]} />
              <meshStandardMaterial
                color="#faf8f5"
                transparent
                opacity={0.52}
                roughness={0.95}
              />
            </mesh>
            {/* 좌측 암막 커튼 주름 */}
            {Array.from({ length: sidePleats }).map((_, idx) => {
              const px = -w / 2 + pW * (idx + 0.5);
              const zOff = d * 0.18 + (idx % 2 === 0 ? 0.02 : -0.02);
              return (
                <mesh key={`l_${idx}`} position={[px, (h - 0.03) / 2, zOff]}>
                  <cylinderGeometry args={[pW * 0.58, pW * 0.58, h - 0.03, 10]} />
                  <meshStandardMaterial color={mainColor} {...matProps} />
                </mesh>
              );
            })}
            {/* 우측 암막 커튼 주름 */}
            {Array.from({ length: sidePleats }).map((_, idx) => {
              const px = w / 2 - sideW + pW * (idx + 0.5);
              const zOff = d * 0.18 + (idx % 2 === 0 ? 0.02 : -0.02);
              return (
                <mesh key={`r_${idx}`} position={[px, (h - 0.03) / 2, zOff]}>
                  <cylinderGeometry args={[pW * 0.58, pW * 0.58, h - 0.03, 10]} />
                  <meshStandardMaterial color={mainColor} {...matProps} />
                </mesh>
              );
            })}
          </group>
        );
      }

      case 'blind_venetian': {
        const slatCount = Math.max(8, Math.min(28, Math.round(h / 0.065)));
        const stepY = (h - 0.07) / slatCount;
        return (
          <group>
            {/* 상단 헤드레일 */}
            <mesh position={[0, h - 0.025, 0]}>
              <boxGeometry args={[w + 0.02, 0.05, Math.max(0.05, d)]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.25} />
            </mesh>
            {/* 가로 슬랫 날개 */}
            {Array.from({ length: slatCount }).map((_, idx) => {
              const sy = 0.03 + stepY * (idx + 0.5);
              return (
                <mesh key={idx} position={[0, sy, 0]} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[w, 0.014, Math.max(0.035, d * 0.72)]} />
                  <meshStandardMaterial color={mainColor} {...matProps} />
                </mesh>
              );
            })}
            {/* 하단 무게추 바 */}
            <mesh position={[0, 0.015, 0]}>
              <boxGeometry args={[w, 0.028, Math.max(0.04, d * 0.75)]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );
      }

      case 'partition':
      default:
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );
    }
  };

  return (
    <group
      position={[x, 0.01 + yElev, z]}
      rotation={[0, rotY, 0]}
      onClick={handleClick}
      onPointerDown={(e) => {
        if (onDragStart && e.button === 0) {
          e.stopPropagation();
          onDragStart(e);
        }
      }}
    >
      {renderShape()}

      {/* 선택 또는 방문 간섭 경고 외곽 가이드 */}
      {(selected || hasConflict) && (
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w + 0.04, h + 0.04, d + 0.04]} />
          <meshBasicMaterial
            color={hasConflict ? '#ef4444' : '#38bdf8'}
            wireframe
          />
        </mesh>
      )}
    </group>
  );
};
