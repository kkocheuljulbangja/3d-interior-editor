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
  onSelect: (id: string) => void;
  onDragStart?: (id: string, e: ThreeEvent<PointerEvent>) => void;
}> = React.memo(({ item, ceilingHeightMm, selected, hasConflict, onSelect, onDragStart }) => {
  const w = item.dimensionsMm.width * MM_TO_M;
  const d = item.dimensionsMm.depth * MM_TO_M;
  const h = item.dimensionsMm.height * MM_TO_M;
  const x = item.position.x * MM_TO_M;
  const z = item.position.y * MM_TO_M;
  const ceilM = ceilingHeightMm * MM_TO_M;
  const yElev = (item.position.z || 0) * MM_TO_M;
  const rotY = (-item.rotationDeg * Math.PI) / 180;
  const lightPower = item.lightIntensity ?? 1.4;
  const glowOpacity = Math.min(0.24, Math.max(0.04, 0.08 * lightPower));

  const matProps = getMaterialProps(item.material);
  const mainColor = hasConflict ? '#f87171' : selected ? '#38bdf8' : item.color;

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelect(item.id);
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
              <cylinderGeometry args={[w * 0.55, w * 0.55, h, 16]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.4} metalness={0.3} />
            </mesh>
            {/* 발광 LED 렌즈 */}
            <mesh position={[0, 0.005, 0]}>
              <cylinderGeometry args={[w * 0.42, w * 0.42, 0.015, 16]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
            {/* 은은한 빛 번짐(글로우 콘) — 실제 광원은 SmartLightRig가 클러스터 풀링으로 초고속 처리 */}
            <mesh position={[0, -0.35, 0]}>
              <coneGeometry args={[0.45, 0.7, 16, 1, true]} />
              <meshBasicMaterial
                color={item.color}
                transparent
                opacity={glowOpacity}
                depthWrite={false}
                side={2}
              />
            </mesh>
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
                opacity={glowOpacity}
                depthWrite={false}
              />
            </mesh>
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
              <cylinderGeometry args={[w * 0.22, w * 0.5, h * 0.9, 20]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
            </mesh>
            {/* 내부 전구 발광부 */}
            <mesh position={[0, h * 0.12, 0]}>
              <sphereGeometry args={[w * 0.22, 14, 10]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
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

      case 'sofa_modular_low': {
        // 카멜레온다·토고 스타일 3블록 퀼팅 로우 소파
        const blkW = w / 3 - 0.03;
        return (
          <group>
            {[-w / 3, 0, w / 3].map((bx, idx) => (
              <group key={idx} position={[bx, 0, 0]}>
                <mesh position={[0, h * 0.24, 0.04]}>
                  <boxGeometry args={[blkW, h * 0.44, d * 0.92]} />
                  <meshStandardMaterial color={mainColor} {...matProps} />
                </mesh>
                <mesh position={[0, h * 0.62, -d * 0.32]}>
                  <boxGeometry args={[blkW * 0.98, h * 0.56, d * 0.34]} />
                  <meshStandardMaterial color={mainColor} {...matProps} />
                </mesh>
                {/* 퀼팅 볼륨 쿠션 상단 */}
                <mesh position={[0, h * 0.48, 0.08]}>
                  <boxGeometry args={[blkW * 0.92, h * 0.08, d * 0.72]} />
                  <meshStandardMaterial color={mainColor} roughness={0.95} />
                </mesh>
              </group>
            ))}
          </group>
        );
      }

      case 'sofa_curved_boucle': {
        // 부클레 곡선 라운드 소파 (5분할 아치형 실루엣)
        const segs = 5;
        return (
          <group>
            {Array.from({ length: segs }).map((_, idx) => {
              const t = (idx / (segs - 1)) * 2 - 1; // -1 ~ 1
              const sx = t * (w * 0.4);
              const sz = Math.pow(t, 2) * (d * 0.22);
              const rot = -t * 0.32;
              return (
                <group key={idx} position={[sx, 0, sz]} rotation={[0, rot, 0]}>
                  <mesh position={[0, h * 0.28, 0]}>
                    <cylinderGeometry args={[w * 0.16, w * 0.16, h * 0.52, 16]} />
                    <meshStandardMaterial color={mainColor} roughness={0.96} />
                  </mesh>
                  <mesh position={[0, h * 0.58, -d * 0.24]}>
                    <cylinderGeometry args={[w * 0.14, w * 0.15, h * 0.68, 16]} />
                    <meshStandardMaterial color={mainColor} roughness={0.96} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      }

      case 'sofa_swing_fabric': {
        // 에싸·자코모 스타일 와이드 스윙형 모듈 패브릭 소파
        return (
          <group>
            {/* 슬림 하부 프레임 + 다리 */}
            <mesh position={[0, h * 0.12, 0]}>
              <boxGeometry args={[w * 0.96, h * 0.14, d * 0.9]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* 깊은 와이드 좌방석 */}
            <mesh position={[0, h * 0.34, 0.04]}>
              <boxGeometry args={[w, h * 0.32, d * 0.94]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 3분할 스윙 등받이 쿠션 */}
            {[-w * 0.31, 0, w * 0.31].map((bx, idx) => (
              <mesh key={idx} position={[bx, h * 0.7, -d * 0.32]}>
                <boxGeometry args={[w * 0.3, h * 0.46, d * 0.24]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            ))}
            {/* 양쪽 낮은 팔걸이 */}
            <mesh position={[-w / 2 + 0.1, h * 0.44, 0]}>
              <boxGeometry args={[0.2, h * 0.44, d * 0.9]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[w / 2 - 0.1, h * 0.44, 0]}>
              <boxGeometry args={[0.2, h * 0.44, d * 0.9]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );
      }

      case 'lounge_chair_ottoman':
        // 임스 스타일 라운지 체어 & 오토만
        return (
          <group>
            {/* 본체 의자 (뒤쪽) */}
            <group position={[0, 0, -d * 0.18]}>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.04, 0.28, 0.22, 10]} />
                <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.25} />
              </mesh>
              {/* 곡목 쉘 */}
              <mesh position={[0, h * 0.35, 0]} rotation={[-0.2, 0, 0]}>
                <boxGeometry args={[w * 0.92, 0.08, d * 0.44]} />
                <meshStandardMaterial color="#7c5333" roughness={0.6} />
              </mesh>
              <mesh position={[0, h * 0.68, -d * 0.2]} rotation={[-0.35, 0, 0]}>
                <boxGeometry args={[w * 0.88, h * 0.56, 0.08]} />
                <meshStandardMaterial color="#7c5333" roughness={0.6} />
              </mesh>
              {/* 가죽 쿠션 */}
              <mesh position={[0, h * 0.42, 0.02]} rotation={[-0.18, 0, 0]}>
                <boxGeometry args={[w * 0.82, 0.12, d * 0.4]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
              <mesh position={[0, h * 0.68, -d * 0.15]} rotation={[-0.35, 0, 0]}>
                <boxGeometry args={[w * 0.78, h * 0.5, 0.1]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            </group>
            {/* 앞쪽 오토만 발받침 */}
            <group position={[0, 0, d * 0.32]}>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.035, 0.2, 0.22, 10]} />
                <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.26, 0]}>
                <boxGeometry args={[w * 0.72, 0.06, d * 0.26]} />
                <meshStandardMaterial color="#7c5333" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <boxGeometry args={[w * 0.68, 0.11, d * 0.24]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            </group>
          </group>
        );

      case 'accent_chair_boucle':
        return (
          <group>
            <mesh position={[0, h * 0.26, 0]}>
              <cylinderGeometry args={[w * 0.46, w * 0.42, h * 0.48, 22]} />
              <meshStandardMaterial color={mainColor} roughness={0.96} />
            </mesh>
            <mesh position={[0, h * 0.62, -d * 0.2]}>
              <cylinderGeometry args={[w * 0.44, w * 0.46, h * 0.56, 22, 1, false, -Math.PI * 0.65, Math.PI * 1.3]} />
              <meshStandardMaterial color={mainColor} roughness={0.96} side={2} />
            </mesh>
          </group>
        );

      case 'bed_hotel_wide': {
        // 5성급 호텔식 와이드 패브릭 헤드보드 + 양쪽 협탁 일체형 + 간접 LED
        const matW = w * 0.64;
        return (
          <group>
            {/* 와이드 헤드보드 패널 */}
            <mesh position={[0, h * 0.5, -d / 2 + 0.07]}>
              <boxGeometry args={[w, h, 0.14]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 헤드보드 상단 따뜻한 간접 LED 라인 */}
            <mesh position={[0, h - 0.02, -d / 2 + 0.02]}>
              <boxGeometry args={[w * 0.96, 0.025, 0.04]} />
              <meshBasicMaterial color="#ffe0a6" />
            </mesh>
            {/* 양쪽 플로팅 협탁 */}
            {[-w * 0.41, w * 0.41].map((nx, idx) => (
              <mesh key={idx} position={[nx, h * 0.32, -d / 2 + 0.3]}>
                <boxGeometry args={[w * 0.16, 0.16, 0.42]} />
                <meshStandardMaterial color="#8c6849" roughness={0.65} />
              </mesh>
            ))}
            {/* 침대 하부 프레임 & 호텔 매트리스 */}
            <mesh position={[0, h * 0.15, 0.06]}>
              <boxGeometry args={[matW + 0.08, h * 0.28, d * 0.92]} />
              <meshStandardMaterial color="#7a6858" roughness={0.75} />
            </mesh>
            <mesh position={[0, h * 0.36, 0.06]}>
              <boxGeometry args={[matW, h * 0.22, d * 0.88]} />
              <meshStandardMaterial color="#faf8f5" roughness={0.9} />
            </mesh>
            {/* 베개 2개 */}
            {[-matW * 0.23, matW * 0.23].map((px, idx) => (
              <mesh key={idx} position={[px, h * 0.5, -d * 0.3]}>
                <boxGeometry args={[matW * 0.36, 0.14, d * 0.17]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'bed_platform_wood':
        // 저상형 원목 평상 침대
        return (
          <group>
            {/* 넓은 원목 평상 데크 */}
            <mesh position={[0, 0.11, 0]}>
              <boxGeometry args={[w, 0.22, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 낮은 원목 헤드보드 */}
            <mesh position={[0, h * 0.52, -d / 2 + 0.05]}>
              <boxGeometry args={[w, h * 0.88, 0.08]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 안쪽 저상형 매트리스 */}
            <mesh position={[0, 0.32, 0.02]}>
              <boxGeometry args={[w * 0.82, 0.22, d * 0.86]} />
              <meshStandardMaterial color="#f5f1ea" roughness={0.92} />
            </mesh>
            {/* 베개 2개 */}
            {[-w * 0.2, w * 0.2].map((px, idx) => (
              <mesh key={idx} position={[px, 0.47, -d * 0.3]}>
                <boxGeometry args={[w * 0.28, 0.11, d * 0.15]} />
                <meshStandardMaterial color="#ffffff" roughness={0.92} />
              </mesh>
            ))}
          </group>
        );

      case 'bed_bunk':
        // 원목 2층 침대
        return (
          <group>
            {/* 4개 기둥 */}
            {[
              [-w / 2 + 0.04, -d / 2 + 0.04],
              [w / 2 - 0.04, -d / 2 + 0.04],
              [-w / 2 + 0.04, d / 2 - 0.04],
              [w / 2 - 0.04, d / 2 - 0.04],
            ].map(([px, pz], i) => (
              <mesh key={i} position={[px, h / 2, pz]}>
                <boxGeometry args={[0.07, h, 0.07]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            ))}
            {/* 1층 & 2층 프레임 + 매트리스 */}
            {[h * 0.18, h * 0.68].map((ly, idx) => (
              <group key={idx} position={[0, ly, 0]}>
                <mesh>
                  <boxGeometry args={[w - 0.04, 0.12, d - 0.04]} />
                  <meshStandardMaterial color={mainColor} {...matProps} />
                </mesh>
                <mesh position={[0, 0.14, 0]}>
                  <boxGeometry args={[w - 0.1, 0.18, d - 0.12]} />
                  <meshStandardMaterial color="#f5f1ea" roughness={0.9} />
                </mesh>
              </group>
            ))}
            {/* 2층 안전가드 */}
            <mesh position={[w / 2 - 0.03, h * 0.88, -d * 0.12]}>
              <boxGeometry args={[0.04, 0.26, d * 0.68]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            <mesh position={[-w / 2 + 0.03, h * 0.88, 0]}>
              <boxGeometry args={[0.04, 0.26, d * 0.94]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
          </group>
        );

      case 'daybed_minimal':
        return (
          <group>
            {/* 슬림 메탈/우드 다리 4개 */}
            {[
              [-w * 0.44, -d * 0.4],
              [w * 0.44, -d * 0.4],
              [-w * 0.44, d * 0.4],
              [w * 0.44, d * 0.4],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, h * 0.18, lz]}>
                <cylinderGeometry args={[0.02, 0.02, h * 0.36, 10]} />
                <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
              </mesh>
            ))}
            {/* 매트리스 시트 */}
            <mesh position={[0, h * 0.48, 0]}>
              <boxGeometry args={[w, h * 0.3, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {/* 원통 볼스터 쿠션 */}
            <mesh position={[-w * 0.4, h * 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.12, d * 0.88, 16]} />
              <meshStandardMaterial color="#f8f5f0" roughness={0.9} />
            </mesh>
          </group>
        );

      case 'dining_oval_ceramic':
        // 타원형 세라믹 식탁 (6인용) + 조형적 원기둥 다리
        return (
          <group>
            <mesh position={[0, h - 0.025, 0]} scale={[1, 1, d / Math.max(0.1, w)]}>
              <cylinderGeometry args={[w / 2, w / 2, 0.05, 32]} />
              <meshStandardMaterial color={mainColor} roughness={0.32} />
            </mesh>
            {[-w * 0.26, w * 0.26].map((lx, i) => (
              <mesh key={i} position={[lx, (h - 0.05) / 2, 0]}>
                <cylinderGeometry args={[0.14, 0.16, h - 0.05, 18]} />
                <meshStandardMaterial color="#8c6b4d" roughness={0.65} />
              </mesh>
            ))}
            {[-w * 0.3, 0, w * 0.3].map((cx, i) => (
              <React.Fragment key={i}>
                <mesh position={[cx, 0.23, -d / 2 - 0.2]}>
                  <cylinderGeometry args={[0.2, 0.18, 0.46, 14]} />
                  <meshStandardMaterial color="#d8c3a5" roughness={0.75} />
                </mesh>
                <mesh position={[cx, 0.23, d / 2 + 0.2]}>
                  <cylinderGeometry args={[0.2, 0.18, 0.46, 14]} />
                  <meshStandardMaterial color="#d8c3a5" roughness={0.75} />
                </mesh>
              </React.Fragment>
            ))}
          </group>
        );

      case 'dining_round_marble':
        // 튤립형 원형 대리석 테이블
        return (
          <group>
            <mesh position={[0, h - 0.02, 0]}>
              <cylinderGeometry args={[w / 2, w / 2, 0.04, 32]} />
              <meshStandardMaterial color={mainColor} roughness={0.22} />
            </mesh>
            <mesh position={[0, (h - 0.04) / 2, 0]}>
              <cylinderGeometry args={[0.08, 0.26, h - 0.04, 20]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
            {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((ang, i) => (
              <mesh
                key={i}
                position={[Math.cos(ang) * (w / 2 + 0.2), 0.23, Math.sin(ang) * (w / 2 + 0.2)]}
              >
                <cylinderGeometry args={[0.2, 0.18, 0.46, 14]} />
                <meshStandardMaterial color="#e7dfd3" roughness={0.8} />
              </mesh>
            ))}
          </group>
        );

      case 'coffee_table_round_wood':
        return (
          <group>
            <mesh position={[0, h - 0.025, 0]}>
              <cylinderGeometry args={[w / 2, w / 2 - 0.02, 0.05, 28]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
              <mesh
                key={i}
                position={[Math.cos(ang) * (w * 0.28), (h - 0.05) / 2, Math.sin(ang) * (w * 0.28)]}
              >
                <cylinderGeometry args={[0.045, 0.035, h - 0.05, 12]} />
                <meshStandardMaterial color={mainColor} {...matProps} />
              </mesh>
            ))}
          </group>
        );

      case 'sideboard_midcentury':
        return (
          <group>
            <mesh position={[0, h * 0.62, 0]}>
              <boxGeometry args={[w, h * 0.72, d]} />
              <meshStandardMaterial color={mainColor} {...matProps} />
            </mesh>
            {[
              [-w * 0.42, -d * 0.36],
              [w * 0.42, -d * 0.36],
              [-w * 0.42, d * 0.36],
              [w * 0.42, d * 0.36],
            ].map(([lx, lz], i) => (
              <mesh key={i} position={[lx, h * 0.14, lz]}>
                <cylinderGeometry args={[0.024, 0.016, h * 0.28, 10]} />
                <meshStandardMaterial color="#5e3e25" roughness={0.65} />
              </mesh>
            ))}
          </group>
        );

      case 'pendant_ph5': {
        // 루이스폴센 PH5 스타일 3단 레이어드 갓 펜던트
        const wireLen = Math.max(0.1, ceilM - (yElev + h));
        return (
          <group>
            <mesh position={[0, h + wireLen / 2, 0]}>
              <cylinderGeometry args={[0.007, 0.007, wireLen, 8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
            </mesh>
            {/* 상단 메인 넓은 갓 */}
            <mesh position={[0, h * 0.65, 0]}>
              <cylinderGeometry args={[w * 0.18, w * 0.5, h * 0.42, 24]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.2} />
            </mesh>
            {/* 중단 반사 갓 */}
            <mesh position={[0, h * 0.38, 0]}>
              <cylinderGeometry args={[w * 0.34, w * 0.24, h * 0.24, 24]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.2} />
            </mesh>
            {/* 하단 발광 디퓨저 */}
            <mesh position={[0, h * 0.16, 0]}>
              <cylinderGeometry args={[w * 0.18, w * 0.14, h * 0.18, 20]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
          </group>
        );
      }

      case 'floor_lamp_arco':
        // 아르코 아치형 플로어 스탠드
        return (
          <group>
            {/* 대리석 직육면체 베이스 */}
            <mesh position={[0, 0.27, -d * 0.42]}>
              <boxGeometry args={[0.24, 0.54, 0.24]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.25} />
            </mesh>
            {/* 수직 + 아치형 스틸 암 */}
            <mesh position={[0, h * 0.55, -d * 0.42]}>
              <cylinderGeometry args={[0.014, 0.018, h * 0.8, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, h * 0.94, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.014, d * 0.84, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* 앞쪽 매달린 반구형 돔 갓 + 발광부 */}
            <mesh position={[0, h * 0.84, d * 0.4]}>
              <sphereGeometry args={[0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} side={2} />
            </mesh>
            <mesh position={[0, h * 0.78, d * 0.4]}>
              <sphereGeometry args={[0.09, 14, 10]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
          </group>
        );

      case 'table_lamp_mushroom':
        // 버섯 디자인 테이블 램프
        return (
          <group>
            <mesh position={[0, h * 0.35, 0]}>
              <cylinderGeometry args={[w * 0.16, w * 0.24, h * 0.68, 18]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
            <mesh position={[0, h * 0.68, 0]}>
              <sphereGeometry args={[w * 0.48, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshBasicMaterial color={item.color} />
            </mesh>
          </group>
        );

      case 'arch_full_mirror':
        // 대형 아치형 전신 거울 (실시간 광학 반사!)
        return (
          <group>
            {/* 골드/우드 아치 프레임 */}
            <mesh position={[0, h * 0.42, 0]}>
              <boxGeometry args={[w, h * 0.84, d]} />
              <meshStandardMaterial color={mainColor} metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, h * 0.84, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[w / 2, w / 2, d, 24]} />
              <meshStandardMaterial color={mainColor} metalness={0.6} roughness={0.3} />
            </mesh>
            <RealMirrorPlane
              width={Math.max(0.15, w - 0.06)}
              height={Math.max(0.3, h * 0.86)}
              position={[0, h * 0.48, d / 2 + 0.008]}
            />
          </group>
        );

      case 'fireplace_electric':
        // 매립형 모던 벽난로 콘솔
        return (
          <group>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={mainColor} roughness={0.45} />
            </mesh>
            {/* 어두운 화구 */}
            <mesh position={[0, h * 0.46, d / 2 + 0.005]}>
              <boxGeometry args={[w * 0.68, h * 0.34, 0.02]} />
              <meshStandardMaterial color="#0f172a" roughness={0.2} />
            </mesh>
            {/* 따뜻한 불꽃 발광 라인 */}
            <mesh position={[0, h * 0.4, d / 2 + 0.018]}>
              <boxGeometry args={[w * 0.58, h * 0.14, 0.01]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
          </group>
        );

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
          onDragStart(item.id, e);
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
});
