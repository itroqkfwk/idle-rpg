import { drawMonsterStrike } from '../utils/monsterStrikeFx';
import { combatFxFace, createCombatFx, getCombatFxDesign, skillVisualTiming } from '../utils/combatChoreographyFx';
import React, { useEffect, useRef } from 'react';
import { SkillEffectType, CharacterClassId, EquipmentRarity, BossPatternType, BossPatternVfxEvent } from '../types/game';
import { AmbientParticleType } from '../data/stages';
import { animationClock } from '../utils/animationClock';
import { combatAnchorRegistry } from '../utils/combatAnchorRegistry';

interface BattleFxCanvasProps {
  castingSkillId?: string | null;
  castStartedAt?: number;
  activeSkillVfx: { id: string; type: SkillEffectType } | null;
  isAwakeningCasting?: boolean;
  classId?: CharacterClassId;
  isPlayerAttacking?: boolean;
  isMonsterHit?: boolean;
  isMonsterDefeated?: boolean;
  ambientType?: AmbientParticleType;
  basicAttackEvent?: {
    id: string;
    comboStep: 1 | 2 | 3;
    classId: CharacterClassId;
    contactDelayMs?: number;
    animDurationMs?: number;
    speedScale?: number;
  } | null;
  petAttackEvent?: { id: string; petId: string } | null;
  prestigeVfxEvent?: { id: string } | null;
  dungeonVfxEvent?: { id: string; type: 'gold_burst' | 'wave_clear' | 'ruins_clear' } | null;
  summonVfxEvent?: { id: string; rarity: EquipmentRarity; count: number } | null;
  bossPatternVfxEvent?: BossPatternVfxEvent | null;
}

/**
 * Pure Canvas 2D procedural renderer for Equipment Summon VFX (Zero Text Emojis).
 * Differentiates Common, Rare, Epic, Legendary, and Mythic summon presentations
 * while capping particle counts to keep mobile GPU load minimal.
 */
export function drawEquipmentSummonRitual(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rarity: EquipmentRarity,
  progress: number, // 0 ~ 1
  elapsedSec: number,
  scale: number = 1.0
) {
  const clampedProg = Math.max(0, Math.min(1, progress));
  const fadeAlpha = clampedProg < 0.12 ? clampedProg / 0.12 : clampedProg > 0.82 ? (1 - clampedProg) / 0.18 : 1;
  const baseRadius = 56 * scale;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Common: Soft silver-white glow & gentle small particles
  if (rarity === 'common') {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseRadius * 1.15);
    grad.addColorStop(0, `rgba(248, 250, 252, ${0.55 * fadeAlpha})`);
    grad.addColorStop(0.5, `rgba(148, 163, 184, ${0.28 * fadeAlpha})`);
    grad.addColorStop(1, 'rgba(100, 116, 139, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Soft ring
    ctx.strokeStyle = `rgba(203, 213, 225, ${0.5 * fadeAlpha})`;
    ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * (0.45 + clampedProg * 0.45), 0, Math.PI * 2);
    ctx.stroke();

    // 14 small drifting motes
    const particleCount = 14;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + elapsedSec * 0.8;
      const dist = baseRadius * (0.2 + ((clampedProg * 0.7 + (i % 3) * 0.18) % 0.85));
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist - clampedProg * 14 * scale;
      const pSize = (2.0 + (i % 2) * 1.2) * scale;

      ctx.fillStyle = `rgba(241, 245, 249, ${0.75 * fadeAlpha})`;
      ctx.beginPath();
      ctx.arc(px, py, pSize, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 2. Rare: Azure magic circle & cyan luminescence
  if (rarity === 'rare') {
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, baseRadius * 1.35);
    grad.addColorStop(0, `rgba(224, 242, 254, ${0.75 * fadeAlpha})`);
    grad.addColorStop(0.45, `rgba(56, 189, 248, ${0.42 * fadeAlpha})`);
    grad.addColorStop(1, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Blue Magic Circle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(elapsedSec * 1.6);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 * fadeAlpha})`;
    ctx.lineWidth = 2.2 * scale;

    const rRing = baseRadius * (0.75 + Math.sin(clampedProg * Math.PI) * 0.12);
    ctx.beginPath();
    ctx.arc(0, 0, rRing, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rRing * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // Inscribed rotated squares (Octagram)
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const th = (s * Math.PI) / 4 + (k * Math.PI) / 2;
        const rx = Math.cos(th) * rRing * 0.72;
        const ry = Math.sin(th) * rRing * 0.72;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // 22 glowing azure particles
    const particleCount = 22;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 - elapsedSec * 1.2;
      const dist = baseRadius * (0.18 + ((clampedProg * 0.95 + (i % 4) * 0.2) % 1.05));
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;
      const pSize = (2.4 + (i % 3) * 1.1) * scale;

      ctx.fillStyle = i % 2 === 0 ? `rgba(125, 211, 252, ${0.85 * fadeAlpha})` : `rgba(255, 255, 255, ${0.85 * fadeAlpha})`;
      ctx.beginPath();
      ctx.arc(px, py, pSize, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 3. Epic: Violet magic circle & radial purple particle burst
  if (rarity === 'epic') {
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, baseRadius * 1.55);
    grad.addColorStop(0, `rgba(243, 232, 255, ${0.85 * fadeAlpha})`);
    grad.addColorStop(0.4, `rgba(192, 132, 252, ${0.52 * fadeAlpha})`);
    grad.addColorStop(0.75, `rgba(147, 51, 234, ${0.25 * fadeAlpha})`);
    grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Expanding Violet Pulse Wave
    const waveR = baseRadius * (0.3 + clampedProg * 1.25);
    ctx.strokeStyle = `rgba(192, 132, 252, ${(1 - clampedProg * 0.7) * fadeAlpha})`;
    ctx.lineWidth = 3.0 * (1 - clampedProg * 0.5) * scale;
    ctx.beginPath();
    ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating Hexagram Circle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-elapsedSec * 2.0);
    ctx.strokeStyle = `rgba(216, 180, 254, ${0.9 * fadeAlpha})`;
    ctx.lineWidth = 2.4 * scale;

    const rRing = baseRadius * 0.86;
    ctx.beginPath();
    ctx.arc(0, 0, rRing, 0, Math.PI * 2);
    ctx.stroke();

    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const th = (t * Math.PI) / 3 + (k * 2 * Math.PI) / 3;
        const rx = Math.cos(th) * rRing * 0.92;
        const ry = Math.sin(th) * rRing * 0.92;
        if (k === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // 32 radial violet-magenta particles spreading outward
    const particleCount = 32;
    for (let i = 0; i < particleCount; i++) {
      const seed = (i * 137.5) % 360;
      const angle = (seed * Math.PI) / 180 + elapsedSec * (i % 2 === 0 ? 0.9 : -0.9);
      const speedFactor = 0.35 + ((i * 29) % 100) / 100;
      const dist = baseRadius * (0.15 + clampedProg * 1.35 * speedFactor);
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;
      const pSize = (2.2 + (i % 3) * 1.3) * scale;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#e879f9' : '#c084fc';
      ctx.globalAlpha = fadeAlpha * (1 - clampedProg * 0.35);
      // Diamond crystal particle
      ctx.beginPath();
      ctx.moveTo(pSize * 1.5, 0);
      ctx.lineTo(0, -pSize * 0.8);
      ctx.lineTo(-pSize * 1.5, 0);
      ctx.lineTo(0, pSize * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // 4. Legendary: Golden light pillar & shockwave rings
  if (rarity === 'legendary') {
    // Vertical Golden Light Pillar
    const pillarW = (46 + Math.sin(clampedProg * Math.PI) * 26) * scale;
    const pillarH = 260 * scale;
    const pillarGrad = ctx.createLinearGradient(cx - pillarW / 2, cy, cx + pillarW / 2, cy);
    pillarGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    pillarGrad.addColorStop(0.25, `rgba(251, 191, 36, ${0.45 * fadeAlpha})`);
    pillarGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.88 * fadeAlpha})`);
    pillarGrad.addColorStop(0.75, `rgba(251, 191, 36, ${0.45 * fadeAlpha})`);
    pillarGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

    ctx.fillStyle = pillarGrad;
    ctx.fillRect(cx - pillarW / 2, cy - pillarH * 0.65, pillarW, pillarH);

    // Radial Golden Sunburst
    const sunGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, baseRadius * 1.75);
    sunGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fadeAlpha})`);
    sunGrad.addColorStop(0.35, `rgba(253, 224, 71, ${0.65 * fadeAlpha})`);
    sunGrad.addColorStop(0.7, `rgba(217, 119, 6, ${0.3 * fadeAlpha})`);
    sunGrad.addColorStop(1, 'rgba(180, 83, 9, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.75, 0, Math.PI * 2);
    ctx.fill();

    // Twin Expanding Shockwaves
    for (let w = 0; w < 2; w++) {
      const wProg = Math.max(0, Math.min(1, (clampedProg - w * 0.18) * 1.25));
      if (wProg <= 0) continue;
      const swR = baseRadius * (0.25 + wProg * 1.55);
      ctx.save();
      ctx.strokeStyle = w === 0 ? '#fde047' : '#f59e0b';
      ctx.globalAlpha = (1 - wProg) * fadeAlpha;
      ctx.lineWidth = (4.2 - wProg * 2.5) * scale;
      ctx.beginPath();
      ctx.ellipse(cx, cy, swR, swR * (w === 0 ? 0.55 : 1), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rotating Golden Sun Crest Circle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(elapsedSec * 2.4);
    ctx.strokeStyle = `rgba(254, 240, 138, ${0.92 * fadeAlpha})`;
    ctx.lineWidth = 2.5 * scale;

    const rRing = baseRadius * 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, rRing, 0, Math.PI * 2);
    ctx.stroke();

    // 8-Pointed Starburst Rays
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const th = (k * Math.PI) / 8;
      const r = k % 2 === 0 ? rRing * 1.12 : rRing * 0.52;
      const rx = Math.cos(th) * r;
      const ry = Math.sin(th) * r;
      if (k === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 42 Golden Sparks
    const particleCount = 42;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + elapsedSec * 1.5;
      const speed = 0.3 + ((i * 37) % 100) / 90;
      const dist = baseRadius * (0.12 + clampedProg * 1.5 * speed);
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist - (i % 3 === 0 ? clampedProg * 28 * scale : 0);
      const len = (6 + (i % 3) * 4) * scale;

      ctx.save();
      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#fde047';
      ctx.globalAlpha = fadeAlpha * (1 - clampedProg * 0.3);
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(angle) * len, py - Math.sin(angle) * len);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // 5. Mythic: Multi-layered magic circles, intense crimson-gold light pillar, central brilliance & particle burst
  const pillarW = (68 + Math.sin(clampedProg * Math.PI * 2) * 24) * scale;
  const pillarH = 300 * scale;

  // A. Outer Crimson-Gold Light Pillar
  const outerBeam = ctx.createLinearGradient(cx - pillarW / 2, cy, cx + pillarW / 2, cy);
  outerBeam.addColorStop(0, 'rgba(225, 29, 72, 0)');
  outerBeam.addColorStop(0.2, `rgba(244, 63, 94, ${0.55 * fadeAlpha})`);
  outerBeam.addColorStop(0.4, `rgba(251, 191, 36, ${0.75 * fadeAlpha})`);
  outerBeam.addColorStop(0.5, `rgba(255, 255, 255, ${0.98 * fadeAlpha})`);
  outerBeam.addColorStop(0.6, `rgba(251, 191, 36, ${0.75 * fadeAlpha})`);
  outerBeam.addColorStop(0.8, `rgba(244, 63, 94, ${0.55 * fadeAlpha})`);
  outerBeam.addColorStop(1, 'rgba(225, 29, 72, 0)');
  ctx.fillStyle = outerBeam;
  ctx.fillRect(cx - pillarW / 2, cy - pillarH * 0.68, pillarW, pillarH);

  // B. Central Supernova Core Brilliance
  const coreGlow = ctx.createRadialGradient(cx, cy, 6, cx, cy, baseRadius * 2.05);
  coreGlow.addColorStop(0, `rgba(255, 255, 255, ${1.0 * fadeAlpha})`);
  coreGlow.addColorStop(0.25, `rgba(254, 240, 138, ${0.85 * fadeAlpha})`);
  coreGlow.addColorStop(0.55, `rgba(244, 63, 94, ${0.55 * fadeAlpha})`);
  coreGlow.addColorStop(0.82, `rgba(168, 85, 247, ${0.28 * fadeAlpha})`);
  coreGlow.addColorStop(1, 'rgba(136, 19, 55, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius * 2.05, 0, Math.PI * 2);
  ctx.fill();

  // C. Multi-Layered Counter-Rotating Runic Magic Circles (3 concentric layers)
  const layerConfigs = [
    { radius: baseRadius * 1.25, speed: 1.8, color: '#f43f5e', points: 12, lineWidth: 2.6 },
    { radius: baseRadius * 0.92, speed: -2.6, color: '#fbbf24', points: 6, lineWidth: 2.4 },
    { radius: baseRadius * 0.58, speed: 3.4, color: '#ffffff', points: 8, lineWidth: 2.0 },
  ];

  for (const layer of layerConfigs) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(elapsedSec * layer.speed);
    ctx.strokeStyle = layer.color;
    ctx.globalAlpha = 0.9 * fadeAlpha;
    ctx.lineWidth = layer.lineWidth * scale;

    ctx.beginPath();
    ctx.arc(0, 0, layer.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inscribed Star Polygon
    ctx.beginPath();
    for (let k = 0; k < layer.points; k++) {
      const th = (k * 2 * Math.PI) / layer.points;
      const nextTh = (((k + 2) % layer.points) * 2 * Math.PI) / layer.points;
      ctx.moveTo(Math.cos(th) * layer.radius, Math.sin(th) * layer.radius);
      ctx.lineTo(Math.cos(nextTh) * layer.radius, Math.sin(nextTh) * layer.radius);
    }
    ctx.stroke();
    ctx.restore();
  }

  // D. Triple Expanding Mythic Shockwaves
  const waveColors = ['#f43f5e', '#fbbf24', '#c084fc'];
  for (let w = 0; w < 3; w++) {
    const wProg = Math.max(0, Math.min(1, (clampedProg - w * 0.14) * 1.35));
    if (wProg <= 0) continue;
    const swR = baseRadius * (0.2 + wProg * 1.8);
    ctx.save();
    ctx.strokeStyle = waveColors[w];
    ctx.globalAlpha = (1 - wProg) * fadeAlpha;
    ctx.lineWidth = (4.8 - wProg * 3.0) * scale;
    ctx.beginPath();
    ctx.ellipse(cx, cy, swR, swR * (w === 1 ? 0.5 : 1), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // E. Central Cross Starlight Flare
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(elapsedSec * 0.6);
  ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * fadeAlpha})`;
  for (let ray = 0; ray < 4; ray++) {
    ctx.save();
    ctx.rotate((ray * Math.PI) / 4);
    const rayLen = (ray % 2 === 0 ? 1.55 : 1.05) * baseRadius;
    const rayThick = (ray % 2 === 0 ? 5.5 : 3.2) * scale;
    ctx.beginPath();
    ctx.moveTo(0, -rayLen);
    ctx.quadraticCurveTo(rayThick, 0, 0, rayLen);
    ctx.quadraticCurveTo(-rayThick, 0, 0, -rayLen);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // F. 56 High-Energy Mythic Particles (Capped for Mobile GPU safety)
  const particleCount = 56;
  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2 + elapsedSec * (i % 2 === 0 ? 1.8 : -1.4);
    const speed = 0.25 + ((i * 43) % 100) / 80;
    const dist = baseRadius * (0.1 + clampedProg * 1.85 * speed);
    const px = cx + Math.cos(angle) * dist;
    const py = cy + Math.sin(angle) * dist - (i % 4 === 0 ? clampedProg * 36 * scale : 0);
    const pSize = (2.6 + (i % 3) * 1.4) * scale;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#fda4af' : '#fde047';
    ctx.globalAlpha = fadeAlpha * (1 - clampedProg * 0.25);
    ctx.beginPath();
    ctx.moveTo(pSize * 1.8, 0);
    ctx.lineTo(0, -pSize * 0.85);
    ctx.lineTo(-pSize * 1.8, 0);
    ctx.lineTo(0, pSize * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}


interface GoldCoinParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
  spinSpeed: number;
  life: number;
  maxLife: number;
  groundY: number;
  bouncesLeft: number;
}

