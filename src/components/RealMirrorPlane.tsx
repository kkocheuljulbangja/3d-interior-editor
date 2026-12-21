import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

/**
 * Three.js Reflector 기반 진짜 실시간 광학 평면 거울
 * 카메라 각도에 따라 반대편 벽·창문·가구·조명이 실시간으로 정확히 반사됩니다.
 */
export const RealMirrorPlane: React.FC<{
  width: number;
  height: number;
  position?: [number, number, number];
  tint?: number;
}> = React.memo(({ width, height, position = [0, 0, 0], tint = 0xe8eff5 }) => {
  const reflector = useMemo(() => {
    const geo = new THREE.PlaneGeometry(Math.max(0.05, width), Math.max(0.05, height));
    const mirror = new Reflector(geo, {
      clipBias: 0.003,
      textureWidth: 384,
      textureHeight: 384,
      color: tint,
    });
    return mirror;
  }, [width, height, tint]);

  useEffect(() => {
    return () => {
      reflector.geometry.dispose();
      const rt = reflector.getRenderTarget();
      if (rt) rt.dispose();
      if (Array.isArray(reflector.material)) {
        reflector.material.forEach((m) => m.dispose());
      } else {
        reflector.material.dispose();
      }
    };
  }, [reflector]);

  return <primitive object={reflector} position={position} />;
});
