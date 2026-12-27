import * as THREE from 'three';
import { ChessTheme } from '../../types/chess';

export function createSquareTexture(
  baseHex: string,
  textureType: ChessTheme['board3D']['textureType'],
  isLight: boolean
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (textureType === 'wood') {
    ctx.globalAlpha = isLight ? 0.14 : 0.18;
    for (let i = 0; i < 65; i++) {
      const y = (i / 65) * size;
      ctx.strokeStyle = i % 2 === 0 ? '#000000' : '#ffffff';
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 24) {
        const wave = Math.sin(x * 0.03 + i * 0.4) * 4 + (Math.random() - 0.5) * 1.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  } else if (textureType === 'marble') {
    ctx.globalAlpha = isLight ? 0.12 : 0.2;
    for (let v = 0; v < 10; v++) {
      ctx.strokeStyle = isLight ? '#64748b' : '#cbd5e1';
      ctx.lineWidth = 0.8 + Math.random() * 2.2;
      ctx.beginPath();
      let x = Math.random() * size;
      let y = Math.random() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        x += (Math.random() - 0.4) * 32;
        y += (Math.random() - 0.4) * 32;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (textureType === 'cyber' || textureType === 'space') {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = textureType === 'cyber' ? '#22d3ee' : '#818cf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, size - 16, size - 16);
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1;
    for (let g = 32; g < size; g += 32) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
  } else if (textureType === 'ice') {
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1 + Math.random() * 1.5;
      ctx.beginPath();
      const x1 = Math.random() * size;
      const y1 = Math.random() * size;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + (Math.random() - 0.5) * 90, y1 + (Math.random() - 0.5) * 90);
      ctx.stroke();
    }
  } else if (textureType === 'fire') {
    ctx.globalAlpha = isLight ? 0.22 : 0.32;
    for (let i = 0; i < 20; i++) {
      const grad = ctx.createRadialGradient(
        Math.random() * size,
        Math.random() * size,
        2,
        Math.random() * size,
        Math.random() * size,
        42
      );
      grad.addColorStop(0, isLight ? '#ffba52' : '#ff4d00');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
  } else if (textureType === 'stone') {
    ctx.globalAlpha = 0.14;
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#000000' : '#ffffff';
      const s = 1 + Math.random() * 2.6;
      ctx.fillRect(Math.random() * size, Math.random() * size, s, s);
    }
  } else {
    // subtle brushed metal / royal sheen
    ctx.globalAlpha = 0.08;
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? '#ffffff' : '#000000';
      ctx.fillRect(0, y, size, 1);
    }
  }

  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createEnvironmentBackdropTexture(topHex: string, bottomHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