// 💥 Directional Velocity-Stretched Physics Spark
interface PhysicsSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  coreColor?: string;
  width: number;
  gravity: number;
  drag: number;
  bounceGroundY: number;
  bouncesLeft: number;
}

// ⚔️ Tapered Bezier Blade Slash Arc
interface ProceduralSlash {
  id: string;
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  maxThickness: number;
  color: string;
  glowColor: string;
  life: number;
  maxLife: number;
  rotation: number;
  clockwise?: boolean;
}

// 🌊 Supersonic Shockwave Ring
interface ShockwaveRing {
  x: number;
  y: number;
  currentRadius: number;
  maxRadius: number;
  speed: number;
  thickness: number;
  color: string;
  aspectY: number; // For ground perspective (e.g. 0.45 = oval)
  life: number;
  maxLife: number;
}

// ⚡ Midpoint Displacement Lightning
interface LightningSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface LightningBolt {
  id: string;
  segments: LightningSegment[];
  branches: LightningSegment[][];
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
  width: number;
}

// ☄️ Projectile System
interface ActiveProjectile {
  id: string;
  type: 'magic_missile' | 'fireball' | 'ice_spear' | 'sword_wave' | 'meteor' | 'mage_bolt' | 'arcane_nova';
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  currentX: number;
  currentY: number;
  progress: number;
  speed: number;
  flightDuration?: number; // Exact flight duration in seconds for frame-accurate hit synchronization
  color: string;
  size: number;
  waveOffset?: number; // For helix magic missile
  wavePhase?: number;
  trail: { x: number; y: number; alpha: number; size: number }[];
}

// 🌋 Ground Fissure Crack
interface GroundFissure {
  id: string;
  originX: number;
  originY: number;
  cracks: { x: number; y: number }[][];
  color: string;
  life: number;
  maxLife: number;
}

// 🍃 Ambient Particle
interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  rotation: number;
  vRot: number;
}

// Helper: Tapered crescent blade path
function drawTaperedCrescentPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  maxThickness: number,
  progress: number
) {
  const steps = 28;
  const outerPoints: { x: number; y: number }[] = [];
  const innerPoints: { x: number; y: number }[] = [];

  // Arc sweeps forward as progress proceeds
  const currentEndAngle = startAngle + (endAngle - startAngle) * Math.min(1, progress * 1.6);
  const currentStartAngle = startAngle + (endAngle - startAngle) * Math.max(0, (progress - 0.45) * 1.8);

  const angleSpan = currentEndAngle - currentStartAngle;
  if (Math.abs(angleSpan) < 0.05) return;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = currentStartAngle + angleSpan * t;
    // Thickness reaches peak in center and tapers to 0 at ends: sin(pi * t)
    const thickness = maxThickness * Math.sin(Math.PI * t);

    const rOuter = radius + thickness * 0.5;
    const rInner = Math.max(1, radius - thickness * 0.5);

    outerPoints.push({
      x: cx + Math.cos(theta) * rOuter,
      y: cy + Math.sin(theta) * rOuter,
    });
    innerPoints.unshift({
      x: cx + Math.cos(theta) * rInner,
      y: cy + Math.sin(theta) * rInner,
    });
  }

  ctx.beginPath();
  if (outerPoints.length > 0) {
    ctx.moveTo(outerPoints[0].x, outerPoints[0].y);
    for (let i = 1; i < outerPoints.length; i++) {
      ctx.lineTo(outerPoints[i].x, outerPoints[i].y);
    }
    for (let i = 0; i < innerPoints.length; i++) {
      ctx.lineTo(innerPoints[i].x, innerPoints[i].y);
    }
  }
  ctx.closePath();
}

// Helper: Recursive midpoint displacement for lightning
function generateLightning(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  depth: number,
  branchProb = 0.2
): { main: LightningSegment[]; branches: LightningSegment[][] } {
  const segments: LightningSegment[] = [];
  const branches: LightningSegment[][] = [];

  function subdivide(sx1: number, sy1: number, sx2: number, sy2: number, disp: number, curDepth: number) {
    if (curDepth <= 0 || disp < 2) {
      segments.push({ x1: sx1, y1: sy1, x2: sx2, y2: sy2 });
      return;
    }

    const midX = (sx1 + sx2) / 2;
    const midY = (sy1 + sy2) / 2;

    const dx = sx2 - sx1;
    const dy = sy2 - sy1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = -dy / (len || 1);
    const ny = dx / (len || 1);

    const jitter = (Math.random() - 0.5) * disp;
    const newMidX = midX + nx * jitter;
    const newMidY = midY + ny * jitter;

    // Optional Sub-Branch
    if (Math.random() < branchProb && curDepth >= 2) {
      const branchAngle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9;
      const branchLen = len * 0.45;
      const bEndX = newMidX + Math.cos(branchAngle) * branchLen;
      const bEndY = newMidY + Math.sin(branchAngle) * branchLen;
      const subBranch: LightningSegment[] = [];
      subBranch.push({ x1: newMidX, y1: newMidY, x2: bEndX, y2: bEndY });
      branches.push(subBranch);
    }

    subdivide(sx1, sy1, newMidX, newMidY, disp * 0.52, curDepth - 1);
    subdivide(newMidX, newMidY, sx2, sy2, disp * 0.52, curDepth - 1);
  }

  subdivide(x1, y1, x2, y2, displace, depth);
  return { main: segments, branches };
}

