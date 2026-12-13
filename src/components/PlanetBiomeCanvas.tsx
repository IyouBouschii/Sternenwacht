import { useEffect, useRef } from 'react';
import type { PlanetSurfaceState, SurfaceTile } from '../game/types.ts';

interface PlanetBiomeCanvasProps {
  surface: PlanetSurfaceState;
  isHarvesting: boolean;
  harvestProgress: number; // 0..1
  flashTick: number; // inkrementiert bei erfolgreichem Abbau für Lichtblitz
}

interface BiomePalette {
  skyTop: string;
  skyMid: string;
  horizon: string;
  cloudColor: string;
  cloudAlpha: number;
  groundTop: string;
  groundBottom: string;
  mountainBack: string;
  mountainFront: string;
  accent: string;
  secondary: string;
  fogTint: string;
  particleColor: string;
  kind:
    | 'sturmmeer'
    | 'wueste'
    | 'gletscher'
    | 'korallen'
    | 'urwald'
    | 'maschine'
    | 'obsidian';
}

function getBiomePalette(biome: string): BiomePalette {
  if (biome.includes('Sturmmeer')) {
    return {
      skyTop: '#06111B',
      skyMid: '#0D293B',
      horizon: '#165369',
      cloudColor: '#0A202E',
      cloudAlpha: 0.72,
      groundTop: '#092634',
      groundBottom: '#04121B',
      mountainBack: '#0E3345',
      mountainFront: '#071F2C',
      accent: '#22D3EE',
      secondary: '#38BDF8',
      fogTint: 'rgba(8, 25, 38, 0.56)',
      particleColor: '#67E8F9',
      kind: 'sturmmeer',
    };
  }
  if (biome.includes('Aschewüste')) {
    return {
      skyTop: '#1A0808',
      skyMid: '#4A1811',
      horizon: '#A83B17',
      cloudColor: '#6B2114',
      cloudAlpha: 0.62,
      groundTop: '#3B1812',
      groundBottom: '#160907',
      mountainBack: '#521B11',
      mountainFront: '#2E0F0A',
      accent: '#FB923C',
      secondary: '#F87171',
      fogTint: 'rgba(42, 14, 10, 0.54)',
      particleColor: '#FDBA74',
      kind: 'wueste',
    };
  }
  if (biome.includes('Gletscher')) {
    return {
      skyTop: '#060F20',
      skyMid: '#0E294A',
      horizon: '#1E5B88',
      cloudColor: '#1B4970',
      cloudAlpha: 0.45,
      groundTop: '#102C45',
      groundBottom: '#071625',
      mountainBack: '#153F66',
      mountainFront: '#0B2742',
      accent: '#7DD3FC',
      secondary: '#34D399',
      fogTint: 'rgba(10, 28, 48, 0.52)',
      particleColor: '#E0F2FE',
      kind: 'gletscher',
    };
  }
  if (biome.includes('Korallenriff')) {
    return {
      skyTop: '#110722',
      skyMid: '#2D1154',
      horizon: '#6325B8',
      cloudColor: '#3D1773',
      cloudAlpha: 0.52,
      groundTop: '#22113E',
      groundBottom: '#0D061C',
      mountainBack: '#39186B',
      mountainFront: '#200C40',
      accent: '#C084FC',
      secondary: '#F472B6',
      fogTint: 'rgba(24, 10, 48, 0.54)',
      particleColor: '#E9D5FF',
      kind: 'korallen',
    };
  }
  if (biome.includes('Urwald')) {
    return {
      skyTop: '#041411',
      skyMid: '#0B332A',
      horizon: '#12614B',
      cloudColor: '#0E4235',
      cloudAlpha: 0.55,
      groundTop: '#0A2B22',
      groundBottom: '#041611',
      mountainBack: '#0F4537',
      mountainFront: '#082A21',
      accent: '#34D399',
      secondary: '#A3E635',
      fogTint: 'rgba(6, 30, 24, 0.55)',
      particleColor: '#6EE7B7',
      kind: 'urwald',
    };
  }
  if (biome.includes('Maschinenwelt')) {
    return {
      skyTop: '#0B0F1B',
      skyMid: '#1D2438',
      horizon: '#665023',
      cloudColor: '#2B3145',
      cloudAlpha: 0.52,
      groundTop: '#1A2030',
      groundBottom: '#0B0E17',
      mountainBack: '#262E42',
      mountainFront: '#161B29',
      accent: '#E2B659',
      secondary: '#7DD3FC',
      fogTint: 'rgba(14, 18, 30, 0.56)',
      particleColor: '#FDE68A',
      kind: 'maschine',
    };
  }
  return {
    skyTop: '#080A1D',
    skyMid: '#1C1D45',
    horizon: '#4538C9',
    cloudColor: '#282661',
    cloudAlpha: 0.52,
    groundTop: '#151732',
    groundBottom: '#080917',
    mountainBack: '#252454',
    mountainFront: '#151536',
    accent: '#818CF8',
    secondary: '#C084FC',
    fogTint: 'rgba(13, 14, 34, 0.55)',
    particleColor: '#C7D2FE',
    kind: 'obsidian',
  };
}

