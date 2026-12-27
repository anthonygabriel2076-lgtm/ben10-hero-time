/**
 * BEN 10 - HERO TIME! — RENDERIZADOR PIXEL-ART DOS DRONES DE VILGAX & ESCUDOS HOLOGRÁFICOS (60 FPS)
 * - Drones renderizados em Pixel Art autêntico (assets/sprites/vilgax-drones-atlas.png),
 *   combinando perfeitamente com o Boss, o Chama e o Ben 10 (5 variantes × 2 quadros animados!).
 * - Escudos holográficos em colmeia pré-renderizados em offscreen canvas (ZERO shadowBlur por frame!)
 *   garantindo altíssima taxa de quadros no celular e visual cristalino!
 */

import { DRONE_ATLAS } from '../data/spriteAtlas.js';

export const DRONE_VARIANTS = ['standard', 'blade', 'drill', 'cannon', 'pincer'];

// Auto-carrega o atlas Pixel Art dos Drones (fallback caso não seja passado pelo motor)
let defaultDroneImg = null;
function getDroneAtlasImage(providedImg) {
  if (providedImg && providedImg.complete && providedImg.naturalWidth > 0) {
    return providedImg;
  }
  if (!defaultDroneImg && typeof Image !== 'undefined') {
    defaultDroneImg = new Image();
    defaultDroneImg.src = 'assets/sprites/vilgax-drones-atlas.png';
  }
  return defaultDroneImg && defaultDroneImg.complete && defaultDroneImg.naturalWidth > 0 ? defaultDroneImg : null;
}

/* ============================================================================
   CACHE OFFSCREEN DE ESCUDOS HOLOGRÁFICOS EM COLMEIA (ZERO shadowBlur EM TEMPO REAL!)
   ============================================================================ */
const SHIELD_SPRITE_CACHE = {
  cyan: null,
  cyanFlash: null,
  gold: null,
  goldFlash: null
};

