import * as THREE from 'three';
import { getFloorMaterial } from '../data/materialCatalog';

const floorTextureCache = new Map<string, THREE.CanvasTexture>();

/**
 * 외부 이미지 파일 없이 브라우저 Canvas로 깔끔한 바닥재 패턴 텍스처 생성
 * (포세린 타일 줄눈, 강마루 판재, 헤링본 지그재그, 대리석 마블 등)
 */
export function getFloorTexture(materialId: string): THREE.CanvasTexture {
  const cached = floorTextureCache.get(materialId);
  if (cached) return cached;

  const mat = getFloorMaterial(materialId);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = mat.baseColor;
    ctx.fillRect(0, 0, size, size);

    if (mat.pattern === 'tile' || mat.pattern === 'small_tile') {
      const cells = mat.pattern === 'small_tile' ? 4 : 2;
      const step = size / cells;
      ctx.strokeStyle = mat.accentColor;
      ctx.lineWidth = mat.pattern === 'small_tile' ? 3 : 2.5;
      for (let i = 0; i <= cells; i++) {
        const p = i * step;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
      // 은은한 타일 톤 차이
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, 0, step, step);
      ctx.fillStyle = 'rgba(0,0,0,0.03)';
      ctx.fillRect(step, step, step, step);
    } else if (mat.pattern === 'plank') {
      const rows = 6;
      const rowH = size / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        // 판재별 미묘한 밝기 차이
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(0, y, size, rowH);

        // 가로 이음선
        ctx.strokeStyle = mat.accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();

        // 엇갈린 세로 판재 이음선
        const seamX = ((r * 97 + 40) % (size - 40)) + 20;
        ctx.beginPath();
        ctx.moveTo(seamX, y);
        ctx.lineTo(seamX, y + rowH);
        ctx.stroke();

        // 부드러운 나뭇결 선
        ctx.strokeStyle = 'rgba(0,0,0,0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y + rowH * 0.4);
        ctx.bezierCurveTo(size * 0.3, y + rowH * 0.25, size * 0.7, y + rowH * 0.6, size, y + rowH * 0.4);
        ctx.stroke();
      }
    } else if (mat.pattern === 'herringbone') {
      const step = 32;
      ctx.strokeStyle = mat.accentColor;
      ctx.lineWidth = 1.5;
      for (let y = -size; y < size * 2; y += step) {
        for (let x = -size; x < size * 2; x += step * 2) {
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step, y + step);
          ctx.lineTo(x + step, y + step * 1.5);
          ctx.lineTo(x, y + step * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(0,0,0,0.05)';
          ctx.beginPath();
          ctx.moveTo(x + step, y + step);
          ctx.lineTo(x + step * 2, y);
          ctx.lineTo(x + step * 2, y + step * 0.5);
          ctx.lineTo(x + step, y + step * 1.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (mat.pattern === 'marble') {
      // 은은한 대리석 마블링 결
      ctx.strokeStyle = mat.accentColor;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(0, i * 45);
        ctx.bezierCurveTo(85, i * 45 + 24, 170, i * 45 - 18, size, i * 45 + 12);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, size, size);
    } else if (mat.pattern === 'terrazzo') {
      // 테라조 천연 돌조각 스페클 패턴 + 타일 줄눈
      const chipColors = ['#a89f91', '#6b7280', '#c4a484', '#475569', '#d6cfc4'];
      for (let i = 0; i < 95; i++) {
        const cx = ((i * 73 + 19) % (size - 16)) + 8;
        const cy = ((i * 137 + 31) % (size - 16)) + 8;
        const r = 2.5 + (i % 5) * 1.4;
        ctx.fillStyle = chipColors[i % chipColors.length];
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r * 0.4);
        ctx.lineTo(cx + r * 0.6, cy - r);
        ctx.lineTo(cx + r, cy + r * 0.5);
        ctx.lineTo(cx - r * 0.4, cy + r);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, size, size);
    } else if (mat.pattern === 'wood_tile') {
      // 베란다용 쪽마루 우드 타일 (선명한 타일 줄눈 + 나뭇결)
      const rows = 4;
      const rowH = size / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, size, rowH);
        ctx.strokeStyle = mat.accentColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();

        const seamX = r % 2 === 0 ? size * 0.5 : size * 0.25;
        ctx.beginPath();
        ctx.moveTo(seamX, y);
        ctx.lineTo(seamX, y + rowH);
        ctx.stroke();
      }
    } else if (mat.pattern === 'hexagon') {
      // 육각 헥사곤 타일 패턴
      const r = 26;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      ctx.strokeStyle = mat.accentColor;
      ctx.lineWidth = 2;
      for (let col = -1; col < size / dx + 2; col++) {
        for (let row = -1; row < size / dy + 2; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 !== 0 ? dy / 2 : 0);
          ctx.fillStyle =
            (col + row) % 3 === 0
              ? 'rgba(255,255,255,0.08)'
              : (col + row) % 3 === 1
                ? 'rgba(0,0,0,0.05)'
                : 'transparent';
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k;
            const px = cx + r * Math.cos(ang);
            const py = cy + r * Math.sin(ang);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(mat.repeatScale, mat.repeatScale);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  floorTextureCache.set(materialId, texture);
  return texture;
}