export const BattleFxCanvas: React.FC<BattleFxCanvasProps> = ({
  activeSkillVfx,
  castingSkillId,
  castStartedAt,
  isAwakeningCasting = false,
  classId = 'warrior',
  isPlayerAttacking = false,
  isMonsterHit = false,
  isMonsterDefeated = false,
  ambientType = 'leaves',
  basicAttackEvent = null,
  petAttackEvent = null,
  prestigeVfxEvent = null,
  dungeonVfxEvent = null,
  summonVfxEvent = null,
  bossPatternVfxEvent = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // FX Simulation Collections
  const sparksRef = useRef<PhysicsSpark[]>([]);
  const slashesRef = useRef<ProceduralSlash[]>([]);
  const shockwavesRef = useRef<ShockwaveRing[]>([]);
  const lightningRef = useRef<LightningBolt[]>([]);
  const projectilesRef = useRef<ActiveProjectile[]>([]);
  const fissuresRef = useRef<GroundFissure[]>([]);
  const ambientParticlesRef = useRef<AmbientParticle[]>([]);
  const coinsRef = useRef<GoldCoinParticle[]>([]);

  // Prestige, Dungeon & Summon Sequence Refs
  const lastPrestigeEventIdRef = useRef<string | null>(null);
  const lastDungeonEventIdRef = useRef<string | null>(null);
  const lastSummonEventIdRef = useRef<string | null>(null);
  const lastBossPatternEventIdRef = useRef<string | null>(null);
  const bossPatternAnimRef = useRef<{
    id: string;
    pattern: BossPatternType;
    phase: 'telegraph' | 'impact';
    startTime: number;
    duration: number;
    heroX: number;
    heroY: number;
    monsterX: number;
    monsterY: number;
    groundY: number;
  } | null>(null);
  const summonVfxRef = useRef<{
    id: string;
    rarity: EquipmentRarity;
    startTime: number;
    duration: number;
    heroX: number;
    heroY: number;
  } | null>(null);

  const prestigeVfxRef = useRef<{
    id: string;
    startTime: number;
    duration: number;
    heroX: number;
    heroY: number;
    groundY: number;
  } | null>(null);

  // Awakening Sequence Timer / Progress
  const awakeningAnimRef = useRef<{
    active: boolean;
    classId: CharacterClassId;
    startTime: number;
    targetX: number;
    targetY: number;
    groundY: number;
  } | null>(null);

  // 6-Stage Bespoke Skill Sequence Renderer (Cast -> Anticipation -> Release -> Travel -> Impact -> Recovery)
  const authoredCast = useRef<{id:string;start:number;awakening:boolean} | null>(null);
  if (castingSkillId && castStartedAt) {
    authoredCast.current = {id:castingSkillId,start:castStartedAt,awakening:Boolean(isAwakeningCasting)};
  }
  const skillSequencesRef = useRef<
    Array<{
      id: string;
      type: SkillEffectType;
      startTime: number;
      duration: number;
      heroX: number;
      heroY: number;
      staffTipX: number;
      staffTipY: number;
      bladeOriginX: number;
      bladeOriginY: number;
      monsterX: number;
      monsterY: number;
      groundY: number;
    }>
  >([]);

  const canvasRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const activeVfxIdRef = useRef<string | null>(null);
  const lastBasicEventIdRef = useRef<string | null>(null);
  const lastPetEventIdRef = useRef<string | null>(null);
  const prevMonsterDefeatedRef = useRef<boolean>(false);

  // Anchor Calculation using Scene-Scoped Rig Registry + Cached Canvas Rect
  const getAnchors = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return {
        heroX: 300,
        heroY: 450,
        staffTipX: 320,
        staffTipY: 425,
        bladeOriginX: 325,
        bladeOriginY: 445,
        monsterX: 700,
        monsterY: 450,
        petX: 240,
        petY: 495,
        groundY: 560,
      };
    }
    let canvasRect = canvasRectRef.current;
    if (!canvasRect || canvasRect.width <= 0) {
      const r = canvas.getBoundingClientRect();
      canvasRect = { left: r.left, top: r.top, width: r.width, height: r.height };
      if (r.width > 0 && r.height > 0) canvasRectRef.current = canvasRect;
    }

    let heroX = canvas.width * 0.34;
    let heroY = canvas.height * 0.58;
    let staffTipX = heroX + 18;
    let staffTipY = heroY - 22;
    let bladeOriginX = heroX + 22;
    let bladeOriginY = heroY - 6;
    let monsterX = canvas.width * 0.68;
    let monsterY = canvas.height * 0.58;
    let petX = heroX - 38;
    let petY = heroY + 28;
    let groundY = canvas.height * 0.74;

    if (canvasRect && canvasRect.width > 0) {
      const scaleX = canvas.width / canvasRect.width;
      const scaleY = canvas.height / canvasRect.height;
      const now = performance.now();

      const liveHero = combatAnchorRegistry.getHeroAnchors('main_battle');
      if (liveHero && now - liveHero.updatedAt < 400) {
        heroX = (liveHero.bodyCenter.x - canvasRect.left) * scaleX;
        heroY = (liveHero.bodyCenter.y - canvasRect.top) * scaleY;
        staffTipX = (liveHero.staffTip.x - canvasRect.left) * scaleX;
        staffTipY = (liveHero.staffTip.y - canvasRect.top) * scaleY;
        bladeOriginX = (liveHero.weaponTip.x - canvasRect.left) * scaleX;
        bladeOriginY = (liveHero.weaponTip.y - canvasRect.top) * scaleY;
        groundY = (liveHero.groundContact.y - canvasRect.top) * scaleY;
      } else {
        const heroEl =
          document.querySelector('.hero-sprite-wrapper') ||
          document.querySelector('.hero-slot');
        if (heroEl) {
          const hr = heroEl.getBoundingClientRect();
          heroX = (hr.left + hr.width * 0.56 - canvasRect.left) * scaleX;
          heroY = (hr.top + hr.height * 0.52 - canvasRect.top) * scaleY;
          staffTipX = (hr.left + hr.width * 0.78 - canvasRect.left) * scaleX;
          staffTipY = (hr.top + hr.height * 0.34 - canvasRect.top) * scaleY;
          bladeOriginX = (hr.left + hr.width * 0.74 - canvasRect.left) * scaleX;
          bladeOriginY = (hr.top + hr.height * 0.48 - canvasRect.top) * scaleY;
        }
      }

      const liveMonster = combatAnchorRegistry.getMonsterAnchors('main_battle');
      if (liveMonster && now - liveMonster.updatedAt < 400) {
        monsterX = (liveMonster.bodyCenter.x - canvasRect.left) * scaleX;
        monsterY = (liveMonster.bodyCenter.y - canvasRect.top) * scaleY;
        groundY = (liveMonster.groundContact.y - canvasRect.top) * scaleY;
      } else {
        const enemyEl =
          document.querySelector('.enemy-sprite-wrapper') ||
          document.querySelector('.enemy-slot');
        if (enemyEl) {
          const er = enemyEl.getBoundingClientRect();
          monsterX = (er.left + er.width * 0.5 - canvasRect.left) * scaleX;
          monsterY = (er.top + er.height * 0.52 - canvasRect.top) * scaleY;
          groundY = (er.bottom - 10 - canvasRect.top) * scaleY;
        }
      }

      const livePet = combatAnchorRegistry.getPetAnchors('main_battle');
      if (livePet && now - livePet.updatedAt < 400) {
        petX = (livePet.attackOrigin.x - canvasRect.left) * scaleX;
        petY = (livePet.attackOrigin.y - canvasRect.top) * scaleY;
      }
    }

    return { heroX, heroY, staffTipX, staffTipY, bladeOriginX, bladeOriginY, monsterX, monsterY, petX, petY, groundY };
  };

  // Helper: Spawn velocity-stretched directional sparks (scaled automatically for mobile & reduced-motion)
  const spawnDirectionalSparks = (
    x: number,
    y: number,
    count: number,
    color: string,
    dirAngle: number,
    spread: number,
    baseSpeed: number,
    groundY: number
  ) => {
    const isReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const budgetScale = isReduced ? 0.5 : isMobile ? 0.75 : 1.0;
    const effectiveCount = Math.max(4, Math.round(count * budgetScale));

    for (let i = 0; i < effectiveCount; i++) {
      const angle = dirAngle + (Math.random() - 0.5) * spread;
      const speed = baseSpeed * (0.55 + Math.random() * 0.9);
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.22,
        color,
        coreColor: '#ffffff',
        width: 1.8 + Math.random() * 1.5,
        gravity: 0.35,
        drag: 0.94,
        bounceGroundY: groundY,
        bouncesLeft: 2,
      });
    }
  };

  // Helper: Spawn shockwave ring
  const spawnShockwave = (
    x: number,
    y: number,
    maxRadius: number,
    speed: number,
    color: string,
    aspectY = 1.0,
    thickness = 5
  ) => {
    shockwavesRef.current.push({
      x,
      y,
      currentRadius: 6,
      maxRadius,
      speed,
      thickness,
      color,
      aspectY,
      life: 0,
      maxLife: maxRadius / speed,
    });
  };

  // ==========================================
  // Trigger Skill Effects
  // ==========================================
  useEffect(() => {
    if (!activeSkillVfx) return;
    if (activeVfxIdRef.current === activeSkillVfx.id) return;
    activeVfxIdRef.current = activeSkillVfx.id;
    const cast = authoredCast.current;
    if (cast && getCombatFxDesign(cast.id) &&
      (activeSkillVfx.id === cast.id+'_'+cast.start || activeSkillVfx.id === 'awk_'+cast.id+'_'+cast.start)) return;

    const { heroX, heroY, staffTipX, staffTipY, bladeOriginX, bladeOriginY, monsterX, monsterY, groundY } = getAnchors();
    const type = activeSkillVfx.type;

    skillSequencesRef.current.push({
      id: activeSkillVfx.id,
      type,
      startTime: performance.now(),
      duration: 620,
      heroX,
      heroY,
      staffTipX,
      staffTipY,
      bladeOriginX,
      bladeOriginY,
      monsterX,
      monsterY,
      groundY,
    });
    if (skillSequencesRef.current.length > 6) {
      skillSequencesRef.current.shift();
    }

    // =======================================
    // ⚔️ WARRIOR SKILLS
    // =======================================
    if (type === 'power_slash') {
      // 1. Power Slash: Flaming tapered crescent blade + directional sparks + ground shockwave
      slashesRef.current.push({
        id: `ps_${Date.now()}`,
        x: monsterX - 10,
        y: monsterY,
        radius: 95,
        startAngle: -Math.PI * 0.85,
        endAngle: Math.PI * 0.35,
        maxThickness: 28,
        color: '#f97316',
        glowColor: '#ea580c',
        life: 0,
        maxLife: 0.24,
        rotation: 0.2,
      });
      // Supersonic ground shockwave
      spawnShockwave(monsterX, groundY, 75, 420, '#fbbf24', 0.45, 6);
      // Directional spark fan
      spawnDirectionalSparks(monsterX, monsterY, 26, '#f97316', Math.PI * 0.7, 1.2, 9, groundY);
    } else if (type === 'double_slash') {
      // 2. Double Slash: Staggered X-cross cuts
      // Cut 1: top-left to bottom-right
      slashesRef.current.push({
        id: `ds1_${Date.now()}`,
        x: monsterX,
        y: monsterY,
        radius: 80,
        startAngle: -Math.PI * 0.75,
        endAngle: Math.PI * 0.25,
        maxThickness: 22,
        color: '#38bdf8',
        glowColor: '#0284c7',
        life: 0,
        maxLife: 0.20,
        rotation: 0.45,
      });
      spawnDirectionalSparks(monsterX, monsterY, 14, '#38bdf8', Math.PI * 0.25, 1.0, 7.5, groundY);

      // Cut 2: top-right to bottom-left (staggered 75ms)
      setTimeout(() => {
        slashesRef.current.push({
          id: `ds2_${Date.now()}`,
          x: monsterX,
          y: monsterY,
          radius: 85,
          startAngle: Math.PI * 0.75,
          endAngle: -Math.PI * 0.25,
          maxThickness: 24,
          color: '#fbbf24',
          glowColor: '#d97706',
          life: 0,
          maxLife: 0.20,
          rotation: -0.45,
        });
        spawnShockwave(monsterX, monsterY, 65, 380, '#fef08a', 0.8, 5);
        spawnDirectionalSparks(monsterX, monsterY, 18, '#fbbf24', Math.PI * 0.75, 1.0, 8.5, groundY);
      }, 75);
    } else if (type === 'sword_wave' || type === 'wind_blade') {
      // 3. Sword Wave: Ground-skimming sonic jade crescent projectile launched from blade origin
      projectilesRef.current.push({
        id: `sw_${Date.now()}`,
        type: 'sword_wave',
        startX: bladeOriginX,
        startY: bladeOriginY,
        targetX: monsterX,
        targetY: monsterY,
        currentX: bladeOriginX,
        currentY: bladeOriginY,
        progress: 0,
        speed: 0.065,
        color: '#10b981',
        size: 32,
        trail: [],
      });
    } else if (type === 'whirlwind') {
      // 4. Whirlwind: 3-layer rotating cyclone ribbons
      const radii = [52, 78, 104];
      const colors = ['#f59e0b', '#fbbf24', '#fef08a'];
      for (let r = 0; r < 3; r++) {
        setTimeout(() => {
          slashesRef.current.push({
            id: `ww_${Date.now()}_${r}`,
            x: monsterX,
            y: monsterY,
            radius: radii[r],
            startAngle: -Math.PI,
            endAngle: Math.PI * 1.2,
            maxThickness: 20,
            color: colors[r],
            glowColor: '#d97706',
            life: 0,
            maxLife: 0.36,
            rotation: r * 0.6,
          });
          spawnDirectionalSparks(monsterX, monsterY, 12, colors[r], Math.random() * Math.PI * 2, 2.0, 7.5, groundY);
        }, r * 60);
      }
      spawnShockwave(monsterX, groundY, 110, 320, '#fbbf24', 0.42, 5);
    } else if (type === 'shield_bash') {
      // 5. Shield Bash: Hexagonal golden energy barrier + supersonic shockwave cone (NO emojis!)
      spawnShockwave(heroX + 30, heroY, 90, 520, '#fbbf24', 0.65, 8);
      // Secondary heavy shockwave hitting monster directly
      setTimeout(() => {
        spawnShockwave(monsterX, monsterY, 80, 480, '#f59e0b', 0.85, 7);
        spawnDirectionalSparks(monsterX, monsterY, 24, '#fbbf24', 0, 1.4, 10, groundY);
      }, 70);
    } else if (type === 'blade_storm') {
      // 6. Blade Storm: 6 rapid spatial razor cuts + final vertical cleave
      const angles = [0.3, -0.6, 0.8, -0.4, 0.5, -0.7];
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          slashesRef.current.push({
            id: `bs_${Date.now()}_${i}`,
            x: monsterX + (Math.random() - 0.5) * 36,
            y: monsterY + (Math.random() - 0.5) * 36,
            radius: 75 + Math.random() * 20,
            startAngle: -Math.PI * 0.8,
            endAngle: Math.PI * 0.3,
            maxThickness: 18,
            color: i % 2 === 0 ? '#ef4444' : '#fbbf24',
            glowColor: '#b91c1c',
            life: 0,
            maxLife: 0.16,
            rotation: angles[i],
          });
          spawnDirectionalSparks(monsterX, monsterY, 10, '#ef4444', angles[i], 1.2, 8, groundY);
        }, i * 45);
      }
      // Final vertical cleave
      setTimeout(() => {
        slashesRef.current.push({
          id: `bs_fin_${Date.now()}`,
          x: monsterX,
          y: monsterY,
          radius: 110,
          startAngle: -Math.PI * 0.9,
          endAngle: Math.PI * 0.4,
          maxThickness: 34,
          color: '#ffffff',
          glowColor: '#ef4444',
          life: 0,
          maxLife: 0.28,
          rotation: 0,
        });
        spawnShockwave(monsterX, groundY, 120, 450, '#ef4444', 0.45, 8);
        spawnDirectionalSparks(monsterX, monsterY, 32, '#fef08a', Math.PI * 0.5, 2.0, 11, groundY);
      }, 300);
    } else if (type === 'ground_breaker') {
      // 7. Ground Breaker: Heavy slam, downward crater shockwave + fissures + upward debris
      spawnShockwave(monsterX, groundY, 110, 480, '#f59e0b', 0.42, 8);
      const fissureCracks: { x: number; y: number }[][] = [];
      for (let c = 0; c < 4; c++) {
        const crackPath: { x: number; y: number }[] = [{ x: monsterX, y: groundY }];
        let curX = monsterX;
        let curY = groundY;
        const cAngle = (c / 4) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        for (let s = 0; s < 3; s++) {
          curX += Math.cos(cAngle) * (25 + Math.random() * 15);
          curY += Math.sin(cAngle) * (12 + Math.random() * 8);
          crackPath.push({ x: curX, y: curY });
        }
        fissureCracks.push(crackPath);
      }
      fissuresRef.current.push({
        id: `fis_gb_${Date.now()}`,
        originX: monsterX,
        originY: groundY,
        cracks: fissureCracks,
        color: '#f59e0b',
        life: 0,
        maxLife: 0.65,
      });
      spawnDirectionalSparks(monsterX, groundY - 15, 28, '#d97706', -Math.PI * 0.5, 1.8, 10, groundY);
    } else if (type === 'blood_thirst') {
      // 8. Blood Thirst: Crimson blood aura tendrils + inward red spark ribbons
      for (let i = 0; i < 2; i++) {
        setTimeout(() => {
          slashesRef.current.push({
            id: `bt_${Date.now()}_${i}`,
            x: monsterX,
            y: monsterY,
            radius: 80 + i * 15,
            startAngle: -Math.PI * 0.8,
            endAngle: Math.PI * 0.4,
            maxThickness: 22,
            color: '#ef4444',
            glowColor: '#7f1d1d',
            life: 0,
            maxLife: 0.22,
            rotation: i * 0.5,
          });
          spawnDirectionalSparks(monsterX, monsterY, 16, '#dc2626', -Math.PI * 0.2, 1.4, 8, groundY);
        }, i * 70);
      }
      spawnShockwave(heroX, heroY, 65, 320, '#ef4444', 0.8, 5);
    } else if (type === 'execution') {
      // 9. Execution: Massive guillotine vertical cleave with dark crimson-ruby glow + heavy ground shockwave
      slashesRef.current.push({
        id: `exec_${Date.now()}`,
        x: monsterX,
        y: monsterY - 10,
        radius: 120,
        startAngle: -Math.PI * 0.95,
        endAngle: Math.PI * 0.45,
        maxThickness: 38,
        color: '#ffffff',
        glowColor: '#ef4444',
        life: 0,
        maxLife: 0.30,
        rotation: 0.05,
      });
      spawnShockwave(monsterX, groundY, 130, 520, '#ef4444', 0.45, 10);
      spawnDirectionalSparks(monsterX, monsterY, 36, '#dc2626', Math.PI * 0.5, 2.4, 12, groundY);
    } else if (type === 'flame_sword') {
      // 10. Flame Sword: Flaming ribbon slash arc + lingering ground fire sparks
      slashesRef.current.push({
        id: `fs_${Date.now()}`,
        x: monsterX,
        y: monsterY,
        radius: 90,
        startAngle: -Math.PI * 0.8,
        endAngle: Math.PI * 0.35,
        maxThickness: 26,
        color: '#f97316',
        glowColor: '#ea580c',
        life: 0,
        maxLife: 0.24,
        rotation: -0.3,
      });
      spawnShockwave(monsterX, monsterY, 70, 390, '#fbbf24', 0.75, 6);
      spawnDirectionalSparks(monsterX, groundY - 10, 22, '#f97316', -Math.PI * 0.4, 1.6, 9, groundY);
    } else if (type === 'iron_fortress') {
      // 11. Iron Fortress: Giant golden forcefield around hero
      spawnShockwave(heroX, heroY, 75, 240, '#fbbf24', 0.85, 10);
      spawnDirectionalSparks(heroX, heroY, 16, '#fef08a', 0, 3.14, 6, groundY);
    } else if (type === 'phantom_blade') {
      // 12. Phantom Blade: 5 rapid spatial shadow slashes with violet echoes
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          slashesRef.current.push({
            id: `pb_${Date.now()}_${i}`,
            x: monsterX + (Math.random() - 0.5) * 40,
            y: monsterY + (Math.random() - 0.5) * 40,
            radius: 80,
            startAngle: -Math.PI * 0.75,
            endAngle: Math.PI * 0.35,
            maxThickness: 18,
            color: '#a855f7',
            glowColor: '#581c87',
            life: 0,
            maxLife: 0.16,
            rotation: (i - 2) * 0.4,
          });
          spawnDirectionalSparks(monsterX, monsterY, 8, '#c084fc', Math.random() * Math.PI * 2, 1.5, 7, groundY);
        }, i * 50);
      }
    } else if (type === 'ragnarok_cleave') {
      // 14. Ragnarok Cleave (Warrior Awakening 2): Screen-cleaving void-fire doom slash
      awakeningAnimRef.current = {
        active: true,
        classId: 'warrior',
        startTime: performance.now(),
        targetX: monsterX,
        targetY: monsterY,
        groundY: groundY,
      };
      slashesRef.current.push({
        id: `rag_${Date.now()}`,
        x: monsterX,
        y: monsterY,
        radius: 160,
        startAngle: -Math.PI * 0.9,
        endAngle: Math.PI * 0.45,
        maxThickness: 45,
        color: '#ffffff',
        glowColor: '#dc2626',
        life: 0,
        maxLife: 0.45,
        rotation: 0.35,
      });
      spawnShockwave(monsterX, groundY, 160, 520, '#ef4444', 0.42, 12);
      spawnShockwave(monsterX, monsterY, 130, 480, '#7f1d1d', 0.85, 10);
      spawnDirectionalSparks(monsterX, groundY - 20, 50, '#f97316', -Math.PI * 0.5, 2.5, 13, groundY);
    } else if (type === 'heavenly_blade' || (isAwakeningCasting && classId === 'warrior')) {
      // 7. Heavenly Blade (Warrior Awakening): Colossal Golden Greatsword + Ground Fissures + Holy Cross Flash
      awakeningAnimRef.current = {
        active: true,
        classId: 'warrior',
        startTime: performance.now(),
        targetX: monsterX,
        targetY: monsterY,
        groundY: groundY,
      };
      // Ground fissure cracks
      const fissureCracks: { x: number; y: number }[][] = [];
      for (let c = 0; c < 5; c++) {
        const crackPath: { x: number; y: number }[] = [{ x: monsterX, y: groundY }];
        let curX = monsterX;
        let curY = groundY;
        const cAngle = (c / 5) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        for (let s = 0; s < 4; s++) {
          curX += Math.cos(cAngle) * (20 + Math.random() * 15);
          curY += Math.sin(cAngle) * (10 + Math.random() * 8);
          crackPath.push({ x: curX, y: curY });
        }
        fissureCracks.push(crackPath);
      }
      fissuresRef.current.push({
        id: `fis_${Date.now()}`,
        originX: monsterX,
        originY: groundY,
        cracks: fissureCracks,
        color: '#fbbf24',
        life: 0,
        maxLife: 0.75,
      });

      // Impact shockwaves
      setTimeout(() => {
        spawnShockwave(monsterX, groundY, 140, 480, '#fef08a', 0.42, 10);
        spawnShockwave(monsterX, monsterY, 100, 380, '#ffffff', 0.9, 8);
        spawnDirectionalSparks(monsterX, groundY - 20, 45, '#fbbf24', -Math.PI * 0.5, 2.2, 12, groundY);
      }, 260);
    }

    // =======================================
    // 🔮 MAGE SKILLS (Launched accurately from staffTipX, staffTipY)
    // =======================================
    else if (type === 'magic_missile') {
      // 1. Magic Missile: 3 double-helix homing comets from staff tip
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          projectilesRef.current.push({
            id: `mm_${Date.now()}_${i}`,
            type: 'magic_missile',
            startX: staffTipX,
            startY: staffTipY + (i - 1) * 14,
            targetX: monsterX,
            targetY: monsterY + (i - 1) * 18,
            currentX: staffTipX,
            currentY: staffTipY + (i - 1) * 14,
            progress: 0,
            speed: 0.055,
            color: '#38bdf8',
            size: 10,
            waveOffset: (i - 1) * 22,
            wavePhase: i * 1.8,
            trail: [],
          });
        }, i * 65);
      }
    } else if (type === 'fireball') {
      // 2. Fireball: Swirling magma core launched from staff tip -> giant dome explosion
      projectilesRef.current.push({
        id: `fb_${Date.now()}`,
        type: 'fireball',
        startX: staffTipX,
        startY: staffTipY,
        targetX: monsterX,
        targetY: monsterY,
        currentX: staffTipX,
        currentY: staffTipY,
        progress: 0,
        speed: 0.046,
        color: '#f97316',
        size: 20,
        trail: [],
      });
    } else if (type === 'ice_spear') {
      // 3. Ice Spear: Rotating faceted crystalline lance from staff tip -> frost nova shrapnel
      projectilesRef.current.push({
        id: `is_${Date.now()}`,
        type: 'ice_spear',
        startX: staffTipX,
        startY: staffTipY,
        targetX: monsterX,
        targetY: monsterY,
        currentX: staffTipX,
        currentY: staffTipY,
        progress: 0,
        speed: 0.058,
        color: '#67e8f9',
        size: 16,
        trail: [],
      });
    } else if (type === 'chain_lightning') {
      // 4. Chain Lightning: Branching plasma bolts from staff tip & sky to monster
      for (let bolt = 0; bolt < 3; bolt++) {
        setTimeout(() => {
          const startX = bolt === 0 ? staffTipX : monsterX + (Math.random() - 0.5) * 60;
          const startY = bolt === 0 ? staffTipY : -20;
          const endX = monsterX + (Math.random() - 0.5) * 30;
          const endY = monsterY + (Math.random() - 0.5) * 30;

          const { main, branches } = generateLightning(startX, startY, endX, endY, 42, 5, 0.35);
          lightningRef.current.push({
            id: `cl_${Date.now()}_${bolt}`,
            segments: main,
            branches: branches,
            color: '#818cf8',
            coreColor: '#ffffff',
            life: 0,
            maxLife: 0.22,
            width: 3.2,
          });

          spawnShockwave(endX, endY, 55, 380, '#38bdf8', 0.8, 5);
          spawnDirectionalSparks(endX, endY, 16, '#c084fc', Math.random() * Math.PI * 2, 2.5, 8.5, groundY);
        }, bolt * 80);
      }
    } else if (type === 'meteor') {
      // 5. Meteor: Fiery celestial asteroid diagonal plunge
      projectilesRef.current.push({
        id: `met_${Date.now()}`,
        type: 'meteor',
        startX: monsterX - 220,
        startY: -60,
        targetX: monsterX,
        targetY: groundY - 10,
        currentX: monsterX - 220,
        currentY: -60,
        progress: 0,
        speed: 0.042,
        color: '#ef4444',
        size: 38,
        trail: [],
      });
    } else if (type === 'arcane_storm') {
      // 6. Arcane Storm: 5 sequential cosmic stardust pillar explosions
      for (let s = 0; s < 5; s++) {
        setTimeout(() => {
          const px = monsterX + (Math.random() - 0.5) * 50;
          const py = monsterY + (Math.random() - 0.5) * 40;
          spawnShockwave(px, py, 60, 420, '#c084fc', 0.6, 6);
          spawnDirectionalSparks(px, py, 15, '#e879f9', -Math.PI * 0.5, 1.8, 8.5, groundY);
        }, s * 55);
      }
    } else if (type === 'blizzard') {
      // 5. Blizzard: Multi-layer Cryo Blizzard vortex
      for (let s = 0; s < 4; s++) {
        setTimeout(() => {
          spawnShockwave(monsterX + (Math.random() - 0.5) * 40, groundY - 10, 80 + s * 10, 320, '#67e8f9', 0.45, 5);
          spawnDirectionalSparks(monsterX, groundY - 20, 14, '#a5f3fc', Math.random() * Math.PI * 2, 2.0, 7, groundY);
        }, s * 70);
      }
    } else if (type === 'arcane_orb') {
      // 6. Arcane Orb: Large slow-moving violet piercing orb from staff tip
      projectilesRef.current.push({
        id: `ao_${Date.now()}`,
        type: 'arcane_nova',
        startX: staffTipX,
        startY: staffTipY,
        targetX: monsterX,
        targetY: monsterY,
        currentX: staffTipX,
        currentY: staffTipY,
        progress: 0,
        speed: 0.038,
        color: '#c084fc',
        size: 24,
        trail: [],
      });
    } else if (type === 'thunder_strike') {
      // 7. Thunder Strike: Single-target massive sky lightning bolt
      const { main, branches } = generateLightning(monsterX, -40, monsterX, monsterY, 40, 5, 0.35);
      lightningRef.current.push({
        id: `ts_${Date.now()}`,
        segments: main,
        branches: branches,
        color: '#fbbf24',
        coreColor: '#ffffff',
        life: 0,
        maxLife: 0.28,
        width: 4.5,
      });
      spawnShockwave(monsterX, monsterY, 90, 460, '#fbbf24', 0.85, 8);
      spawnDirectionalSparks(monsterX, monsterY, 30, '#fef08a', Math.PI * 0.5, 2.4, 11, groundY);
    } else if (type === 'frost_nova') {
      // 8. Frost Nova: Instant radial ice crystal shockwave
      spawnShockwave(monsterX, monsterY, 110, 480, '#38bdf8', 0.9, 8);
      spawnDirectionalSparks(monsterX, monsterY, 26, '#e0f2fe', 0, 3.14, 8.5, groundY);
    } else if (type === 'flame_pillar') {
      // 9. Flame Pillar: Erupting ground fire column
      spawnShockwave(monsterX, groundY, 85, 380, '#f97316', 0.42, 8);
      spawnDirectionalSparks(monsterX, groundY, 32, '#ea580c', -Math.PI * 0.5, 2.2, 10, groundY);
    } else if (type === 'gravity_well') {
      // 10. Gravity Well: Inward black hole vortex
      spawnShockwave(monsterX, monsterY, 95, 350, '#9333ea', 0.9, 8);
      spawnDirectionalSparks(monsterX, monsterY, 24, '#c084fc', 0, 3.14, 7, groundY);
    } else if (type === 'mana_burst') {
      // 11. Mana Burst: Concentrated prismatic energy explosion
      spawnShockwave(monsterX, monsterY, 115, 520, '#a855f7', 0.85, 9);
      spawnDirectionalSparks(monsterX, monsterY, 34, '#f0abfc', Math.random() * Math.PI * 2, 2.8, 10, groundY);
    } else if (type === 'arcane_familiar') {
      // 12. Arcane Familiar: Orbiting glowing wisp around hero shooting sub-bolts
      for (let f = 0; f < 3; f++) {
        setTimeout(() => {
          projectilesRef.current.push({
            id: `af_${Date.now()}_${f}`,
            type: 'magic_missile',
            startX: heroX + 25,
            startY: heroY - 30,
            targetX: monsterX,
            targetY: monsterY + (f - 1) * 15,
            currentX: heroX + 25,
            currentY: heroY - 30,
            progress: 0,
            speed: 0.075,
            color: '#e879f9',
            size: 9,
            trail: [],
          });
        }, f * 100);
      }
    } else if (type === 'absolute_zero') {
      // 14. Absolute Zero (Mage Awakening 2): Time freeze + Glacier shatter
      awakeningAnimRef.current = {
        active: true,
        classId: 'mage',
        startTime: performance.now(),
        targetX: monsterX,
        targetY: monsterY,
        groundY: groundY,
      };
      spawnShockwave(monsterX, monsterY, 160, 520, '#06b6d4', 0.9, 12);
      spawnShockwave(monsterX, groundY, 140, 420, '#bae6fd', 0.45, 10);
      spawnDirectionalSparks(monsterX, monsterY, 55, '#ffffff', 0, 3.14, 11, groundY);
    } else if (type === 'astral_cataclysm' || (isAwakeningCasting && classId === 'mage')) {
      // 7. Astral Cataclysm (Mage Awakening): Cosmic Gate + Starlight Bombardment + Supernova
      awakeningAnimRef.current = {
        active: true,
        classId: 'mage',
        startTime: performance.now(),
        targetX: monsterX,
        targetY: monsterY,
        groundY: groundY,
      };

      // 4 mini meteors bombarding
      for (let m = 0; m < 4; m++) {
        setTimeout(() => {
          projectilesRef.current.push({
            id: `astral_star_${Date.now()}_${m}`,
            type: 'magic_missile',
            startX: monsterX - 120 + m * 50,
            startY: -30,
            targetX: monsterX + (m - 1.5) * 24,
            targetY: monsterY + (Math.random() - 0.5) * 20,
            currentX: monsterX - 120 + m * 50,
            currentY: -30,
            progress: 0,
            speed: 0.075,
            color: '#c084fc',
            size: 14,
            trail: [],
          });
        }, m * 60);
      }

      // Grand Supernova Shockwave
      setTimeout(() => {
        spawnShockwave(monsterX, monsterY, 150, 480, '#f43f5e', 0.9, 10);
        spawnShockwave(monsterX, groundY, 130, 390, '#c084fc', 0.45, 8);
        spawnDirectionalSparks(monsterX, monsterY, 50, '#38bdf8', Math.random() * Math.PI * 2, 3.14, 11, groundY);
      }, 340);
    }
  }, [activeSkillVfx, isAwakeningCasting, classId]);

  // ==========================================
  // Trigger 3-Stage Basic Attack Combo VFX (Warrior & Mage — Synchronized with Attack Speed & Contact Delay)
  // ==========================================
  useEffect(() => {
    if (!basicAttackEvent) return;
    if (lastBasicEventIdRef.current === basicAttackEvent.id) return;
    lastBasicEventIdRef.current = basicAttackEvent.id;

    const { staffTipX, staffTipY, bladeOriginX, bladeOriginY, monsterX, monsterY, groundY } = getAnchors();
    const { comboStep, classId: atkClass, contactDelayMs } = basicAttackEvent;

    const defaultContact =
      atkClass === 'mage'
        ? comboStep === 1
          ? 170
          : comboStep === 2
          ? 190
          : 230
        : comboStep === 1
        ? 120
        : comboStep === 2
        ? 150
        : 190;
    const contactMs = contactDelayMs ? Math.max(70, contactDelayMs) : defaultContact;

    if (atkClass === 'warrior') {
      if (comboStep === 1) {
        // ⚔️ Warrior Combo 1 (횡베기): Short wind-up blade glint -> Horizontal crescent slash synced with contactMs
        setTimeout(() => {
          slashesRef.current.push({
            id: `w_basic1_${Date.now()}`,
            x: monsterX - 6,
            y: monsterY,
            radius: 82,
            startAngle: -Math.PI * 0.72,
            endAngle: Math.PI * 0.22,
            maxThickness: 22,
            color: '#38bdf8',
            glowColor: '#0284c7',
            life: 0,
            maxLife: 0.19,
            rotation: 0.10,
          });
          spawnShockwave(monsterX, monsterY, 44, 340, '#bae6fd', 0.85, 3.5);
          spawnDirectionalSparks(monsterX, monsterY, 16, '#38bdf8', Math.PI * 0.18, 1.0, 8.2, groundY);
        }, contactMs);
      } else if (comboStep === 2) {
        // ⚔️ Warrior Combo 2 (올려베기): Counter-rotation dip -> Upward rising golden slash + afterimage echo synced with contactMs
        setTimeout(() => {
          slashesRef.current.push({
            id: `w_basic2_${Date.now()}`,
            x: monsterX + 4,
            y: monsterY - 4,
            radius: 88,
            startAngle: Math.PI * 0.78,
            endAngle: -Math.PI * 0.28,
            maxThickness: 25,
            color: '#fbbf24',
            glowColor: '#d97706',
            life: 0,
            maxLife: 0.21,
            rotation: -0.34,
          });
          // Upward trailing afterimage arc
          slashesRef.current.push({
            id: `w_basic2_echo_${Date.now()}`,
            x: monsterX - 2,
            y: monsterY + 4,
            radius: 76,
            startAngle: Math.PI * 0.72,
            endAngle: -Math.PI * 0.22,
            maxThickness: 14,
            color: '#fef08a',
            glowColor: '#f59e0b',
            life: 0,
            maxLife: 0.17,
            rotation: -0.34,
          });
          spawnShockwave(monsterX, monsterY - 4, 58, 370, '#fde047', 0.82, 4.5);
          spawnDirectionalSparks(monsterX, monsterY, 20, '#fbbf24', -Math.PI * 0.38, 1.2, 9.0, groundY);
        }, contactMs);
      } else {
        // 💥 Warrior Combo 3 (지면 강타 & X자 피니시): Power charge -> Leap -> Ground slam + X-cross blade explosion + Ground shockwave + Dust/Debris
        const waveLaunchMs = Math.max(25, Math.round(contactMs * 0.38));
        const slamImpactMs = contactMs;
        const flightSec = Math.max(0.05, (contactMs - waveLaunchMs) / 1000);

        // Power charge sparks at hero blade origin
        spawnDirectionalSparks(bladeOriginX, bladeOriginY, 8, '#fbbf24', -Math.PI * 0.5, 1.6, 5.5, groundY);

        setTimeout(() => {
          projectilesRef.current.push({
            id: `w_basic3_wave_${Date.now()}`,
            type: 'sword_wave',
            startX: bladeOriginX,
            startY: bladeOriginY,
            targetX: monsterX,
            targetY: monsterY,
            currentX: bladeOriginX,
            currentY: bladeOriginY,
            progress: 0,
            speed: 0.12,
            flightDuration: flightSec,
            color: '#f97316',
            size: 24,
            trail: [],
          });
        }, waveLaunchMs);

        setTimeout(() => {
          // X-Cross Slash 1 (Top-Left to Bottom-Right)
          slashesRef.current.push({
            id: `w_basic3a_${Date.now()}`,
            x: monsterX,
            y: monsterY,
            radius: 96,
            startAngle: -Math.PI * 0.84,
            endAngle: Math.PI * 0.34,
            maxThickness: 28,
            color: '#f97316',
            glowColor: '#ea580c',
            life: 0,
            maxLife: 0.25,
            rotation: 0.38,
          });
          // X-Cross Slash 2 (Top-Right to Bottom-Left)
          slashesRef.current.push({
            id: `w_basic3b_${Date.now()}`,
            x: monsterX,
            y: monsterY,
            radius: 92,
            startAngle: Math.PI * 0.84,
            endAngle: -Math.PI * 0.34,
            maxThickness: 25,
            color: '#fbbf24',
            glowColor: '#d97706',
            life: 0,
            maxLife: 0.25,
            rotation: -0.38,
          });

          // Ground slam fissure cracks under monster feet
          const fissureCracks: { x: number; y: number }[][] = [];
          for (let c = 0; c < 3; c++) {
            const crackPath: { x: number; y: number }[] = [{ x: monsterX, y: groundY }];
            let curX = monsterX;
            let curY = groundY;
            const cAngle = (c / 3) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
            for (let s = 0; s < 3; s++) {
              curX += Math.cos(cAngle) * (18 + Math.random() * 14);
              curY += Math.sin(cAngle) * (8 + Math.random() * 6);
              crackPath.push({ x: curX, y: curY });
            }
            fissureCracks.push(crackPath);
          }
          fissuresRef.current.push({
            id: `fis_w3_${Date.now()}`,
            originX: monsterX,
            originY: groundY,
            cracks: fissureCracks,
            color: '#f97316',
            life: 0,
            maxLife: 0.45,
          });

          // Twin ground & torso shockwaves + upward dust/debris sparks
          spawnShockwave(monsterX, groundY, 88, 440, '#fbbf24', 0.42, 7);
          spawnShockwave(monsterX, monsterY, 68, 390, '#ef4444', 0.85, 5);
          spawnDirectionalSparks(monsterX, groundY - 8, 28, '#f97316', -Math.PI * 0.5, 2.0, 10.5, groundY);
        }, slamImpactMs);

        // High-Speed Blade After-Image (검기 잔상)
        setTimeout(() => {
          slashesRef.current.push({
            id: `w_basic3_ghost_${Date.now()}`,
            x: monsterX + 3,
            y: monsterY,
            radius: 106,
            startAngle: -Math.PI * 0.78,
            endAngle: Math.PI * 0.28,
            maxThickness: 16,
            color: '#fef08a',
            glowColor: '#f97316',
            life: 0,
            maxLife: 0.18,
            rotation: 0.35,
          });
        }, slamImpactMs + 30);
      }
    } else {
      // 🔮 Mage 3-Stage Arcane Bolt Combo (Exact Staff-Tip Anchor -> Monster Torso Sync)
      if (comboStep === 1) {
        // 1타 (비전 볼트): Staff mana concentration ring -> Arcane bolt flight arriving at contactMs
        const launchMs = Math.max(25, Math.round(contactMs * 0.36));
        const flightSec = Math.max(0.055, (contactMs - launchMs) / 1000);

        // Staff tip mana charge pulse
        spawnShockwave(staffTipX, staffTipY, 24, 240, '#38bdf8', 1.0, 3);

        setTimeout(() => {
          const { staffTipX, staffTipY, monsterX, monsterY } = getAnchors();
          projectilesRef.current.push({
            id: `m_basic1_${Date.now()}`,
            type: 'mage_bolt',
            startX: staffTipX,
            startY: staffTipY,
            targetX: monsterX,
            targetY: monsterY,
            currentX: staffTipX,
            currentY: staffTipY,
            progress: 0,
            speed: 0.12,
            flightDuration: flightSec,
            color: '#38bdf8',
            size: 13,
            trail: [],
          });
        }, launchMs);
      } else if (comboStep === 2) {
        // 2타 (트윈 나선탄): Enhanced staff glow -> Double-helix twin mana bolts arriving at contactMs
        const launchMs = Math.max(30, Math.round(contactMs * 0.38));
        const flightSec = Math.max(0.06, (contactMs - launchMs) / 1000);

        spawnShockwave(staffTipX, staffTipY, 30, 260, '#c084fc', 1.0, 3.5);

        setTimeout(() => {
          const { staffTipX, staffTipY, monsterX, monsterY } = getAnchors();
          [-22, 22].forEach((offset, idx) => {
            projectilesRef.current.push({
              id: `m_basic2_${Date.now()}_${idx}`,
              type: 'magic_missile',
              startX: staffTipX,
              startY: staffTipY + (idx === 0 ? -6 : 6),
              targetX: monsterX,
              targetY: monsterY,
              currentX: staffTipX,
              currentY: staffTipY,
              progress: 0,
              speed: 0.115,
              flightDuration: flightSec,
              color: idx === 0 ? '#38bdf8' : '#c084fc',
              size: 11.5,
              waveOffset: offset,
              wavePhase: idx * Math.PI,
              trail: [],
            });
          });
        }, launchMs);
      } else {
        // 3타 (비전 노바): Levitation + surrounding mana convergence -> Large Arcane Nova sphere -> Circular nova detonation at contactMs
        const launchMs = Math.max(35, Math.round(contactMs * 0.40));
        const flightSec = Math.max(0.065, (contactMs - launchMs) / 1000);

        // Converging mana charge rings at elevated staff tip
        spawnShockwave(staffTipX, staffTipY - 12, 38, 280, '#a855f7', 1.0, 4.5);
        spawnDirectionalSparks(staffTipX, staffTipY - 12, 10, '#e879f9', 0, Math.PI * 2, 4.5, groundY);

        setTimeout(() => {
          const { staffTipX, staffTipY, monsterX, monsterY } = getAnchors();
          projectilesRef.current.push({
            id: `m_basic3_${Date.now()}`,
            type: 'arcane_nova',
            startX: staffTipX,
            startY: staffTipY,
            targetX: monsterX,
            targetY: monsterY,
            currentX: staffTipX,
            currentY: staffTipY,
            progress: 0,
            speed: 0.10,
            flightDuration: flightSec,
            color: '#a855f7',
            size: 21,
            trail: [],
          });
        }, launchMs);
      }
    }
  }, [basicAttackEvent]);

  // ==========================================
  // Trigger Active Pet Companion Projectile VFX (Synced to Pet Rig attackOrigin)
  // ==========================================
  useEffect(() => {
    if (!petAttackEvent) return;
    if (lastPetEventIdRef.current === petAttackEvent.id) return;
    lastPetEventIdRef.current = petAttackEvent.id;

    const petId = petAttackEvent.petId;
    const petColor = petId.includes('fox')
      ? '#f97316'
      : petId.includes('fairy')
      ? '#34d399'
      : petId.includes('cat')
      ? '#c084fc'
      : petId.includes('dragon')
      ? '#ef4444'
      : '#38bdf8';

    const projType: ActiveProjectile['type'] = petId.includes('dragon')
      ? 'fireball'
      : petId.includes('cat')
      ? 'sword_wave'
      : 'magic_missile';

    // Launch projectile at 80ms when pet rig reaches AttackExecute apex using live attackOrigin
    setTimeout(() => {
      const { petX, petY, monsterX, monsterY } = getAnchors();
      projectilesRef.current.push({
        id: `pet_proj_${petAttackEvent.id}`,
        type: projType,
        startX: petX,
        startY: petY,
        targetX: monsterX,
        targetY: monsterY + 4,
        currentX: petX,
        currentY: petY,
        progress: 0,
        speed: 0.11,
        flightDuration: 0.16,
        color: petColor,
        size: petId.includes('dragon') ? 13 : 11,
        waveOffset: projType === 'magic_missile' ? -14 : undefined,
        wavePhase: 0.5,
        trail: [],
      });
    }, 80);

    // Impact at 240ms exactly synchronized with App.tsx damage application
    setTimeout(() => {
      const { monsterX, monsterY, groundY } = getAnchors();
      spawnShockwave(monsterX, monsterY + 4, 48, 340, petColor, 0.85, 3.5);
      spawnDirectionalSparks(monsterX, monsterY + 4, 14, petColor, 0, 2.0, 7.5, groundY);
    }, 240);
  }, [petAttackEvent]);

  // ==========================================
  // Trigger Contact Impact Sparks on Monster Hit
  // ==========================================
  useEffect(() => {
    if (!isMonsterHit || isMonsterDefeated || castingSkillId) return;
    const { monsterX, monsterY, groundY } = getAnchors();
    const count = classId === 'warrior' ? 16 : 12;
    const color = classId === 'warrior' ? '#fbbf24' : '#38bdf8';

    spawnDirectionalSparks(
      monsterX,
      monsterY,
      count,
      color,
      classId === 'warrior' ? Math.PI * 0.75 : 0,
      1.5,
      8.5,
      groundY
    );
  }, [isMonsterHit, isMonsterDefeated, classId]);

  // ==========================================
  // Trigger Monster Death (Defeat) Particle Dispersal Burst
  // ==========================================
  useEffect(() => {
    if (isMonsterDefeated && !prevMonsterDefeatedRef.current) {
      prevMonsterDefeatedRef.current = true;
      const { monsterX, monsterY, groundY } = getAnchors();

      // Expanding vanish shockwave + ground soul ring
      spawnShockwave(monsterX, monsterY, 76, 360, '#fde047', 0.85, 5);
      spawnShockwave(monsterX, groundY - 6, 84, 340, '#f97316', 0.42, 4);

      // Ascending golden-amber soul dispersal particles
      spawnDirectionalSparks(monsterX, monsterY, 20, '#fbbf24', -Math.PI * 0.5, 2.6, 8.0, groundY);
    } else if (!isMonsterDefeated && prevMonsterDefeatedRef.current) {
      prevMonsterDefeatedRef.current = false;
    }
  }, [isMonsterDefeated]);

  // ==========================================
  // Trigger Celestial Prestige Ascension & Star Motes VFX
  // ==========================================
  useEffect(() => {
    if (!prestigeVfxEvent) return;
    if (lastPrestigeEventIdRef.current === prestigeVfxEvent.id) return;
    lastPrestigeEventIdRef.current = prestigeVfxEvent.id;

    const { heroX, heroY, groundY } = getAnchors();
    prestigeVfxRef.current = {
      id: prestigeVfxEvent.id,
      startTime: performance.now(),
      duration: 2000,
      heroX,
      heroY,
      groundY,
    };

    // Ascending radiant sparks and star motes
    for (let i = 0; i < 48; i++) {
      sparksRef.current.push({
        x: heroX + (Math.random() - 0.5) * 44,
        y: groundY - Math.random() * 25,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -(4.0 + Math.random() * 5.0),
        life: 0,
        maxLife: 45 + Math.floor(Math.random() * 35),
        color: i % 2 === 0 ? '#fbbf24' : '#c084fc',
        coreColor: '#ffffff',
        width: 2.8 + Math.random() * 2.0,
        gravity: -0.05,
        drag: 0.985,
        bounceGroundY: 9999,
        bouncesLeft: 0,
      });
    }

    // Expanding celestial ground shockwaves
    shockwavesRef.current.push({
      x: heroX,
      y: groundY,
      currentRadius: 10,
      maxRadius: 150,
      speed: 4.8,
      thickness: 4.5,
      color: '#fbbf24',
      aspectY: 0.42,
      life: 0,
      maxLife: 35,
    });
    shockwavesRef.current.push({
      x: heroX,
      y: groundY,
      currentRadius: 10,
      maxRadius: 120,
      speed: 3.6,
      thickness: 3.5,
      color: '#a855f7',
      aspectY: 0.42,
      life: 0,
      maxLife: 32,
    });
  }, [prestigeVfxEvent]);

  // ==========================================
  // Trigger Dungeon Dedicated Canvas 2D VFX (Zero Text Emojis)
  // ==========================================
  useEffect(() => {
    if (!dungeonVfxEvent) return;
    if (lastDungeonEventIdRef.current === dungeonVfxEvent.id) return;
    lastDungeonEventIdRef.current = dungeonVfxEvent.id;

    const { heroX, heroY, monsterX, monsterY, groundY } = getAnchors();

    if (dungeonVfxEvent.type === 'gold_burst') {
      // Golden Goblin defeated: fountain of spinning Canvas 2D gold coins + golden shockwave
      spawnShockwave(monsterX, monsterY, 72, 420, '#fbbf24', 0.75, 5);
      spawnDirectionalSparks(monsterX, monsterY, 16, '#fde047', -Math.PI * 0.5, 2.2, 8.5, groundY);

      for (let i = 0; i < 12; i++) {
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
        const speed = 5.5 + Math.random() * 5.0;
        coinsRef.current.push({
          x: monsterX + (Math.random() - 0.5) * 20,
          y: monsterY - 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.0,
          radius: 6 + Math.random() * 3.5,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: 10 + Math.random() * 8,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.25,
          groundY,
          bouncesLeft: 2,
        });
      }
    } else if (dungeonVfxEvent.type === 'wave_clear') {
      // Training Forest wave clear: emerald spirit rings + ascending green motes
      spawnShockwave(monsterX, groundY, 110, 440, '#10b981', 0.45, 6);
      spawnShockwave(heroX, heroY, 85, 380, '#34d399', 0.85, 4.5);
      spawnDirectionalSparks(monsterX, monsterY, 22, '#6ee7b7', -Math.PI * 0.5, 2.6, 9.0, groundY);
    } else if (dungeonVfxEvent.type === 'ruins_clear') {
      // Ancient Ruins boss defeated: arcane crystal burst + twin shockwaves
      spawnShockwave(monsterX, monsterY, 125, 460, '#a855f7', 0.8, 7);
      spawnShockwave(monsterX, groundY, 140, 480, '#38bdf8', 0.45, 6);
      spawnDirectionalSparks(monsterX, monsterY, 32, '#c084fc', -Math.PI * 0.5, 3.0, 10.5, groundY);
      spawnDirectionalSparks(monsterX, monsterY, 18, '#fbbf24', 0, 3.14, 8.5, groundY);
    }
  }, [dungeonVfxEvent]);

  // ==========================================
  // Trigger Equipment Summon Canvas 2D VFX
  // ==========================================
  useEffect(() => {
    if (!summonVfxEvent) return;
    if (lastSummonEventIdRef.current === summonVfxEvent.id) return;
    lastSummonEventIdRef.current = summonVfxEvent.id;

    const { heroX, heroY, groundY } = getAnchors();
    summonVfxRef.current = {
      id: summonVfxEvent.id,
      rarity: summonVfxEvent.rarity,
      startTime: performance.now(),
      duration: summonVfxEvent.rarity === 'mythic' ? 1600 : summonVfxEvent.rarity === 'legendary' ? 1400 : 1100,
      heroX,
      heroY,
    };

    const colorByRarity: Record<EquipmentRarity, string> = {
      common: '#cbd5e1',
      rare: '#38bdf8',
      epic: '#c084fc',
      legendary: '#fbbf24',
      mythic: '#f43f5e',
    };
    const col = colorByRarity[summonVfxEvent.rarity] || '#38bdf8';
    spawnShockwave(heroX, heroY, summonVfxEvent.rarity === 'mythic' ? 130 : 90, 420, col, 0.75, 5);
    spawnDirectionalSparks(
      heroX,
      heroY,
      summonVfxEvent.rarity === 'mythic' ? 28 : summonVfxEvent.rarity === 'legendary' ? 20 : 12,
      col,
      -Math.PI * 0.5,
      2.6,
      8.5,
      groundY
    );
  }, [summonVfxEvent]);

  // ==========================================
  // Trigger Chapter 4 Boss Pattern Canvas 2D VFX (Zero Text Emojis)
  // ==========================================
  useEffect(() => {
    if (!bossPatternVfxEvent) return;
    if (lastBossPatternEventIdRef.current === bossPatternVfxEvent.id) return;
    lastBossPatternEventIdRef.current = bossPatternVfxEvent.id;

    const { heroX, heroY, monsterX, monsterY, groundY } = getAnchors();
    bossPatternAnimRef.current = {
      id: bossPatternVfxEvent.id,
      pattern: bossPatternVfxEvent.pattern,
      phase: bossPatternVfxEvent.phase,
      startTime: performance.now(),
      duration: bossPatternVfxEvent.phase === 'telegraph' ? 900 : 650,
      heroX,
      heroY,
      monsterX,
      monsterY,
      groundY,
    };

    if (bossPatternVfxEvent.phase === 'impact') {
      if (bossPatternVfxEvent.pattern === 'moonlight_shockwave') {
        spawnShockwave(monsterX, monsterY, 150, 480, '#818cf8', 0.6, 5.5);
        spawnShockwave(heroX, heroY, 95, 390, '#38bdf8', 0.75, 4);
        spawnDirectionalSparks(heroX, heroY, 18, '#a5b4fc', Math.PI, 2.2, 8.0, groundY);
      } else if (bossPatternVfxEvent.pattern === 'starlight_spear') {
        spawnShockwave(monsterX, monsterY, 125, 440, '#fbbf24', 0.65, 4.5);
        spawnShockwave(heroX, heroY, 110, 430, '#38bdf8', 0.8, 5);
        spawnDirectionalSparks(heroX, heroY, 22, '#67e8f9', Math.PI, 2.5, 9.0, groundY);
      } else if (bossPatternVfxEvent.pattern === 'crystal_explosion') {
        spawnShockwave(heroX, groundY, 145, 500, '#e879f9', 0.44, 7.5);
        spawnShockwave(heroX, heroY, 120, 440, '#38bdf8', 0.85, 5.5);
        spawnDirectionalSparks(heroX, groundY - 14, 26, '#f472b6', -Math.PI * 0.5, 3.0, 10.0, groundY);
        const crystalCracks: { x: number; y: number }[][] = [];
        for (let c = 0; c < 5; c++) {
          const ang = (c / 5) * Math.PI * 2 + 0.2;
          crystalCracks.push([
            { x: heroX, y: groundY },
            { x: heroX + Math.cos(ang) * 28, y: groundY + Math.sin(ang) * 10 },
            { x: heroX + Math.cos(ang + 0.15) * 52, y: groundY + Math.sin(ang + 0.15) * 15 },
          ]);
        }
        fissuresRef.current.push({
          id: `fis_ce_${Date.now()}`,
          originX: heroX,
          originY: groundY,
          cracks: crystalCracks,
          color: '#e879f9',
          life: 0,
          maxLife: 0.8,
        });
      } else {
        // shadow_drop impact slam at hero position
        spawnShockwave(heroX, groundY, 130, 460, '#a855f7', 0.45, 7);
        spawnShockwave(heroX, heroY, 105, 410, '#c084fc', 0.8, 5);
        spawnDirectionalSparks(heroX, groundY - 12, 24, '#e879f9', -Math.PI * 0.5, 2.8, 9.5, groundY);
        const shadowCracks: { x: number; y: number }[][] = [];
        for (let c = 0; c < 4; c++) {
          const ang = (c / 4) * Math.PI * 2 + 0.35;
          shadowCracks.push([
            { x: heroX, y: groundY },
            { x: heroX + Math.cos(ang) * 26, y: groundY + Math.sin(ang) * 9 },
            { x: heroX + Math.cos(ang + 0.25) * 48, y: groundY + Math.sin(ang + 0.25) * 14 },
          ]);
        }
        fissuresRef.current.push({
          id: `fis_sd_${Date.now()}`,
          originX: heroX,
          originY: groundY,
          cracks: shadowCracks,
          color: '#7c3aed',
          life: 0,
          maxLife: 0.75,
        });
      }
    } else {
      const isGroundAoE =
        bossPatternVfxEvent.pattern === 'shadow_drop' ||
        bossPatternVfxEvent.pattern === 'crystal_explosion';
      spawnShockwave(
        isGroundAoE ? heroX : monsterX,
        isGroundAoE ? groundY : monsterY,
        78,
        250,
        bossPatternVfxEvent.pattern === 'crystal_explosion'
          ? '#e879f9'
          : bossPatternVfxEvent.pattern === 'starlight_spear'
          ? '#fbbf24'
          : bossPatternVfxEvent.pattern === 'shadow_drop'
          ? '#c084fc'
          : '#7dd3fc',
        0.45,
        3
      );
    }
  }, [bossPatternVfxEvent]);


  // ==========================================
  // Main Canvas Render Loop (60 FPS)
  // ==========================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let compact = false;
    let hudBottom = 0;
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvasRectRef.current = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      }
      const targetW = Math.round(rect.width);
      const targetH = Math.round(rect.height);
      compact = window.innerWidth <= 767;
      hudBottom = compact
        ? canvas.closest('.mobile-frame')?.querySelector('.game-top-hud')?.getBoundingClientRect().bottom ?? 0
        : 0;
      if (targetW > 0 && targetH > 0 && (canvas.width !== targetW || canvas.height !== targetH)) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };
    resizeCanvas();
    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(resizeCanvas);
      resizeObs.observe(canvas);
    }
    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('scroll', resizeCanvas, { capture: true, passive: true });

    // Prevent delta-time spike or particle backlog when returning from a background tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        lastTimeRef.current = performance.now();
        if (sparksRef.current.length > 60) {
          sparksRef.current.splice(0, sparksRef.current.length - 60);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Initialize ambient particles (capped lower on narrow mobile viewports)
    ambientParticlesRef.current = [];
    const isMobileViewport = (canvas.width || window.innerWidth) < 640;
    const ambientCount =
      ambientType === 'starlight_crystals'
        ? isMobileViewport
          ? 12
          : 18
        : isMobileViewport
        ? 14
        : 20;
    for (let i = 0; i < ambientCount; i++) {
      ambientParticlesRef.current.push({
        x: Math.random() * (canvas.width || 800),
        y: Math.random() * (canvas.height || 600),
        vx:
          ambientType === 'marsh_mist' || ambientType === 'starlight_crystals'
            ? (Math.random() - 0.5) * 0.32 + 0.12
            : (Math.random() - 0.5) * 0.6 + 0.35,
        vy:
          ambientType === 'marsh_mist' || ambientType === 'starlight_crystals'
            ? -(Math.random() * 0.24 + 0.08)
            : Math.random() * 0.45 + 0.25,
        life: Math.random() * 5,
        maxLife: 8,
        size: Math.random() * 4 + 2,
        color:
          ambientType === 'maple_leaves'
            ? '#ef4444'
            : ambientType === 'water_orbs'
            ? '#38bdf8'
            : ambientType === 'boss_embers'
            ? '#f97316'
            : ambientType === 'starlight_crystals'
            ? i % 3 === 0
              ? '#67e8f9'
              : i % 3 === 1
              ? '#f472b6'
              : '#fde047'
            : ambientType === 'marsh_mist'
            ? i % 2 === 0
              ? '#a5b4fc'
              : '#67e8f9'
            : '#4ade80',
        alpha:
          ambientType === 'marsh_mist' || ambientType === 'starlight_crystals'
            ? Math.random() * 0.45 + 0.2
            : Math.random() * 0.6 + 0.25,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.04,
      });
    }

    const choreography = createCombatFx();
    const render = (time: number) => {
      const dt = Math.max(0.001, Math.min(0.05, (time - lastTimeRef.current) / 1000));
      lastTimeRef.current = time;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 🛡️ Long-run Memory Safety Caps (Prevents unbounded growth under extreme multi-hit / idle conditions)
      if (sparksRef.current.length > 150) {
        sparksRef.current.splice(0, sparksRef.current.length - 120);
      }
      if (shockwavesRef.current.length > 25) {
        shockwavesRef.current.splice(0, shockwavesRef.current.length - 20);
      }
      if (projectilesRef.current.length > 35) {
        projectilesRef.current.splice(0, projectilesRef.current.length - 25);
      }
      if (slashesRef.current.length > 25) {
        slashesRef.current.splice(0, slashesRef.current.length - 15);
      }

      // ----------------------------------------------------
      // 1. Draw Ambient Particles (Natural Blending)
      // ----------------------------------------------------
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < ambientParticlesRef.current.length; i++) {
        const p = ambientParticlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (p.x > canvas.width + 20) p.x = -20;
        if (p.x < -20) p.x = canvas.width + 20;
        if (p.y > canvas.height + 20) p.y = -20;
        if (p.y < -20) p.y = canvas.height + 20;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (ambientType === 'maple_leaves') {
          // Sharp Japanese maple leaf petal
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.5);
          ctx.lineTo(p.size * 0.8, -p.size * 0.3);
          ctx.lineTo(p.size * 1.6, 0);
          ctx.lineTo(p.size * 0.5, p.size * 0.8);
          ctx.lineTo(0, p.size * 1.5);
          ctx.lineTo(-p.size * 0.5, p.size * 0.8);
          ctx.lineTo(-p.size * 1.6, 0);
          ctx.lineTo(-p.size * 0.8, -p.size * 0.3);
          ctx.closePath();
          ctx.fill();
        } else if (ambientType === 'starlight_crystals') {
          const r = p.size * 0.95;
          // Soft prism diamond crystal mote (no shadowBlur)
          ctx.globalAlpha = p.alpha * 0.24;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.35);
          ctx.lineTo(r * 0.8, 0);
          ctx.lineTo(0, r * 1.35);
          ctx.lineTo(-r * 0.8, 0);
          ctx.closePath();
          ctx.fill();
        } else if (ambientType === 'water_orbs' || ambientType === 'marsh_mist') {
          const r = ambientType === 'marsh_mist' ? p.size * 0.9 : p.size;
          // Soft outer halo without expensive per-particle shadowBlur
          ctx.globalAlpha = p.alpha * 0.28;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Green Forest Willow Leaf
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.8, p.size * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ----------------------------------------------------
      // SWITCH TO ADDITIVE (LIGHTER) BLENDING FOR ALL ENERGY EFFECTS!
      // ----------------------------------------------------
      ctx.globalCompositeOperation = 'lighter';

      // ----------------------------------------------------
      // 1.5. Celestial Prestige Ascension Pillar & Ground Runic Star
      // ----------------------------------------------------
      if (prestigeVfxRef.current) {
        const pv = prestigeVfxRef.current;
        const elapsed = performance.now() - pv.startTime;
        if (elapsed >= pv.duration) {
          prestigeVfxRef.current = null;
        } else {
          const progress = elapsed / pv.duration;
          const alpha = progress < 0.2 ? progress / 0.2 : progress > 0.7 ? (1 - progress) / 0.3 : 1;

          ctx.save();
          // A. Ascending Celestial Light Pillar (Top to Ground)
          const pillarWidth = 56 + Math.sin(progress * Math.PI) * 20;
          const beamGrad = ctx.createLinearGradient(pv.heroX, 0, pv.heroX, pv.groundY);
          beamGrad.addColorStop(0, `rgba(251, 191, 36, ${0.15 * alpha})`);
          beamGrad.addColorStop(0.35, `rgba(251, 191, 36, ${0.45 * alpha})`);
          beamGrad.addColorStop(0.7, `rgba(168, 85, 247, ${0.4 * alpha})`);
          beamGrad.addColorStop(1, `rgba(251, 191, 36, ${0.75 * alpha})`);

          ctx.fillStyle = beamGrad;
          ctx.fillRect(pv.heroX - pillarWidth / 2, 0, pillarWidth, pv.groundY);

          // B. Inner Bright Core Beam
          const coreWidth = pillarWidth * 0.35;
          const coreGrad = ctx.createLinearGradient(pv.heroX, 0, pv.heroX, pv.groundY);
          coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.2 * alpha})`);
          coreGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.65 * alpha})`);
          coreGrad.addColorStop(1, `rgba(255, 255, 255, ${0.9 * alpha})`);
          ctx.fillStyle = coreGrad;
          ctx.fillRect(pv.heroX - coreWidth / 2, 0, coreWidth, pv.groundY);

          // C. Rotating Runic Star Circle on Ground
          const circleRadius = 55 + Math.sin(progress * Math.PI) * 10;
          const rotation = (elapsed / 1000) * 1.6;
          ctx.save();
          ctx.translate(pv.heroX, pv.groundY);
          ctx.scale(1, 0.42); // Ground perspective ellipse
          ctx.rotate(rotation);
          ctx.strokeStyle = `rgba(251, 191, 36, ${0.75 * alpha})`;
          ctx.lineWidth = 2.5;

          // Outer circle
          ctx.beginPath();
          ctx.arc(0, 0, circleRadius, 0, Math.PI * 2);
          ctx.stroke();

          // Inner concentric circle
          ctx.beginPath();
          ctx.arc(0, 0, circleRadius * 0.7, 0, Math.PI * 2);
          ctx.stroke();

          // Runic 6-pointed Star (Hexagram)
          for (let t = 0; t < 2; t++) {
            const offset = (t * Math.PI) / 3;
            ctx.beginPath();
            for (let k = 0; k < 3; k++) {
              const theta = offset + (k * 2 * Math.PI) / 3;
              const rx = Math.cos(theta) * circleRadius * 0.95;
              const ry = Math.sin(theta) * circleRadius * 0.95;
              if (k === 0) ctx.moveTo(rx, ry);
              else ctx.lineTo(rx, ry);
            }
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
        }
      }

      // ----------------------------------------------------
      // 1.6. Equipment Summon Ritual Canvas 2D VFX
      // ----------------------------------------------------
      if (summonVfxRef.current) {
        const sv = summonVfxRef.current;
        const elapsed = performance.now() - sv.startTime;
        if (elapsed >= sv.duration) {
          summonVfxRef.current = null;
        } else {
          drawEquipmentSummonRitual(
            ctx,
            sv.heroX,
            sv.heroY,
            sv.rarity,
            elapsed / sv.duration,
            elapsed / 1000,
            1.0
          );
        }
      }

      // ----------------------------------------------------
      // 2. Ground Fissure Cracks

      // ----------------------------------------------------
      for (let i = fissuresRef.current.length - 1; i >= 0; i--) {
        const fis = fissuresRef.current[i];
        fis.life += dt;
        if (fis.life >= fis.maxLife) {
          fissuresRef.current.splice(i, 1);
          continue;
        }

        const alpha = 1 - fis.life / fis.maxLife;
        ctx.save();
        ctx.strokeStyle = fis.color;
        ctx.lineWidth = 6.5 * alpha;
        ctx.globalAlpha = alpha * 0.28;

        for (const crack of fis.cracks) {
          ctx.beginPath();
          ctx.moveTo(crack[0].x, crack[0].y);
          for (let c = 1; c < crack.length; c++) {
            ctx.lineTo(crack[c].x, crack[c].y);
          }
          ctx.stroke();
        }

        ctx.lineWidth = 3.5 * alpha;
        ctx.globalAlpha = alpha;
        for (const crack of fis.cracks) {
          ctx.beginPath();
          ctx.moveTo(crack[0].x, crack[0].y);
          for (let c = 1; c < crack.length; c++) {
            ctx.lineTo(crack[c].x, crack[c].y);
          }
          ctx.stroke();
        }

        // Inner white-hot lava core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2 * alpha;
        for (const crack of fis.cracks) {
          ctx.beginPath();
          ctx.moveTo(crack[0].x, crack[0].y);
          for (let c = 1; c < crack.length; c++) {
            ctx.lineTo(crack[c].x, crack[c].y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // ----------------------------------------------------
      // 3. Cinematic Awakening Special Renderers
      // ----------------------------------------------------
      if (awakeningAnimRef.current && awakeningAnimRef.current.active) {
        const awk = awakeningAnimRef.current;
        const elapsed = (time - awk.startTime) / 1000;

        if (elapsed > 0.9) {
          awakeningAnimRef.current.active = false;
        } else {
          ctx.save();
          // Warrior: Descending Greatsword & Golden Runes
          if (awk.classId === 'warrior') {
            const swordProg = Math.min(1, elapsed / 0.28);
            const swordY = -120 + (awk.targetY + 120) * Math.pow(swordProg, 3);

            // Magic summoning ground circle
            const circleAlpha = Math.max(0, 1 - Math.abs(elapsed - 0.3) * 2);
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3;
            ctx.globalAlpha = circleAlpha;
            ctx.beginPath();
            ctx.ellipse(awk.targetX, awk.groundY, 90, 36, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Inner runic star
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let a = 0; a < 6; a++) {
              const th = (a / 6) * Math.PI * 2 + elapsed * 2;
              const px = awk.targetX + Math.cos(th) * 70;
              const py = awk.groundY + Math.sin(th) * 28;
              if (a === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();

            // Holy Greatsword (Descending then Planted into Ground with Golden Aura)
            if (elapsed < 0.72) {
              const plantY = awk.groundY - 35;
              const curSwordY = elapsed < 0.28 ? (-140 + (plantY + 140) * Math.pow(swordProg, 3)) : plantY;
              const fadeAlpha = elapsed > 0.58 ? (1 - (elapsed - 0.58) / 0.14) : 1;
              ctx.save();
              ctx.globalAlpha = fadeAlpha;
              ctx.translate(awk.targetX, curSwordY);

              // Glowing golden blade body (Majestic 170px tall runic greatsword, zero shadowBlur)
              ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
              ctx.beginPath();
              ctx.moveTo(0, 86);
              ctx.lineTo(-28, -100);
              ctx.lineTo(28, -100);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.moveTo(0, 78); // sharp tip
              ctx.lineTo(-20, -96);
              ctx.lineTo(20, -96);
              ctx.closePath();
              ctx.fill();

              // Pure white cutting core
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.moveTo(0, 72);
              ctx.lineTo(-8, -90);
              ctx.lineTo(8, -90);
              ctx.closePath();
              ctx.fill();

              // Cross guard
              ctx.fillStyle = '#f59e0b';
              ctx.fillRect(-38, -102, 76, 14);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(-10, -102, 20, 14);
              ctx.restore();
            }

            // Cross flash on impact (0.26s to 0.56s)
            if (elapsed >= 0.26 && elapsed < 0.56) {
              const flashAlpha = 1 - (elapsed - 0.26) / 0.30;
              ctx.save();
              ctx.globalAlpha = flashAlpha;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 10 * flashAlpha;

              // Horizontal ray
              ctx.beginPath();
              ctx.moveTo(awk.targetX - 220, awk.targetY);
              ctx.lineTo(awk.targetX + 220, awk.targetY);
              ctx.stroke();

              // Vertical ray
              ctx.lineWidth = 16 * flashAlpha;
              ctx.beginPath();
              ctx.moveTo(awk.targetX, awk.targetY - 260);
              ctx.lineTo(awk.targetX, awk.groundY + 30);
              ctx.stroke();
              ctx.restore();
            }
          }
          // Mage: Astral Magic Gate & Supernova
          else {
            const gateAlpha = Math.max(0, 1 - Math.abs(elapsed - 0.35) * 2);
            ctx.save();
            ctx.globalAlpha = gateAlpha;
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 3.5;

            // Cosmic Gate Ring
            ctx.beginPath();
            ctx.ellipse(awk.targetX, awk.targetY, 110, 85, elapsed * 1.5, 0, Math.PI * 2);
            ctx.stroke();

            // Inner Constellation Rays
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = '#ffffff';
            ctx.beginPath();
            for (let a = 0; a < 8; a++) {
              const th = (a / 8) * Math.PI * 2 - elapsed * 2;
              ctx.moveTo(awk.targetX, awk.targetY);
              ctx.lineTo(awk.targetX + Math.cos(th) * 90, awk.targetY + Math.sin(th) * 70);
            }
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        }
      }

      // ----------------------------------------------------
      // 3.5. 6-Stage Bespoke Skill Animations (28 Skills Distinct Visuals, Zero shadowBlur)
      // ----------------------------------------------------
      for (let i = skillSequencesRef.current.length - 1; i >= 0; i--) {
        const seq = skillSequencesRef.current[i];
        const elapsed = performance.now() - seq.startTime;
        if (elapsed >= seq.duration) {
          skillSequencesRef.current.splice(i, 1);
          continue;
        }
        const prog = Math.max(0, Math.min(1, elapsed / seq.duration));
        const fade = prog < 0.15 ? prog / 0.15 : prog > 0.78 ? (1 - prog) / 0.22 : 1;

        ctx.save();
        // Stage 1-2: Cast Start & Anticipation Sigil at Weapon / Staff Tip (0.00 ~ 0.28 prog)
        if (prog < 0.32) {
          const castAlpha = (1 - prog / 0.32) * 0.85;
          const isMageSkill =
            seq.type === 'magic_missile' ||
            seq.type === 'fireball' ||
            seq.type === 'ice_spear' ||
            seq.type === 'chain_lightning' ||
            seq.type === 'blizzard' ||
            seq.type === 'arcane_orb' ||
            seq.type === 'thunder_strike' ||
            seq.type === 'frost_nova' ||
            seq.type === 'flame_pillar' ||
            seq.type === 'gravity_well' ||
            seq.type === 'mana_burst' ||
            seq.type === 'arcane_familiar' ||
            seq.type === 'astral_cataclysm' ||
            seq.type === 'absolute_zero' ||
            seq.type === 'meteor';
          const ox = isMageSkill ? seq.staffTipX : seq.bladeOriginX;
          const oy = isMageSkill ? seq.staffTipY : seq.bladeOriginY;
          const sigilR = 16 + prog * 45;
          ctx.strokeStyle = isMageSkill ? `rgba(192, 132, 252, ${castAlpha})` : `rgba(251, 191, 36, ${castAlpha})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(ox, oy, sigilR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Skill-Specific Signature Geometry (Stages 3-6: Release -> Travel -> Impact -> Recovery)
        if (seq.type === 'shield_bash') {
          const t = Math.min(1, prog * 1.6);
          const sx = seq.bladeOriginX + (seq.monsterX - seq.bladeOriginX) * t;
          const sy = seq.bladeOriginY + (seq.monsterY - seq.bladeOriginY) * t;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.globalAlpha = fade;
          ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -32);
          ctx.lineTo(26, -16);
          ctx.lineTo(26, 14);
          ctx.lineTo(0, 34);
          ctx.lineTo(-26, 14);
          ctx.lineTo(-26, -16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (seq.type === 'iron_fortress') {
          ctx.save();
          ctx.translate(seq.heroX, seq.heroY);
          ctx.globalAlpha = fade * 0.85;
          ctx.strokeStyle = '#fbbf24';
          ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
          ctx.lineWidth = 3;
          const r = 64 + Math.sin(prog * Math.PI) * 8;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const th = (k / 6) * Math.PI * 2 + prog * 1.4;
            const px = Math.cos(th) * r;
            const py = Math.sin(th) * r * 0.88;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (seq.type === 'blood_thirst') {
          // Siphon blood orbs curving from monster back to hero
          for (let b = 0; b < 5; b++) {
            const bp = Math.max(0, Math.min(1, (prog - b * 0.08) * 1.45));
            if (bp <= 0 || bp >= 1) continue;
            const bx = seq.monsterX + (seq.heroX - seq.monsterX) * bp;
            const by = seq.monsterY + (seq.heroY - seq.monsterY) * bp - Math.sin(bp * Math.PI) * (36 + b * 8);
            ctx.fillStyle = `rgba(239, 68, 68, ${fade * 0.9})`;
            ctx.beginPath();
            ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fecaca';
            ctx.beginPath();
            ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (seq.type === 'execution') {
          // Descending crimson guillotine blade
          const drop = Math.min(1, prog * 2.1);
          const gy = seq.monsterY - 150 * (1 - drop * drop);
          ctx.save();
          ctx.translate(seq.monsterX, gy);
          ctx.globalAlpha = fade;
          ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
          ctx.strokeStyle = '#fecaca';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-26, -70);
          ctx.lineTo(26, -70);
          ctx.lineTo(32, 10);
          ctx.lineTo(0, 62);
          ctx.lineTo(-32, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (seq.type === 'phantom_blade') {
          // 5 Spectral violet swords plunging in a fan above monster
          for (let s = 0; s < 5; s++) {
            const sp = Math.max(0, Math.min(1, (prog - s * 0.09) * 1.7));
            if (sp <= 0) continue;
            const angleOffset = (s - 2) * 0.26;
            const startX = seq.monsterX + Math.sin(angleOffset) * 85;
            const startY = seq.monsterY - 110 - Math.cos(angleOffset) * 20;
            const curX = startX + (seq.monsterX - startX) * sp;
            const curY = startY + (seq.monsterY - startY) * sp;
            const ang = Math.atan2(seq.monsterY - startY, seq.monsterX - startX);
            ctx.save();
            ctx.translate(curX, curY);
            ctx.rotate(ang);
            ctx.globalAlpha = (1 - sp * 0.5) * fade;
            ctx.fillStyle = s % 2 === 0 ? '#c084fc' : '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(24, 0);
            ctx.lineTo(-18, -6);
            ctx.lineTo(-12, 0);
            ctx.lineTo(-18, 6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        } else if (seq.type === 'whirlwind') {
          // 3-tier spinning cyclone funnel around monster
          for (let ring = 0; ring < 4; ring++) {
            const ry = seq.groundY - ring * 26 - prog * 18;
            const rx = 28 + ring * 16 + Math.sin(prog * Math.PI * 3 + ring) * 6;
            ctx.strokeStyle = ring % 2 === 0 ? `rgba(52, 211, 153, ${fade * 0.8})` : `rgba(251, 191, 36, ${fade * 0.85})`;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(seq.monsterX, ry, rx, rx * 0.32, 0, prog * 8 + ring, prog * 8 + ring + Math.PI * 1.45);
            ctx.stroke();
          }
        } else if (seq.type === 'flame_sword' || seq.type === 'power_slash') {
          // Swirling fire-dragon ring & rising flame tongues
          ctx.strokeStyle = `rgba(249, 115, 22, ${fade * 0.85})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(seq.monsterX, seq.monsterY, 42 + prog * 34, -Math.PI * 0.7 + prog * 4, Math.PI * 0.5 + prog * 4);
          ctx.stroke();
        } else if (seq.type === 'blizzard') {
          // Diagonal ice-needle hailstorm & ground frost sigil
          ctx.strokeStyle = `rgba(103, 232, 249, ${fade * 0.85})`;
          ctx.lineWidth = 2.4;
          for (let n = 0; n < 10; n++) {
            const np = ((prog * 2.2 + n * 0.13) % 1);
            const nx = seq.monsterX - 55 + n * 12 + np * 28;
            const ny = seq.monsterY - 120 + np * 135;
            ctx.beginPath();
            ctx.moveTo(nx - 6, ny - 14);
            ctx.lineTo(nx + 6, ny + 14);
            ctx.stroke();
          }
        } else if (seq.type === 'frost_nova' || seq.type === 'absolute_zero') {
          // Expanding 8-point crystalline frost star
          const maxR = seq.type === 'absolute_zero' ? 115 : 76;
          const r = maxR * Math.sin(Math.min(1, prog * 1.4) * (Math.PI / 2));
          ctx.save();
          ctx.translate(seq.monsterX, seq.monsterY);
          ctx.rotate(prog * 0.6);
          ctx.globalAlpha = fade;
          ctx.strokeStyle = '#e0f2fe';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let p = 0; p < 16; p++) {
            const rad = p % 2 === 0 ? r : r * 0.38;
            const th = (p / 16) * Math.PI * 2;
            const px = Math.cos(th) * rad;
            const py = Math.sin(th) * rad;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (seq.type === 'flame_pillar') {
          // Towering volcanic fire column erupting from groundY
          const colH = 185 * Math.sin(Math.min(1, prog * 1.5) * (Math.PI / 2));
          const colW = 36 * (1 - prog * 0.25);
          const grad = ctx.createLinearGradient(seq.monsterX, seq.groundY, seq.monsterX, seq.groundY - colH);
          grad.addColorStop(0, `rgba(254, 240, 138, ${fade * 0.95})`);
          grad.addColorStop(0.55, `rgba(249, 115, 22, ${fade * 0.85})`);
          grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.rect(seq.monsterX - colW, seq.groundY - colH, colW * 2, colH);
          ctx.fill();
        } else if (seq.type === 'gravity_well') {
          // Dark-matter event horizon + inward spiral accretion arms
          const r = 68 * (1 - prog * 0.45);
          ctx.save();
          ctx.translate(seq.monsterX, seq.monsterY);
          ctx.globalAlpha = fade;
          for (let arm = 0; arm < 3; arm++) {
            ctx.strokeStyle = arm % 2 === 0 ? '#a855f7' : '#38bdf8';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            const baseAng = (arm / 3) * Math.PI * 2 - prog * 9;
            ctx.arc(0, 0, Math.max(8, r), baseAng, baseAng + Math.PI * 0.9);
            ctx.stroke();
          }
          ctx.fillStyle = '#090d16';
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 18 * Math.sin(prog * Math.PI), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (seq.type === 'mana_burst') {
          // High-energy prismatic arcane beam from staffTip to monster + focusing lens rings
          const beamAlpha = fade;
          ctx.save();
          ctx.globalAlpha = beamAlpha * 0.38;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 28 * beamAlpha;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(seq.staffTipX, seq.staffTipY);
          ctx.lineTo(seq.monsterX, seq.monsterY);
          ctx.stroke();

          ctx.globalAlpha = beamAlpha;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 12 * beamAlpha;
          ctx.beginPath();
          ctx.moveTo(seq.staffTipX, seq.staffTipY);
          ctx.lineTo(seq.monsterX, seq.monsterY);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5 * beamAlpha;
          ctx.beginPath();
          ctx.moveTo(seq.staffTipX, seq.staffTipY);
          ctx.lineTo(seq.monsterX, seq.monsterY);
          ctx.stroke();
          ctx.restore();
        } else if (seq.type === 'arcane_familiar') {
          // Orbiting winged starlight wisp above hero
          const fx = seq.heroX + 14 + Math.cos(prog * Math.PI * 4) * 14;
          const fy = seq.heroY - 56 + Math.sin(prog * Math.PI * 4) * 8;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.globalAlpha = fade;
          ctx.fillStyle = '#f0abfc';
          ctx.beginPath();
          ctx.ellipse(-10, 0, 9, 5, -0.4, 0, Math.PI * 2);
          ctx.ellipse(10, 0, 9, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // ----------------------------------------------------
      // 4. Procedural Tapered Blade Slashes
      // ----------------------------------------------------
      for (let i = slashesRef.current.length - 1; i >= 0; i--) {
        const slash = slashesRef.current[i];
        slash.life += dt;
        if (slash.life >= slash.maxLife) {
          slashesRef.current.splice(i, 1);
          continue;
        }

        const prog = slash.life / slash.maxLife;
        const alpha = 1 - prog;

        ctx.save();
        ctx.translate(slash.x, slash.y);
        ctx.rotate(slash.rotation);
        // Basic combo arcs use desktop radii. Scale about the actual strike anchor.
        if (compact && slash.id.startsWith('w_basic')) {
          const factor = canvas.height <= 700 ? .54 : .77;
          ctx.scale(factor, factor);
        }

        // Outer Soft Halo Pass (Additive Lighter without shadowBlur cost)
        ctx.globalAlpha = alpha * 0.28;
        ctx.fillStyle = slash.glowColor;
        drawTaperedCrescentPath(
          ctx,
          0,
          0,
          slash.radius,
          slash.startAngle,
          slash.endAngle,
          slash.maxThickness * 1.65,
          prog
        );
        ctx.fill();

        // Outer Neon Blade Pass
        ctx.globalAlpha = alpha;
        ctx.fillStyle = slash.color;
        drawTaperedCrescentPath(
          ctx,
          0,
          0,
          slash.radius,
          slash.startAngle,
          slash.endAngle,
          slash.maxThickness,
          prog
        );
        ctx.fill();

        // Inner Pure White Laser Core Pass
        ctx.fillStyle = '#ffffff';
        drawTaperedCrescentPath(
          ctx,
          0,
          0,
          slash.radius,
          slash.startAngle,
          slash.endAngle,
          slash.maxThickness * 0.42,
          prog
        );
        ctx.fill();

        ctx.restore();
      }

      // ----------------------------------------------------
      // 5. Supersonic Shockwave Rings
      // ----------------------------------------------------
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.life += dt;
        sw.currentRadius += sw.speed * dt;

        if (sw.currentRadius >= sw.maxRadius || sw.life >= sw.maxLife) {
          shockwavesRef.current.splice(i, 1);
          continue;
        }

        const prog = sw.currentRadius / sw.maxRadius;
        const alpha = Math.max(0, 1 - prog);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = sw.color;
        const safeRx = Math.max(0.5, sw.currentRadius);
        const safeRy = Math.max(0.5, sw.currentRadius * sw.aspectY);
        const baseLw = sw.thickness * (1 - prog * 0.7);
        ctx.beginPath();
        ctx.ellipse(sw.x, sw.y, safeRx, safeRy, 0, 0, Math.PI * 2);

        // Soft outer aura ring
        ctx.globalAlpha = alpha * 0.28;
        ctx.lineWidth = baseLw * 2.1;
        ctx.stroke();

        // Crisp main ring
        ctx.globalAlpha = alpha;
        ctx.lineWidth = baseLw;
        ctx.stroke();

        // Inner white ring for high energy
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, sw.thickness * 0.3 * (1 - prog));
        ctx.stroke();
        ctx.restore();
      }

      // ----------------------------------------------------
      // 6. Branching Midpoint Lightning Bolts
      // ----------------------------------------------------
      for (let i = lightningRef.current.length - 1; i >= 0; i--) {
        const lb = lightningRef.current[i];
        lb.life += dt;
        if (lb.life >= lb.maxLife) {
          lightningRef.current.splice(i, 1);
          continue;
        }

        const alpha = (1 - lb.life / lb.maxLife) * (Math.random() > 0.15 ? 1 : 0.3); // High-frequency flicker
        ctx.save();
        ctx.globalAlpha = alpha;

        // Outer Aura Pass
        ctx.strokeStyle = lb.color;
        ctx.beginPath();
        for (const seg of lb.segments) {
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
        }
        for (const branch of lb.branches) {
          for (const seg of branch) {
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
          }
        }
        ctx.globalAlpha = alpha * 0.32;
        ctx.lineWidth = lb.width * 2.2;
        ctx.stroke();
        ctx.globalAlpha = alpha;
        ctx.lineWidth = lb.width;
        ctx.stroke();

        // Inner Pure White Core
        ctx.strokeStyle = lb.coreColor;
        ctx.lineWidth = Math.max(1, lb.width * 0.35);
        ctx.stroke();
        ctx.restore();
      }

      // ----------------------------------------------------
      // 6.5. Chapter 4 Boss Pattern Telegraph & Impact Geometry
      // ----------------------------------------------------
      if (bossPatternAnimRef.current) {
        const bp = bossPatternAnimRef.current;
        const elapsed = performance.now() - bp.startTime;
        if (elapsed >= bp.duration) {
          bossPatternAnimRef.current = null;
        } else {
          const prog = elapsed / bp.duration;
          ctx.save();
          if (bp.pattern === 'moonlight_shockwave') {
            if (bp.phase === 'telegraph') {
              const alpha = 0.35 + Math.sin(prog * Math.PI * 4) * 0.25;
              const r = 34 + prog * 28;
              ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(bp.monsterX, bp.monsterY, r, Math.PI * 0.35, Math.PI * 1.65);
              ctx.stroke();
            } else {
              const curX = bp.monsterX + (bp.heroX - bp.monsterX) * Math.min(1, prog * 1.25);
              const curY = bp.monsterY + (bp.heroY - bp.monsterY) * Math.min(1, prog * 1.25);
              const fade = 1 - prog;
              ctx.strokeStyle = `rgba(129, 140, 248, ${fade * 0.32})`;
              ctx.lineWidth = 14 * fade + 4;
              ctx.beginPath();
              ctx.arc(curX, curY, 44, Math.PI * 0.55, Math.PI * 1.45);
              ctx.stroke();

              ctx.strokeStyle = `rgba(165, 180, 252, ${fade})`;
              ctx.lineWidth = 8 * fade + 2;
              ctx.beginPath();
              ctx.arc(curX, curY, 44, Math.PI * 0.55, Math.PI * 1.45);
              ctx.stroke();

              ctx.strokeStyle = `rgba(224, 242, 254, ${fade})`;
              ctx.lineWidth = 3 * fade + 1;
              ctx.beginPath();
              ctx.moveTo(bp.monsterX, bp.monsterY);
              ctx.lineTo(curX, curY);
              ctx.stroke();
            }
          } else if (bp.pattern === 'shadow_drop') {
            if (bp.phase === 'telegraph') {
              const alpha = 0.4 + Math.sin(prog * Math.PI * 4) * 0.25;
              const r = 46 * (1 - prog * 0.35);
              ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`;
              ctx.fillStyle = `rgba(88, 28, 135, ${alpha * 0.45})`;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(bp.heroX, bp.groundY, r, r * 0.32, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else {
              const dropY = bp.heroY - 220 * (1 - Math.min(1, prog * 1.7)) + (bp.groundY - bp.heroY) * 0.4;
              const fade = 1 - prog;
              const grad = ctx.createLinearGradient(bp.heroX, dropY - 120, bp.heroX, bp.groundY + 12);
              grad.addColorStop(0, 'rgba(168, 85, 247, 0)');
              grad.addColorStop(0.5, `rgba(192, 132, 252, ${0.8 * fade})`);
              grad.addColorStop(1, `rgba(232, 121, 249, ${0.95 * fade})`);
              ctx.fillStyle = grad;
              ctx.fillRect(bp.heroX - 24, Math.max(0, dropY - 120), 48, bp.groundY - Math.max(0, dropY - 120) + 10);

              ctx.fillStyle = `rgba(168, 85, 247, ${fade})`;
              ctx.beginPath();
              ctx.arc(bp.heroX, Math.min(bp.groundY, dropY), 18 * fade + 6, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (bp.pattern === 'starlight_spear') {
            if (bp.phase === 'telegraph') {
              const alpha = 0.45 + Math.sin(prog * Math.PI * 4) * 0.25;
              const r = 36 + prog * 24;
              ctx.strokeStyle = `rgba(253, 224, 71, ${alpha})`;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(bp.monsterX, bp.monsterY, r, 0, Math.PI * 2);
              ctx.stroke();
              // 4-point converging star telegraph
              ctx.strokeStyle = `rgba(103, 232, 249, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(bp.monsterX - r * 1.2, bp.monsterY);
              ctx.lineTo(bp.monsterX + r * 1.2, bp.monsterY);
              ctx.moveTo(bp.monsterX, bp.monsterY - r * 1.2);
              ctx.lineTo(bp.monsterX, bp.monsterY + r * 1.2);
              ctx.stroke();
            } else {
              const flight = Math.min(1, prog * 1.35);
              const curX = bp.monsterX + (bp.heroX - bp.monsterX) * flight;
              const curY = bp.monsterY + (bp.heroY - bp.monsterY) * flight;
              const fade = 1 - prog;
              const angle = Math.atan2(bp.heroY - bp.monsterY, bp.heroX - bp.monsterX);
              ctx.translate(curX, curY);
              ctx.rotate(angle);
              // Soft outer prism glow + crisp starlight lance head
              ctx.fillStyle = `rgba(56, 189, 248, ${fade * 0.4})`;
              ctx.beginPath();
              ctx.moveTo(32, 0);
              ctx.lineTo(-28, -14);
              ctx.lineTo(-18, 0);
              ctx.lineTo(-28, 14);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = `rgba(254, 240, 138, ${fade})`;
              ctx.beginPath();
              ctx.moveTo(26, 0);
              ctx.lineTo(-20, -7);
              ctx.lineTo(-12, 0);
              ctx.lineTo(-20, 7);
              ctx.closePath();
              ctx.fill();
            }
          } else {
            // crystal_explosion (Chapter 5 Boss Phase 2 AoE)
            if (bp.phase === 'telegraph') {
              const alpha = 0.45 + Math.sin(prog * Math.PI * 4) * 0.25;
              const r = 52 * (1 - prog * 0.25);
              ctx.strokeStyle = `rgba(232, 121, 249, ${alpha})`;
              ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.26})`;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.ellipse(bp.heroX, bp.groundY, r, r * 0.34, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else {
              const fade = 1 - prog;
              const spikeH = 95 * Math.sin(Math.min(1, prog * 1.4) * (Math.PI / 2));
              const offsets = [-24, 0, 24];
              offsets.forEach((ox, idx) => {
                const h = idx === 1 ? spikeH : spikeH * 0.78;
                ctx.fillStyle = idx % 2 === 0 ? `rgba(103, 232, 249, ${fade * 0.85})` : `rgba(232, 121, 249, ${fade * 0.9})`;
                ctx.beginPath();
                ctx.moveTo(bp.heroX + ox, bp.groundY - h);
                ctx.lineTo(bp.heroX + ox - 11, bp.groundY + 4);
                ctx.lineTo(bp.heroX + ox + 11, bp.groundY + 4);
                ctx.closePath();
                ctx.fill();
              });
            }
          }
          ctx.restore();
        }
      }

      // ----------------------------------------------------
      // 7. Projectile Flight Physics & Impact Splices
      // ----------------------------------------------------
      for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
        const proj = projectilesRef.current[i];
        if (proj.flightDuration && proj.flightDuration > 0) {
          proj.progress += dt / proj.flightDuration;
        } else {
          proj.progress += proj.speed * (dt * 60);
        }

        let curX = proj.startX + (proj.targetX - proj.startX) * proj.progress;
        let curY = proj.startY + (proj.targetY - proj.startY) * proj.progress;

        // Helix Sine Wave for Magic Missiles
        if (proj.type === 'magic_missile' && proj.waveOffset !== undefined) {
          const wave = Math.sin(proj.progress * Math.PI * 3 + (proj.wavePhase || 0));
          curY += wave * proj.waveOffset * (1 - proj.progress);
        }

        proj.currentX = curX;
        proj.currentY = curY;

        // Add trail point
        proj.trail.push({ x: curX, y: curY, alpha: 1, size: proj.size });
        if (proj.trail.length > 10) proj.trail.shift();

        // Draw Motion Trail
        ctx.save();
        for (let t = 0; t < proj.trail.length; t++) {
          const pt = proj.trail[t];
          pt.alpha *= 0.88;
          ctx.globalAlpha = pt.alpha * 0.6;
          ctx.fillStyle = proj.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (0.35 + (t / proj.trail.length) * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Draw Projectile Head
        ctx.save();
        ctx.fillStyle = proj.color;

        if (proj.type === 'sword_wave') {
          // Sharp sonic crescent blade flying forward
          ctx.translate(curX, curY);
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.size * 1.4, proj.size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.size * 0.9, proj.size * 0.25, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.type === 'ice_spear') {
          // Faceted diamond lance
          ctx.translate(curX, curY);
          const angle = Math.atan2(proj.targetY - proj.startY, proj.targetX - proj.startX);
          ctx.rotate(angle);
          ctx.beginPath();
          ctx.moveTo(proj.size * 1.5, 0);
          ctx.lineTo(-proj.size, -proj.size * 0.5);
          ctx.lineTo(-proj.size * 0.5, 0);
          ctx.lineTo(-proj.size, proj.size * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(proj.size * 1.2, 0);
          ctx.lineTo(-proj.size * 0.4, -proj.size * 0.2);
          ctx.lineTo(-proj.size * 0.4, proj.size * 0.2);
          ctx.closePath();
          ctx.fill();
        } else if (proj.type === 'meteor') {
          // Fiery meteor rock with blazing head
          ctx.beginPath();
          ctx.arc(curX, curY, proj.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(curX, curY, proj.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(curX, curY, proj.size * 0.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.type === 'arcane_nova') {
          // Swirling Arcane Nova Sphere (Mage 3-Combo Finisher)
          ctx.translate(curX, curY);
          // Outer soft glow halo
          ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 1.55, 0, Math.PI * 2);
          ctx.fill();

          // Outer rotating arcane ring
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.save();
          ctx.rotate(proj.progress * 16);
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.size * 1.28, proj.size * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Violet energy aura
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 0.92, 0, Math.PI * 2);
          ctx.fill();

          // Cyan-magenta inner core
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 0.65, 0, Math.PI * 2);
          ctx.fill();

          // Pure white starlight center
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 0.38, 0, Math.PI * 2);
          ctx.fill();
        } else if (proj.type === 'fireball') {
          // Swirling Magma Core Fireball
          ctx.translate(curX, curY);
          ctx.fillStyle = 'rgba(234, 88, 12, 0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 1.55, 0, Math.PI * 2);
          ctx.fill();

          // Outer swirling flame petals
          ctx.fillStyle = '#f97316';
          for (let f = 0; f < 6; f++) {
            const rot = f * (Math.PI / 3) + proj.progress * 14;
            ctx.save();
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.ellipse(proj.size * 0.7, 0, proj.size * 0.55, proj.size * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Molten gold sphere
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 0.85, 0, Math.PI * 2);
          ctx.fill();

          // White-hot plasma core
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, proj.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Sphere Comet Head (Magic Missile / Mage Bolt)
          ctx.beginPath();
          ctx.arc(curX, curY, proj.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(curX, curY, proj.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Check Impact Arrival
        if (proj.progress >= 1.0) {
          const { groundY } = getAnchors();

          if (proj.type === 'arcane_nova') {
            // Circular Nova Detonation + Multi-Ring Glow + Radial Particle Burst
            spawnShockwave(proj.targetX, proj.targetY, 92, 460, '#c084fc', 0.92, 7.5);
            spawnShockwave(proj.targetX, proj.targetY, 68, 360, '#38bdf8', 0.92, 5);
            spawnShockwave(proj.targetX, groundY, 84, 410, '#a855f7', 0.44, 5.5);
            spawnDirectionalSparks(proj.targetX, proj.targetY, 28, '#e879f9', 0, Math.PI * 2, 9.8, groundY);
          } else if (proj.type === 'fireball') {
            // Giant dome explosion
            spawnShockwave(proj.targetX, proj.targetY, 95, 450, '#f97316', 0.85, 8);
            spawnDirectionalSparks(proj.targetX, proj.targetY, 28, '#f97316', -Math.PI * 0.5, 2.2, 9.5, groundY);
          } else if (proj.type === 'ice_spear') {
            // Frost nova ring & ice shards
            spawnShockwave(proj.targetX, proj.targetY, 80, 420, '#67e8f9', 0.8, 6);
            spawnDirectionalSparks(proj.targetX, proj.targetY, 20, '#a5f3fc', 0, 3.14, 8, groundY);
          } else if (proj.type === 'sword_wave') {
            // Sonic wave impact
            spawnShockwave(proj.targetX, proj.targetY, 70, 480, '#10b981', 0.5, 6);
            spawnDirectionalSparks(proj.targetX, proj.targetY, 18, '#10b981', 0, 1.6, 8.5, groundY);
          } else if (proj.type === 'meteor') {
            // Deep crater explosion
            spawnShockwave(proj.targetX, groundY, 130, 450, '#ef4444', 0.45, 10);
            spawnDirectionalSparks(proj.targetX, groundY - 10, 36, '#fbbf24', -Math.PI * 0.5, 2.0, 11, groundY);
          } else {
            // Magic Missile / Bolt Starburst
            spawnShockwave(proj.targetX, proj.targetY, 45, 360, proj.color, 0.9, 4);
            spawnDirectionalSparks(proj.targetX, proj.targetY, 12, proj.color, 0, 3.14, 6.5, groundY);
          }

          projectilesRef.current.splice(i, 1);
        }
      }

      // ----------------------------------------------------
      // 8. Velocity-Stretched Physics Sparks with Ground Bounce & Offscreen Culling
      // ----------------------------------------------------
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const spk = sparksRef.current[i];
        spk.life += dt;
        if (
          spk.life >= spk.maxLife ||
          spk.x < -50 ||
          spk.x > canvas.width + 50 ||
          spk.y > canvas.height + 50
        ) {
          sparksRef.current.splice(i, 1);
          continue;
        }

        // Apply Physics
        spk.x += spk.vx;
        spk.y += spk.vy;
        spk.vy += spk.gravity;
        spk.vx *= spk.drag;
        spk.vy *= spk.drag;

        // Ground Bounce
        if (spk.y >= spk.bounceGroundY && spk.bouncesLeft > 0) {
          spk.y = spk.bounceGroundY;
          spk.vy = -Math.abs(spk.vy) * 0.52;
          spk.vx *= 0.75;
          spk.bouncesLeft--;
        }

        const alpha = Math.max(0, 1 - spk.life / spk.maxLife);
        const speed = Math.sqrt(spk.vx * spk.vx + spk.vy * spk.vy);
        const stretchLen = Math.min(28, speed * 2.6);

        // Calculate tail point along velocity vector
        const tailX = spk.x - (spk.vx / (speed || 1)) * stretchLen;
        const tailY = spk.y - (spk.vy / (speed || 1)) * stretchLen;

        ctx.save();
        ctx.strokeStyle = spk.color;
        ctx.lineCap = 'round';

        // Soft additive glow aura (lighter composite already active; avoids per-spark shadowBlur overhead)
        ctx.globalAlpha = alpha * 0.32;
        ctx.lineWidth = spk.width * alpha * 2.2;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(spk.x, spk.y);
        ctx.stroke();

        // Crisp Stretched Line
        ctx.globalAlpha = alpha;
        ctx.lineWidth = spk.width * alpha;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(spk.x, spk.y);
        ctx.stroke();

        // White-hot head spark
        ctx.fillStyle = spk.coreColor || '#ffffff';
        ctx.beginPath();
        ctx.arc(spk.x, spk.y, Math.max(0.8, spk.width * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ----------------------------------------------------
      // 9. Spinning Canvas 2D Gold Coins (Gold Mine Dungeon)
      // ----------------------------------------------------
      for (let i = coinsRef.current.length - 1; i >= 0; i--) {
        const coin = coinsRef.current[i];
        coin.life += dt;
        if (coin.life >= coin.maxLife) {
          coinsRef.current.splice(i, 1);
          continue;
        }

        coin.x += coin.vx;
        coin.y += coin.vy;
        coin.vy += 0.42; // gravity
        coin.vx *= 0.98;
        coin.spin += coin.spinSpeed * dt;

        if (coin.y >= coin.groundY && coin.bouncesLeft > 0) {
          coin.y = coin.groundY;
          coin.vy = -Math.abs(coin.vy) * 0.55;
          coin.vx *= 0.8;
          coin.bouncesLeft--;
        }

        const alpha = Math.max(0, 1 - Math.pow(coin.life / coin.maxLife, 1.6));
        const rx = Math.max(1.8, Math.abs(Math.cos(coin.spin)) * coin.radius);
        const ry = coin.radius;

        ctx.save();
        ctx.translate(coin.x, coin.y);

        // Soft golden halo without per-coin shadowBlur
        ctx.globalAlpha = alpha * 0.26;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer gold rim
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner embossed core
        if (rx > 3.2) {
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const attacker = combatAnchorRegistry.getMonsterAnchors();
      if (attacker?.strike && canvasRectRef.current) {
        const target = combatAnchorRegistry.getHeroAnchors();
        if (target) drawMonsterStrike(ctx, attacker, target, canvasRectRef.current);
      }

      const cast = authoredCast.current;
      const design = getCombatFxDesign(cast?.id);
      if (cast && design) {
        const elapsed = Date.now()-cast.start;
        const timing = skillVisualTiming(cast.awakening);
        if (elapsed<=timing.impact+timing.tail) {
          const hero = combatAnchorRegistry.getHeroAnchors('main_battle');
          const enemy = combatAnchorRegistry.getMonsterAnchors('main_battle');
          if (hero && enemy) {
            choreography.draw(ctx,{ key:cast.id+cast.start, design, elapsed, ...timing }, {
              tip:hero.classId==='mage'?hero.staffTip:hero.weaponTip,
              grip:hero.weaponGrip, target:enemy.bodyCenter, ground:enemy.groundContact, head:enemy.headCenter,
              face:combatFxFace(hero),
            }, {...(canvasRectRef.current ?? canvas.getBoundingClientRect()), compact, hudBottom});
          }
        }
      }
    };

    const unsubscribe = animationClock.subscribe(2, render);

    return () => {
      if (resizeObs) resizeObs.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', resizeCanvas, true);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubscribe();
    };
  }, [ambientType]);

  return (
    <canvas
      ref={canvasRef}
      className="battle-fx-canvas-layer"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 25,
        willChange: 'transform',
        transform: 'translateZ(0)',
      }}
    />
  );
};