function bakeHoneycombShieldSprite(palette, isFlash) {
  const size = 180;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');

  // 1) Halo atmosférico externo suave (pré-calculado 1 única vez!)
  const halo = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.36);
  halo.addColorStop(0, isFlash ? palette.haloFlash : palette.haloInner);
  halo.addColorStop(0.62, palette.haloMid);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = halo;
  g.beginPath();
  g.arc(cx, cy, r * 1.36, 0, Math.PI * 2);
  g.fill();

  // 2) Esfera Fresnel cristalina (centro limpo + borda luminosa)
  const dome = g.createRadialGradient(cx - r * 0.22, cy - r * 0.22, r * 0.08, cx, cy, r);
  dome.addColorStop(0, isFlash ? 'rgba(255, 255, 255, 0.52)' : palette.domeCenter);
  dome.addColorStop(0.56, isFlash ? palette.domeMidFlash : palette.domeMid);
  dome.addColorStop(0.86, isFlash ? palette.domeEdgeFlash : palette.domeEdge);
  dome.addColorStop(1, isFlash ? 'rgba(255, 255, 255, 0.98)' : palette.domeRim);
  g.fillStyle = dome;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();

  // 3) Malha hexagonal colmeia recortada dentro do domo (pré-renderizada!)
  g.save();
  g.beginPath();
  g.arc(cx, cy, r - 2, 0, Math.PI * 2);
  g.clip();

  const cellR = 14;
  const dx = cellR * 1.5;
  const dy = cellR * Math.sqrt(3);
  g.strokeStyle = isFlash ? 'rgba(255, 255, 255, 0.62)' : palette.mesh;
  g.lineWidth = 1.6;
  g.beginPath();
  for (let gx = -r - dx; gx <= r + dx; gx += dx) {
    const col = Math.round(gx / dx);
    const yOff = (col & 1) ? dy * 0.5 : 0;
    for (let gy = -r - dy; gy <= r + dy; gy += dy) {
      const hx = cx + gx;
      const hy = cy + gy + yOff;
      if (Math.hypot(hx - cx, hy - cy) > r + cellR) continue;
      for (let k = 0; k < 6; k += 1) {
        const a = (k * Math.PI) / 3;
        const px = hx + Math.cos(a) * cellR;
        const py = hy + Math.sin(a) * cellR;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    }
  }
  g.stroke();

  // Reflexo curvo vítreo/especular no topo esquerdo
  const glint = g.createLinearGradient(cx - r * 0.72, cy - r * 0.76, cx, cy);
  glint.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
  glint.addColorStop(0.55, palette.glintMid);
  glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = glint;
  g.beginPath();
  g.ellipse(cx - r * 0.3, cy - r * 0.38, r * 0.44, r * 0.2, -0.56, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // 4) Borda esférica brilhante (halo de traço duplo sem shadowBlur!)
  g.strokeStyle = isFlash ? 'rgba(255, 255, 255, 0.55)' : palette.rimGlow;
  g.lineWidth = 7;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = isFlash ? '#ffffff' : palette.rimCore;
  g.lineWidth = isFlash ? 3.8 : 2.8;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();

  return c;
}

function getShieldSprite(kind, flash) {
  const key = flash ? `${kind}Flash` : kind;
  if (SHIELD_SPRITE_CACHE[key]) return SHIELD_SPRITE_CACHE[key];

  const palette =
    kind === 'gold'
      ? {
          haloFlash: 'rgba(255, 255, 225, 0.62)',
          haloInner: 'rgba(255, 204, 42, 0.36)',
          haloMid: 'rgba(255, 118, 0, 0.16)',
          domeCenter: 'rgba(255, 238, 150, 0.06)',
          domeMid: 'rgba(255, 165, 18, 0.18)',
          domeMidFlash: 'rgba(255, 220, 90, 0.46)',
          domeEdge: 'rgba(255, 204, 42, 0.48)',
          domeEdgeFlash: 'rgba(255, 246, 180, 0.82)',
          domeRim: 'rgba(255, 244, 175, 0.94)',
          mesh: 'rgba(255, 226, 108, 0.38)',
          glintMid: 'rgba(255, 226, 130, 0.2)',
          rimGlow: 'rgba(255, 178, 18, 0.44)',
          rimCore: '#ffe570'
        }
      : {
          haloFlash: 'rgba(225, 255, 255, 0.58)',
          haloInner: 'rgba(40, 226, 255, 0.3)',
          haloMid: 'rgba(0, 145, 255, 0.14)',
          domeCenter: 'rgba(165, 252, 255, 0.06)',
          domeMid: 'rgba(24, 198, 255, 0.14)',
          domeMidFlash: 'rgba(150, 248, 255, 0.4)',
          domeEdge: 'rgba(56, 232, 255, 0.44)',
          domeEdgeFlash: 'rgba(210, 255, 255, 0.78)',
          domeRim: 'rgba(182, 252, 255, 0.9)',
          mesh: 'rgba(132, 248, 255, 0.36)',
          glintMid: 'rgba(180, 250, 255, 0.18)',
          rimGlow: 'rgba(40, 220, 255, 0.42)',
          rimCore: '#96faff'
        };

  SHIELD_SPRITE_CACHE[key] = bakeHoneycombShieldSprite(palette, flash);
  return SHIELD_SPRITE_CACHE[key];
}

/* ============================================================================
   RENDERIZAÇÃO DOS DRONES DE VILGAX EM PIXEL ART (1 drawImage POR DRONE!)
   ============================================================================ */
export function drawVilgaxDrone(ctx, e, time, targetPos, providedImg) {
  const variant = e.variant || 'standard';
  const scale = e.scale || 1;
  const hit = e.hitFlash > 0;
  const img = getDroneAtlasImage(providedImg);

  // Linha de mira vermelha telegrafada antes do disparo
  if (e.telegraph > 0 && targetPos) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 42, 62, ${0.38 + Math.sin(time * 36) * 0.32})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(e.x + (e.facing === -1 ? -16 : 16) * scale, e.y);
    ctx.lineTo(targetPos.x, targetPos.y);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));

  // Os sprites do atlas olham para a ESQUERDA por padrão (espelha quando facing === 1)
  const flipX = e.facing === 1 ? -1 : 1;
  const tilt = Math.sin(time * 5.2 + (e.phase || 0)) * 0.05;
  ctx.rotate(tilt);
  ctx.scale(flipX, 1);

  if (img) {
    const frames = DRONE_ATLAS[variant] || DRONE_ATLAS.standard;
    const fIdx = Math.floor(time * 7.5 + (e.phase || 0)) % frames.length;
    const fr = frames[fIdx];
    // Escala Pixel-Art idêntica à do Chama e do Boss (~1.68x nearest-neighbor!)
    const pxScale = 1.66 * scale;
    const dw = Math.round(fr.w * pxScale);
    const dh = Math.round(fr.h * pxScale);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, fr.x, fr.y, fr.w, fr.h, -dw * 0.5, -dh * 0.5, dw, dh);

    // Hit flash ultrarrápido sem ctx.filter!
    if (hit) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.78;
      ctx.drawImage(img, fr.x, fr.y, fr.w, fr.h, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.drawImage(img, fr.x, fr.y, fr.w, fr.h, -dw * 0.5, -dh * 0.5, dw, dh);
    }
  } else {
    // Fallback minimalista caso a imagem ainda esteja carregando no primeiro milissegundo
    ctx.fillStyle = hit ? '#ffffff' : '#8e3238';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Escudo Térmico Holográfico (Jato de Fogo) OU Escudo Cinético Dourado (Dash Explosivo no Voo!)
  if (e.jetOnly && !e.isOrbiting) {
    drawThermalShield(ctx, e, time, scale);
  } else if (e.dashOnly && !e.isOrbiting) {
    drawDashShield(ctx, e, time, scale);
  }

  // Mini barra de HP acima do drone quando ferido
  if (e.hp < e.maxHp && !e.isOrbiting) {
    const bw = 42 * scale;
    const bx = Math.round(e.x - bw * 0.5);
    const by = Math.round(e.y - (e.jetOnly || e.dashOnly ? 46 : 32) * scale);
    ctx.fillStyle = '#060708';
    ctx.fillRect(bx, by, bw, 6);
    ctx.fillStyle = e.jetOnly ? '#4df3ff' : e.dashOnly ? '#ffcf24' : '#ff4800';
    ctx.fillRect(bx + 1, by + 1, (bw - 2) * Math.max(0, e.hp / e.maxHp), 4);
  }
}