function hash2d(seed: number, x: number, y: number): number {
  let h = (seed ^ Math.imul(x + 11, 374761393) ^ Math.imul(y + 23, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const PARTICLE_COUNT = 42;
const LOGICAL_W = 1080;
const LOGICAL_H = 607;
const HORIZON_Y = 218;

function paintStaticTerrainLayer(
  offCtx: CanvasRenderingContext2D,
  surface: PlanetSurfaceState,
  palette: BiomePalette
) {
  offCtx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Planetenboden mit Biom-Farbstich
  const groundGrad = offCtx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
  groundGrad.addColorStop(0, palette.groundTop);
  groundGrad.addColorStop(1, palette.groundBottom);
  offCtx.fillStyle = groundGrad;
  offCtx.fillRect(0, HORIZON_Y, LOGICAL_W, LOGICAL_H - HORIZON_Y);

  // Horizont-Dunst
  const mist = offCtx.createLinearGradient(0, HORIZON_Y - 10, 0, HORIZON_Y + 46);
  mist.addColorStop(0, `${palette.accent}55`);
  mist.addColorStop(1, 'rgba(0,0,0,0)');
  offCtx.fillStyle = mist;
  offCtx.fillRect(0, HORIZON_Y - 10, LOGICAL_W, 56);

  const gridLeft = LOGICAL_W * 0.035;
  const gridTop = LOGICAL_H * 0.37;
  const gridW = LOGICAL_W * 0.93;
  const gridH = LOGICAL_H * 0.59;
  const cellW = gridW / surface.width;
  const cellH = gridH / surface.height;

  for (const tile of surface.tiles) {
    const cx = gridLeft + tile.x * cellW;
    const cy = gridTop + tile.y * cellH;
    const padX = cx + cellW * 0.5;
    const padY = cy + cellH * 0.5;
    const r1 = hash2d(surface.planet.seed, tile.x, tile.y);
    const r2 = hash2d(surface.planet.seed + 91, tile.x, tile.y);
    const r3 = hash2d(surface.planet.seed + 211, tile.x, tile.y);
    const r4 = hash2d(surface.planet.seed + 337, tile.x, tile.y);

    // Organisch variierte Biom-Texturen ohne einheitliche Ovale
    if (palette.kind === 'sturmmeer') {
      // Fließende Meeresströmung & schäumende Wellenkämme über Zellgrenzen hinweg
      if (r1 > 0.35) {
        offCtx.fillStyle = `rgba(14, 116, 144, ${0.14 + r2 * 0.14})`;
        offCtx.beginPath();
        offCtx.moveTo(cx - 6, cy + cellH * (0.3 + r3 * 0.4));
        offCtx.quadraticCurveTo(
          padX + (r1 - 0.5) * 24,
          cy + cellH * (0.1 + r4 * 0.35),
          cx + cellW + 8,
          cy + cellH * (0.4 + r2 * 0.35)
        );
        offCtx.lineTo(cx + cellW + 8, cy + cellH);
        offCtx.lineTo(cx - 6, cy + cellH);
        offCtx.closePath();
        offCtx.fill();
      }
      offCtx.strokeStyle = `rgba(103, 232, 249, ${0.16 + r2 * 0.22})`;
      offCtx.lineWidth = 1.2 + r4 * 0.8;
      const waveCount = r3 > 0.5 ? 2 : 1;
      for (let w = 0; w < waveCount; w++) {
        const wy = cy + cellH * (0.25 + w * 0.42 + (r1 - 0.5) * 0.16);
        offCtx.beginPath();
        offCtx.moveTo(cx + r4 * 12, wy);
        offCtx.bezierCurveTo(
          cx + cellW * 0.35,
          wy - (4 + r2 * 5),
          cx + cellW * 0.68,
          wy + (4 + r3 * 5),
          cx + cellW - r1 * 8,
          wy
        );
        offCtx.stroke();
      }
    } else if (palette.kind === 'wueste') {
      // Asymmetrische Dünenkämme & glühende Basaltsprünge
      offCtx.fillStyle = `rgba(234, 88, 12, ${0.1 + r1 * 0.12})`;
      offCtx.beginPath();
      offCtx.moveTo(cx - 4, cy + cellH * (0.7 + r2 * 0.2));
      offCtx.quadraticCurveTo(
        cx + cellW * (0.3 + r3 * 0.4),
        cy + cellH * (0.22 + r4 * 0.25),
        cx + cellW + 4,
        cy + cellH * (0.62 + r1 * 0.2)
      );
      offCtx.lineTo(cx + cellW + 4, cy + cellH);
      offCtx.lineTo(cx - 4, cy + cellH);
      offCtx.closePath();
      offCtx.fill();

      if (r2 > 0.4) {
        offCtx.strokeStyle = 'rgba(253, 186, 116, 0.25)';
        offCtx.lineWidth = 1.1;
        offCtx.beginPath();
        offCtx.moveTo(cx + r3 * 16, cy + cellH * 0.35);
        offCtx.lineTo(padX + (r1 - 0.5) * 18, padY + (r4 - 0.5) * 14);
        offCtx.lineTo(cx + cellW - r2 * 14, cy + cellH * 0.72);
        offCtx.stroke();
      }
    } else if (palette.kind === 'gletscher') {
      // Gebrochene Eisschollen & Frostspalten
      offCtx.fillStyle = `rgba(186, 230, 253, ${0.07 + r1 * 0.12})`;
      offCtx.beginPath();
      offCtx.moveTo(cx + cellW * (0.08 + r2 * 0.15), cy + cellH * (0.55 + r3 * 0.25));
      offCtx.lineTo(cx + cellW * (0.3 + r4 * 0.2), cy + cellH * (0.14 + r1 * 0.2));
      offCtx.lineTo(cx + cellW * (0.78 + r1 * 0.16), cy + cellH * (0.28 + r2 * 0.2));
      offCtx.lineTo(cx + cellW * (0.62 + r3 * 0.2), cy + cellH * (0.82 + r4 * 0.1));
      offCtx.closePath();
      offCtx.fill();

      offCtx.strokeStyle = 'rgba(224, 242, 254, 0.24)';
      offCtx.lineWidth = 1;
      offCtx.beginPath();
      offCtx.moveTo(cx + r1 * 18, cy + cellH * 0.25);
      offCtx.lineTo(padX, padY + (r2 - 0.5) * 12);
      offCtx.lineTo(cx + cellW - r3 * 16, cy + cellH * (0.65 + r4 * 0.18));
      offCtx.stroke();
    } else if (palette.kind === 'urwald') {
      // Unregelmäßige Farn- & Moospolster + Leuchtsporen
      for (let b = 0; b < 4; b++) {
        const bx = cx + cellW * (0.15 + ((b * 0.23 + r1 * 0.18) % 0.75));
        const by = cy + cellH * (0.22 + ((b * 0.27 + r2 * 0.22) % 0.62));
        const rad = 4 + ((b + Math.floor(r3 * 4)) % 3) * 3.5;
        offCtx.fillStyle = b % 2 === 0 ? 'rgba(52, 211, 153, 0.22)' : 'rgba(163, 230, 53, 0.25)';
        offCtx.beginPath();
        offCtx.arc(bx, by, rad, 0, Math.PI * 2);
        offCtx.fill();
      }
    } else if (palette.kind === 'korallen') {
      // Organische Korallenäste & Leere-Riffschatten
      offCtx.strokeStyle = `rgba(192, 132, 252, ${0.22 + r1 * 0.18})`;
      offCtx.lineWidth = 1.6;
      const sx = cx + cellW * (0.2 + r2 * 0.55);
      const sy = cy + cellH * (0.78 - r3 * 0.15);
      offCtx.beginPath();
      offCtx.moveTo(sx, sy);
      offCtx.quadraticCurveTo(sx - 8, sy - 16, sx - 14 + r4 * 8, sy - 26);
      offCtx.moveTo(sx, sy - 10);
      offCtx.quadraticCurveTo(sx + 9, sy - 19, sx + 13 - r1 * 6, sy - 28);
      offCtx.stroke();

      offCtx.fillStyle = `rgba(244, 114, 182, ${0.25 + r2 * 0.25})`;
      offCtx.beginPath();
      offCtx.arc(sx - 14 + r4 * 8, sy - 26, 2.5, 0, Math.PI * 2);
      offCtx.arc(sx + 13 - r1 * 6, sy - 28, 2.2, 0, Math.PI * 2);
      offCtx.fill();
    } else if (palette.kind === 'maschine') {
      // Asymmetrische Vex-Metallplatten & goldene Datenbahnen
      offCtx.strokeStyle = `rgba(226, 182, 89, ${0.12 + r1 * 0.14})`;
      offCtx.lineWidth = 1.1;
      if (r2 > 0.3) {
        offCtx.strokeRect(cx + 6 + r3 * 8, cy + 5 + r4 * 6, cellW - 18, cellH - 14);
      }
      if (r1 > 0.4) {
        offCtx.beginPath();
        offCtx.moveTo(cx + 8, cy + cellH * (0.3 + r3 * 0.4));
        offCtx.lineTo(padX, cy + cellH * (0.3 + r3 * 0.4));
        offCtx.lineTo(padX, cy + cellH - 6);
        offCtx.stroke();
      }
    } else {
      // Obsidian-Polygone & Ätherrisse
      offCtx.fillStyle = `rgba(129, 140, 248, ${0.08 + r1 * 0.1})`;
      offCtx.beginPath();
      offCtx.moveTo(cx + cellW * (0.2 + r2 * 0.25), cy + 6);
      offCtx.lineTo(cx + cellW - 10, cy + cellH * (0.35 + r3 * 0.3));
      offCtx.lineTo(cx + cellW * (0.4 + r4 * 0.3), cy + cellH - 7);
      offCtx.lineTo(cx + 10, cy + cellH * (0.4 + r1 * 0.25));
      offCtx.closePath();
      offCtx.fill();
    }

    // Felsen / Monolithe / Hindernisse (entdeckt)
    if (tile.discovered && tile.terrain === 'fels') {
      if (palette.kind === 'gletscher') {
        offCtx.fillStyle = '#38BDF8';
        offCtx.strokeStyle = '#E0F2FE';
        offCtx.lineWidth = 1.2;
        offCtx.beginPath();
        offCtx.moveTo(padX - 18, cy + cellH - 8);
        offCtx.lineTo(padX - 6, cy + 8);
        offCtx.lineTo(padX + 4, cy + cellH - 10);
        offCtx.lineTo(padX + 12, cy + 12);
        offCtx.lineTo(padX + 22, cy + cellH - 8);
        offCtx.closePath();
        offCtx.fill();
        offCtx.stroke();
      } else if (palette.kind === 'urwald') {
        offCtx.fillStyle = '#064E3B';
        offCtx.strokeStyle = '#34D399';
        offCtx.lineWidth = 1.4;
        offCtx.beginPath();
        offCtx.ellipse(padX, padY + 4, 22, 13, 0, 0, Math.PI * 2);
        offCtx.fill();
        offCtx.stroke();
        offCtx.fillStyle = '#10B981';
        offCtx.beginPath();
        offCtx.arc(padX - 7, padY - 3, 5, 0, Math.PI * 2);
        offCtx.arc(padX + 8, padY - 1, 4, 0, Math.PI * 2);
        offCtx.fill();
      } else if (palette.kind === 'maschine') {
        offCtx.fillStyle = '#1E293B';
        offCtx.strokeStyle = '#E2B659';
        offCtx.lineWidth = 1.4;
        offCtx.fillRect(padX - 11, cy + 7, 22, cellH - 15);
        offCtx.strokeRect(padX - 11, cy + 7, 22, cellH - 15);
        offCtx.fillStyle = '#E2B659';
        offCtx.fillRect(padX - 3, padY - 6, 6, 12);
      } else {
        offCtx.fillStyle = palette.mountainBack;
        offCtx.strokeStyle = palette.accent;
        offCtx.lineWidth = 1.2;
        offCtx.beginPath();
        offCtx.moveTo(padX - 22, cy + cellH - 8);
        offCtx.lineTo(padX - 9, cy + 11);
        offCtx.lineTo(padX + 3, cy + 19);
        offCtx.lineTo(padX + 13, cy + 8);
        offCtx.lineTo(padX + 23, cy + cellH - 8);
        offCtx.closePath();
        offCtx.fill();
        offCtx.stroke();
      }
    }

    // Landezone: Raumschiff Sternenläufer
    if (tile.terrain === 'landezone') {
      offCtx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
      offCtx.lineWidth = 1.4;
      offCtx.beginPath();
      offCtx.ellipse(padX, padY + 4, 24, 12, 0, 0, Math.PI * 2);
      offCtx.stroke();
      offCtx.fillStyle = 'rgba(125, 211, 252, 0.14)';
      offCtx.fill();

      offCtx.fillStyle = '#E2E8F0';
      offCtx.strokeStyle = '#38BDF8';
      offCtx.lineWidth = 1.2;
      offCtx.beginPath();
      offCtx.moveTo(padX, padY - 12);
      offCtx.lineTo(padX + 12, padY + 6);
      offCtx.lineTo(padX + 4, padY + 3);
      offCtx.lineTo(padX - 4, padY + 3);
      offCtx.lineTo(padX - 12, padY + 6);
      offCtx.closePath();
      offCtx.fill();
      offCtx.stroke();
    }

    // Weicher atmosphärischer Nebelschleier (ohne gleichförmige Kasten-Ovale!)
    if (!tile.discovered) {
      offCtx.fillStyle = palette.fogTint;
      offCtx.fillRect(cx, cy, cellW + 0.6, cellH + 0.6);
    }
  }

  // Dezenter, halbtransparenter Orientierungs-Rasterhelfer
  offCtx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
  offCtx.lineWidth = 1;
  for (let gx = 1; gx < surface.width; gx++) {
    const lx = gridLeft + gx * cellW;
    offCtx.beginPath();
    offCtx.moveTo(lx, gridTop);
    offCtx.lineTo(lx, gridTop + gridH);
    offCtx.stroke();
  }
  for (let gy = 1; gy < surface.height; gy++) {
    const ly = gridTop + gy * cellH;
    offCtx.beginPath();
    offCtx.moveTo(gridLeft, ly);
    offCtx.lineTo(gridLeft + gridW, ly);
    offCtx.stroke();
  }
}

export function PlanetBiomeCanvas({
  surface,
  isHarvesting,
  harvestProgress,
  flashTick,
}: PlanetBiomeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terrainCacheRef = useRef<HTMLCanvasElement | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);

  const stateRef = useRef({
    surface,
    isHarvesting,
    harvestProgress,
    flashTick,
  });
  stateRef.current = { surface, isHarvesting, harvestProgress, flashTick };

  // Statische Terrain-Schicht neu zeichnen, sobald sich surface ändert
  useEffect(() => {
    if (!terrainCacheRef.current) {
      const off = document.createElement('canvas');
      off.width = LOGICAL_W;
      off.height = LOGICAL_H;
      terrainCacheRef.current = off;
    }
    const offCtx = terrainCacheRef.current.getContext('2d');
    if (offCtx) {
      paintStaticTerrainLayer(offCtx, surface, getBiomePalette(surface.planet.biome));
    }
    redrawRef.current?.();
  }, [surface]);

  useEffect(() => {
    redrawRef.current?.();
  }, [isHarvesting, harvestProgress, flashTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const particles: AmbientParticle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      x: (i * 197) % LOGICAL_W,
      y: (i * 113) % LOGICAL_H,
      vx: 14 + (i % 7) * 5,
      vy: 6 + (i % 5) * 4,
      size: 1.3 + (i % 3) * 0.85,
      alpha: 0.25 + (i % 4) * 0.14,
      phase: i * 0.7,
    }));

    let rafId = 0;
    let lastTime = performance.now();
    let lastFrameDraw = 0;
    let elapsed = 0;
    let smoothCamX = surface.playerX;
    let smoothCamY = surface.playerY;
    let lastObservedFlashTick = stateRef.current.flashTick;
    let burstTimer = 0;

    function drawFrame(now: number, force = false) {
      if (!ctx) return;
      if (!force && !reducedMotion && now - lastFrameDraw < 42) {
        rafId = window.requestAnimationFrame((t) => drawFrame(t));
        return;
      }
      lastFrameDraw = now;

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (!reducedMotion) {
        elapsed += dt;
      }

      const {
        surface: curSurface,
        isHarvesting: curMining,
        harvestProgress: curProg,
        flashTick: curFlash,
      } = stateRef.current;

      if (curFlash !== lastObservedFlashTick) {
        lastObservedFlashTick = curFlash;
        burstTimer = 0.55;
      }
      if (burstTimer > 0) {
        burstTimer = Math.max(0, burstTimer - dt);
      }

      smoothCamX += (curSurface.playerX - smoothCamX) * Math.min(1, dt * 6);
      smoothCamY += (curSurface.playerY - smoothCamY) * Math.min(1, dt * 6);
      const pxOffset = (smoothCamX - 4) * -7;
      const pyOffset = (smoothCamY - 2) * -3;

      const palette = getBiomePalette(curSurface.planet.biome);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // --- 1. Dynamischer Biom-Himmel ---
      const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 28);
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(0.62, palette.skyMid);
      skyGrad.addColorStop(1, palette.horizon);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 28);

      // Sterne
      ctx.fillStyle = '#F8FAFC';
      for (let i = 0; i < 20; i++) {
        const sx =
          (hash2d(curSurface.planet.seed, i, 3) * LOGICAL_W + pxOffset * 0.15 + LOGICAL_W) %
          LOGICAL_W;
        const sy = hash2d(curSurface.planet.seed, i, 9) * (HORIZON_Y * 0.65);
        const sr = 0.9 + (i % 3) * 0.4;
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(elapsed * 1.4 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (palette.kind === 'gletscher') {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.2)';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(80 + pxOffset * 0.2, 85);
        ctx.bezierCurveTo(
          340,
          30 + Math.sin(elapsed * 0.7) * 16,
          680,
          115 - Math.cos(elapsed * 0.6) * 14,
          1000 + pxOffset * 0.2,
          55
        );
        ctx.stroke();
      }

      // Zentralgestirn & Ring-Mond
      const starX = 845 + pxOffset * 0.22;
      const starY = 88 + pyOffset * 0.2;
      ctx.fillStyle = `${palette.accent}24`;
      ctx.beginPath();
      ctx.arc(starX, starY, 68, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = curSurface.planet.starType.includes('Schwarzes') ? '#04060B' : '#FEF3C7';
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        starX,
        starY,
        curSurface.planet.starType.includes('Schwarzes') ? 27 : 33,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();

      const moonX = 265 + pxOffset * 0.3;
      const moonY = 84 + pyOffset * 0.25;
      ctx.save();
      ctx.translate(moonX, moonY);
      ctx.rotate(-0.24);
      ctx.strokeStyle = `${palette.accent}66`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 74, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = palette.mountainBack;
      ctx.strokeStyle = `${palette.accent}88`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dynamische Biom-Wolken / Staubsturm
      ctx.save();
      ctx.fillStyle = palette.cloudColor;
      ctx.globalAlpha = palette.cloudAlpha;
      for (let c = 0; c < 6; c++) {
        const cxCloud =
          ((c * 220 + elapsed * (8 + (c % 3) * 4) + pxOffset * 0.35) % (LOGICAL_W + 260)) -
          130;
        const cyCloud = 44 + (c % 3) * 34;
        ctx.beginPath();
        ctx.ellipse(cxCloud, cyCloud, 125 + (c % 2) * 35, 22 + (c % 3) * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (
        (palette.kind === 'sturmmeer' || curSurface.planet.disaster.type === 'ionengewitter') &&
        Math.sin(elapsed * 2.3) > 0.94
      ) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.14)';
        ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(430 + pxOffset * 0.4, 24);
        ctx.lineTo(412 + pxOffset * 0.4, 78);
        ctx.lineTo(436 + pxOffset * 0.4, 88);
        ctx.lineTo(405 + pxOffset * 0.4, 152);
        ctx.stroke();
      }

      // --- 2. Parallax Gebirgszüge ---
      ctx.fillStyle = palette.mountainBack;
      ctx.beginPath();
      ctx.moveTo(-40, HORIZON_Y + 12);
      const backPeaks = [
        [80, 140], [185, 174], [295, 118], [410, 168], [530, 124],
        [655, 162], [775, 114], [900, 164], [1005, 128], [1120, 172],
      ];
      for (const [mx, my] of backPeaks) {
        ctx.lineTo(mx + pxOffset * 0.45, my + pyOffset * 0.3);
      }
      ctx.lineTo(1120, HORIZON_Y + 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = palette.mountainFront;
      ctx.beginPath();
      ctx.moveTo(-40, HORIZON_Y + 18);
      const frontPeaks = [
        [120, 172], [245, 196], [360, 158], [485, 195], [620, 164],
        [745, 198], [880, 154], [995, 190], [1120, 168],
      ];
      for (const [mx, my] of frontPeaks) {
        ctx.lineTo(mx + pxOffset * 0.8, my + pyOffset * 0.45);
      }
      ctx.lineTo(1120, HORIZON_Y + 20);
      ctx.closePath();
      ctx.fill();

      // --- 3. Vorgerenderte Planetenboden- & Biom-Schicht ---
      if (terrainCacheRef.current) {
        ctx.drawImage(terrainCacheRef.current, 0, 0);
      }

      // --- 4. Leichte dynamische POI-Symbole & Effekte ---
      const gridLeft = LOGICAL_W * 0.035;
      const gridTop = LOGICAL_H * 0.37;
      const gridW = LOGICAL_W * 0.93;
      const gridH = LOGICAL_H * 0.59;
      const cellW = gridW / curSurface.width;
      const cellH = gridH / curSurface.height;

      for (const tile of curSurface.tiles) {
        if (!tile.discovered || tile.cleared) continue;
        const padX = gridLeft + (tile.x + 0.5) * cellW;
        const padY = gridTop + (tile.y + 0.5) * cellH;

        if (tile.terrain === 'ressource') {
          const glowAlpha = 0.2 + Math.sin(elapsed * 3.5 + tile.x + tile.y) * 0.08;
          ctx.fillStyle = `rgba(74, 222, 128, ${glowAlpha})`;
          ctx.beginPath();
          ctx.arc(padX, padY, 19, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#22C55E';
          ctx.strokeStyle = '#BBF7D0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(padX - 10, padY + 9);
          ctx.lineTo(padX - 4, padY - 11);
          ctx.lineTo(padX + 3, padY + 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#4ADE80';
          ctx.beginPath();
          ctx.moveTo(padX, padY + 10);
          ctx.lineTo(padX + 7, padY - 7);
          ctx.lineTo(padX + 12, padY + 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (tile.terrain === 'wrack') {
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(padX - 15, padY + 7);
          ctx.lineTo(padX - 7, padY - 8);
          ctx.lineTo(padX + 14, padY - 4);
          ctx.lineTo(padX + 11, padY + 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.arc(padX + 4, padY - 2, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile.terrain === 'anomalie') {
          const rot = elapsed * 1.4;
          ctx.fillStyle = 'rgba(192, 132, 252, 0.24)';
          ctx.beginPath();
          ctx.arc(padX, padY, 19, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#D8B4FE';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(padX, padY, 13, 6, rot, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(padX, padY, 6, 13, rot, 0, Math.PI * 2);
          ctx.stroke();
        } else if (tile.terrain === 'gefahrenzone') {
          const ringColor = tile.isBossLair ? '226, 182, 89' : '248, 113, 113';
          const pulse = 0.65 + Math.sin(elapsed * 4 + tile.x) * 0.35;
          ctx.strokeStyle = `rgba(${ringColor}, ${0.75 * pulse})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(padX, padY, tile.isBossLair ? 17 : 14, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = tile.isBossLair ? '#E2B659' : '#F87171';
          ctx.beginPath();
          ctx.moveTo(padX, padY - 8);
          ctx.lineTo(padX + 8, padY);
          ctx.lineTo(padX, padY + 8);
          ctx.lineTo(padX - 8, padY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Abbau-Effekte
      const playerCenterX = gridLeft + (curSurface.playerX + 0.5) * cellW;
      const playerCenterY = gridTop + (curSurface.playerY + 0.5) * cellH;

      if (curMining) {
        const ringRadius = 18 + Math.sin(elapsed * 16) * 5;
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(playerCenterX, playerCenterY, ringRadius, 0, Math.PI * 2 * Math.max(0.15, curProg));
        ctx.stroke();

        ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + Math.abs(Math.sin(elapsed * 14)) * 0.22})`;
        ctx.beginPath();
        ctx.arc(playerCenterX, playerCenterY, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      if (burstTimer > 0) {
        const progress = 1 - burstTimer / 0.55;
        ctx.strokeStyle = `rgba(226, 182, 89, ${1 - progress})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(playerCenterX, playerCenterY, 16 + progress * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(250, 204, 21, ${(1 - progress) * 0.35})`;
        ctx.beginPath();
        ctx.arc(playerCenterX, playerCenterY, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- 5. Schwebende Atmosphären-Partikel ---
      ctx.save();
      ctx.fillStyle = palette.particleColor;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          if (palette.kind === 'sturmmeer' || palette.kind === 'gletscher') {
            p.x = (p.x - p.vx * dt + LOGICAL_W) % LOGICAL_W;
            p.y = (p.y + p.vy * 2.2 * dt) % LOGICAL_H;
          } else if (palette.kind === 'wueste' || palette.kind === 'urwald') {
            p.x = (p.x + p.vx * 0.9 * dt) % LOGICAL_W;
            p.y = (p.y - p.vy * 0.55 * dt + LOGICAL_H) % LOGICAL_H;
          } else {
            p.x = (p.x + Math.sin(elapsed + p.phase) * 10 * dt + LOGICAL_W) % LOGICAL_W;
            p.y = (p.y - p.vy * 0.4 * dt + LOGICAL_H) % LOGICAL_H;
          }
        }
        ctx.globalAlpha = p.alpha;
        if (palette.kind === 'sturmmeer') {
          ctx.fillRect(p.x, p.y, 1.4, 7.5);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame((t) => drawFrame(t));
      }
    }

    redrawRef.current = () => {
      if (reducedMotion) drawFrame(performance.now(), true);
    };

    rafId = window.requestAnimationFrame((t) => drawFrame(t, true));
    return () => {
      redrawRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [surface.planet.id, surface.planet.biome, surface.planet.seed]);

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_W}
      height={LOGICAL_H}
      data-testid="planet-biome-canvas"
      aria-label={`Prozedurale Oberfläche des Planeten ${surface.planet.name} im Biom ${surface.planet.biome}`}
      className="absolute inset-0 w-full h-full block pointer-events-none"
    />
  );
}