/**
 * Escudo de Energia Holográfico Ciano (Drones de Jato na Parte 1 & Boss Final)
 * Ultra-otimizado: blit único de sprite offscreen em colmeia + arcos orbitais + rachaduras do Boss!
 */
export function drawThermalShield(ctx, e, time, scale) {
  const flash = e.shieldFlash > 0;
  const r = 36 * scale;
  const pulse = 1 + Math.sin(time * 6.5) * 0.024;
  const rr = r * pulse;
  const sprite = getShieldSprite('cyan', flash);
  const drawSize = rr * (180 / 64);

  ctx.save();
  ctx.translate(e.x, e.y + 3);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);

  // Arcos orbitais leves girando ao redor da esfera (sem shadowBlur!)
  const rotA = time * 1.95;
  const rotB = -time * 1.35;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, 2.1 * Math.min(1.4, scale));
  for (let i = 0; i < 2; i += 1) {
    const start = rotA + i * Math.PI;
    ctx.beginPath();
    ctx.arc(0, 0, rr + 2.5, start, start + 0.82);
    ctx.stroke();

    const tipX = Math.cos(start + 0.82) * (rr + 2.5);
    const tipY = Math.sin(start + 0.82) * (rr + 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(116, 246, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, rr * 0.86, rotB, rotB + 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, rr * 0.86, rotB + Math.PI, rotB + Math.PI + 1.45);
  ctx.stroke();

  // Rachaduras elétricas cristalinas conforme o escudo do Boss vai quebrando no Jato!
  if (e.shieldMaxHp && e.shieldHp !== undefined) {
    const ratio = Math.max(0, e.shieldHp / e.shieldMaxHp);
    if (ratio < 0.82) {
      const cracks = ratio < 0.38 ? 7 : 3;
      ctx.strokeStyle = ratio < 0.38 ? '#ffffff' : '#c8fcff';
      ctx.lineWidth = ratio < 0.38 ? 2.8 : 2.0;
      for (let c = 0; c < cracks; c += 1) {
        const ang = (c / cracks) * Math.PI * 2 + 0.35;
        const j1 = Math.sin(time * 24 + c * 3) * 0.08;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rr * 0.14, Math.sin(ang) * rr * 0.14);
        ctx.lineTo(Math.cos(ang + 0.18 + j1) * rr * 0.48, Math.sin(ang + 0.18 + j1) * rr * 0.48);
        ctx.lineTo(Math.cos(ang - 0.14) * rr * 0.78, Math.sin(ang - 0.14) * rr * 0.78);
        ctx.lineTo(Math.cos(ang + 0.06) * rr * 0.96, Math.sin(ang + 0.06) * rr * 0.96);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Escudo Cinético Dourado-Âmbar (Drones Aéreos da Parte 2 que SÓ morrem com o DASH EXPLOSIVO!)
 */
export function drawDashShield(ctx, e, time, scale) {
  const flash = e.shieldFlash > 0;
  const r = 36 * scale;
  const pulse = 1 + Math.sin(time * 8.2) * 0.028;
  const rr = r * pulse;
  const sprite = getShieldSprite('gold', flash);
  const drawSize = rr * (180 / 64);

  ctx.save();
  ctx.translate(e.x, e.y + 2);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);

  const rot = time * 2.5;
  ctx.strokeStyle = '#fff9d6';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i += 1) {
    const start = rot + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, rr + 3, start, start + 0.6);
    ctx.stroke();
  }

  // Chevrons cinéticos pulsantes (`>>`) na lateral frontal indicando quebra por DASH!
  const chevShift = Math.sin(time * 9) * 3;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let c = 0; c < 2; c += 1) {
    const cx = -rr - 7 + c * 6 + chevShift;
    ctx.globalAlpha = c === 0 ? 0.68 : 0.98;
    ctx.beginPath();
    ctx.moveTo(cx - 4, -7);
    ctx.lineTo(cx + 3, 0);
    ctx.lineTo(cx - 4, 7);
    ctx.stroke();
  }

  ctx.restore();
}
