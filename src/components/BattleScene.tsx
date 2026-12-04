import { getCombatFxDesign } from '../utils/combatChoreographyFx';
import React from 'react';
import {
  CharacterStats,
  Equipment,
  EquipmentRarity,
  Monster,
  Pet,
  StageState,
  DamageNumberData,
  Skill,
  SkillEffectType,
  Quest,
  CharacterClassId,
  PromotionId,
  MonsterStatusEffect,
  ActiveDungeonRun,
  BossPatternType,
  BossPatternVfxEvent,
} from '../types/game';

import { RARITY_CONFIGS } from '../data/equipment';
import { DUNGEONS_DATA, getDungeonDifficultyConfig } from '../data/dungeons';
import { PlayerCharacter } from './PlayerCharacter';
import { EnemyCharacter } from './EnemyCharacter';
import { PetCompanion } from './PetCompanion';
import { DamageNumbers } from './DamageNumbers';
import { SkillVfxLayer } from './SkillVfxLayer';
import { SkillStatusHUD } from './SkillStatusHUD';
import { BattleFxCanvas } from './BattleFxCanvas';
import { getStageEnvironment } from '../data/stages';
import { Skull, Flame } from 'lucide-react';

export interface FloatingGoldDrop {
  id: string;
  gold: number;
}

export interface LootAlertData {
  id: string;
  item: Equipment;
}

interface BattleSceneProps {
  stats: CharacterStats;
  maxHp: number;
  monster: Monster;
  stage: StageState;
  activePet: Pet | null;
  equippedWeapon?: Equipment;
  isPlayerAttacking: boolean;
  isMonsterAttacking: boolean;
  isPlayerHit: boolean;
  isMonsterHit: boolean;
  isMonsterDefeated: boolean;
  damages: DamageNumberData[];
  onChallengeBoss: () => void;
  onRetreatToNormal: () => void;
  floatingGold?: FloatingGoldDrop[];
  lootAlert?: LootAlertData | null;
  stageNotice?: string | null;
  cpDelta?: { value: number; delta: number } | null;
  isHitStop?: boolean;
  screenShake?: 'none' | 'normal' | 'crit' | 'boss';
  skills?: Skill[];
  equippedSkillIds?: (string | null)[];
  skillCooldowns?: Record<string, number>;
  activeSkillVfx?: { id: string; type: SkillEffectType } | null;
  castingSkillId?: string | null;
  castStartedAt?: number;
  activeQuest?: Quest | null;
  onClaimQuest?: (questId: string) => void;
  classId?: CharacterClassId;
  promotion?: PromotionId;
  isCasting?: boolean;
  castingSkillType?: SkillEffectType | null;
  isAwakeningCasting?: boolean;
  awakeningUnlocked?: boolean;
  awakeningGauge?: number;
  awakeningSkill?: Skill | null;
  basicAttackEvent?: {
    id: string;
    comboStep: 1 | 2 | 3;
    classId: CharacterClassId;
    contactDelayMs?: number;
    animDurationMs?: number;
    speedScale?: number;
  } | null;
  petAttackEvent?: { id: string; petId: string } | null;
  isPetAttacking?: boolean;
  basicComboStep?: 1 | 2 | 3;
  comboCompletedCount?: 0 | 1 | 2;
  isFinisherHit?: boolean;
  hitComboStep?: 1 | 2 | 3 | null;
  isCriticalHit?: boolean;
  monsterStatuses?: MonsterStatusEffect[];
  currentDps?: number;
  prestigeVfxEvent?: { id: string } | null;
  activeDungeonRun?: ActiveDungeonRun | null;
  onAbandonDungeon?: () => void;
  dungeonVfxEvent?: { id: string; type: 'gold_burst' | 'wave_clear' | 'ruins_clear' } | null;
  summonVfxEvent?: { id: string; rarity: EquipmentRarity; count: number } | null;
  isPlayerDefeated?: boolean;
  isMoving?: boolean;
  prestigeCount?: number;
  bossPhase?: 1 | 2;
  bossPatternWarning?: BossPatternType | null;
  bossPatternVfxEvent?: BossPatternVfxEvent | null;
  onOpenSkillConfig?: () => void;
}

export const BattleScene: React.FC<BattleSceneProps> = ({
  stats,
  maxHp,
  monster,
  stage,
  activePet,
  equippedWeapon,
  isPlayerAttacking,
  isMonsterAttacking,
  isPlayerHit,
  isMonsterHit,
  isMonsterDefeated,
  damages,
  onChallengeBoss,
  onRetreatToNormal,
  floatingGold,
  lootAlert,
  stageNotice,
  cpDelta,
  isHitStop,
  screenShake,
  skills,
  equippedSkillIds,
  skillCooldowns,
  activeSkillVfx,
  castingSkillId,
  castStartedAt,
  activeQuest,
  onClaimQuest,
  classId = 'warrior',
  promotion = 'none',
  isCasting = false,
  castingSkillType = null,
  isAwakeningCasting = false,
  awakeningUnlocked = false,
  awakeningGauge = 0,
  awakeningSkill = null,
  basicAttackEvent = null,
  petAttackEvent = null,
  isPetAttacking = false,
  basicComboStep = 1,
  comboCompletedCount = 0,
  isFinisherHit = false,
  hitComboStep = null,
  isCriticalHit = false,
  monsterStatuses = [],
  currentDps = 0,
  prestigeVfxEvent = null,
  activeDungeonRun = null,
  onAbandonDungeon,
  dungeonVfxEvent = null,
  summonVfxEvent = null,
  isPlayerDefeated = false,
  isMoving = false,
  prestigeCount = 0,
  bossPhase = 1,
  bossPatternWarning = null,
  bossPatternVfxEvent = null,
  onOpenSkillConfig,
}) => {

  const isBossFight = activeDungeonRun
    ? activeDungeonRun.dungeonId === 'ancient_ruins'
    : stage.stage === 10 && stage.inBossFight;
  const stageEnv = getStageEnvironment(
    activeDungeonRun
      ? activeDungeonRun.dungeonId === 'gold_mine'
        ? 3
        : activeDungeonRun.dungeonId === 'training_forest'
        ? 1
        : 2
      : stage.chapter,
    activeDungeonRun ? 10 : stage.stage,
    isBossFight
  );

  return (
    <div className={`battle-environment-root ${isBossFight ? 'boss-battle-mode' : ''}`} data-chapter={stageEnv.chapter}>
      {/* 🌲 Dynamic 2D Painted Environment Panorama Backdrop */}
      <div className="battle-bg-container">
        <img
          key={stageEnv.bgImage}
          src={stageEnv.bgImage}
          alt={stageEnv.areaName}
          className="battle-bg-image"
          decoding="async"
          draggable={false}
        />

        {/* ☀️ Dynamic Sunlight / Mystic Fog Streaming Overlay */}
        <div className="god-rays-overlay" style={{ background: stageEnv.fogGradient }} />

        {/* 🍃 Ambient Leaves / Orbs / Embers rendered via GPU Canvas in BattleFxCanvas */}

        {/* 🌙 Chapter 4 Moonlit Marsh Sky Crescent & Mist Atmosphere */}
        {stageEnv.ambientParticleType === 'marsh_mist' && (
          <div className="marsh-atmosphere-layer" aria-hidden="true">
            <div className="marsh-crescent-moon" />
            <div className="marsh-mist-band mist-band-1" />
            <div className="marsh-mist-band mist-band-2" />
          </div>
        )}

        {/* ✨ Ambient Fireflies & Glowing Motes */}
        {(stageEnv.ambientParticleType === 'fireflies' || stageEnv.ambientParticleType === 'water_orbs' || stageEnv.ambientParticleType === 'marsh_mist') && (
          <div className="ambient-fireflies">
            <div className="firefly firefly-1" />
            <div className="firefly firefly-2" />
            <div className="firefly firefly-3" />
            <div className="firefly firefly-4" />
          </div>
        )}

        {/* 🌿 Foreground Foliage Vignette (Cinematic Depth) */}
        <div className="foreground-bush bush-left" />
        <div className="foreground-bush bush-right" />

        {/* 🌿 Atmospheric Silhouette Contrast Overlay */}
        <div className="battle-ground-vignette" />

        {/* 🩸 Boss Encounter Crimson Pulse Vignette */}
        {isBossFight && <div className="boss-vignette-pulse" />}
      </div>

      {/* 🔮 Lightweight HTML5 Canvas 2D Projectiles & Impact Bursts */}
      <BattleFxCanvas
        activeSkillVfx={activeSkillVfx ?? null}
        castingSkillId={castingSkillId}
        castStartedAt={castStartedAt}
        isAwakeningCasting={isAwakeningCasting}
        classId={classId}
        isPlayerAttacking={isPlayerAttacking}
        isMonsterHit={isMonsterHit}
        isMonsterDefeated={isMonsterDefeated}
        ambientType={stageEnv.ambientParticleType}
        basicAttackEvent={basicAttackEvent}
        petAttackEvent={petAttackEvent}
        prestigeVfxEvent={prestigeVfxEvent}
        dungeonVfxEvent={dungeonVfxEvent}
        summonVfxEvent={summonVfxEvent}
        bossPatternVfxEvent={bossPatternVfxEvent}
      />


      {/* 🏰 Active Dungeon Dedicated Combat Status HUD */}
      {activeDungeonRun && (
        <div
          className="dungeon-live-status-banner"
          style={{
            borderColor: `${DUNGEONS_DATA[activeDungeonRun.dungeonId].accentColor}88`,
          }}
        >
          <div className="dungeon-banner-top">
            <span
              className="dungeon-banner-badge"
              style={{ background: DUNGEONS_DATA[activeDungeonRun.dungeonId].accentColor }}
            >
              {DUNGEONS_DATA[activeDungeonRun.dungeonId].badgeText}
            </span>
            <span className="dungeon-banner-title">
              {DUNGEONS_DATA[activeDungeonRun.dungeonId].name} · {activeDungeonRun.difficulty}단계
            </span>
            <span className={`dungeon-banner-timer ${activeDungeonRun.timeLeft <= 10 ? 'timer-critical' : ''}`}>
              ⏱️ {activeDungeonRun.timeLeft}s / {activeDungeonRun.maxTime}s
            </span>
          </div>

          <div className="dungeon-time-progress-track">
            <div
              className="dungeon-time-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (activeDungeonRun.timeLeft / activeDungeonRun.maxTime) * 100))}%`,
                background: DUNGEONS_DATA[activeDungeonRun.dungeonId].accentColor,
              }}
            />
          </div>

          <div className="dungeon-banner-metrics">
            {activeDungeonRun.dungeonId === 'gold_mine' && (
              <>
                <span className="dungeon-metric-pill">
                  처치: <strong>{activeDungeonRun.kills}마리</strong>
                </span>
                <span className="dungeon-metric-pill gold-metric">
                  획득 골드: <strong>+{activeDungeonRun.accumulatedGold.toLocaleString()} G</strong>
                </span>
              </>
            )}
            {activeDungeonRun.dungeonId === 'training_forest' && (
              <>
                <span className="dungeon-metric-pill">
                  웨이브: <strong>W{activeDungeonRun.currentWave}/{activeDungeonRun.maxWave}</strong>
                </span>
                <span className="dungeon-metric-pill exp-metric">
                  획득 경험치: <strong>+{activeDungeonRun.accumulatedExp.toLocaleString()} EXP</strong>
                </span>
              </>
            )}
            {activeDungeonRun.dungeonId === 'ancient_ruins' && (
              <>
                <span className="dungeon-metric-pill">
                  보스 HP: <strong>{Math.max(0, Math.round((monster.currentHp / monster.maxHp) * 100))}%</strong>
                </span>
                <span className="dungeon-metric-pill stone-metric">
                  보상: <strong>강화석 +{getDungeonDifficultyConfig('ancient_ruins', activeDungeonRun.difficulty).stoneReward}개</strong>
                </span>
              </>
            )}
            <span className="dungeon-pause-stage-note">
              일반 Ch.{stage.chapter}-{stage.stage} 일시 중지 (종료 시 복귀)
            </span>
          </div>
        </div>
      )}

      {/* ⚔️ Live DPS, 3-Hit Combo & Auto-Progression Status HUD */}
      <div className={`battle-live-dps-hud ${activeDungeonRun ? 'dps-hud-dungeon-offset' : ''}`}>
        <div className="dps-combo-top-line">
          <div className="dps-stat-row">
            <span className="dps-icon">⚡</span>
            <span className="dps-label">DPS</span>
            <span className="dps-value">{currentDps.toLocaleString()}</span>
          </div>
          <span className="hud-v-divider" />
          <div className="combo-pips-row" title="기본 평타 3연격 콤보 (1타 100% / 2타 120% / 3타 155%)">
            <span className="combo-label">콤보</span>
            {[1, 2, 3].map((step) => {
              const isAttackingThis = isPlayerAttacking && basicComboStep === step;
              const isCompletedThis = comboCompletedCount >= step;
              const pipClass = isAttackingThis
                ? step === 3
                  ? 'pip-active pip-finisher'
                  : 'pip-active'
                : isCompletedThis
                ? 'pip-filled'
                : '';
              return (
                <span key={step} className={`combo-pip ${pipClass}`}>
                  {step}
                </span>
              );
            })}
          </div>
        </div>

        {/* Auto Combat & Progression State Indicator */}
        <div className="hud-auto-state-row">
          <span
            className={`hud-auto-dot ${
              activeDungeonRun
                ? 'dot-dungeon'
                : stage.stage === 10 && stage.inBossFight
                ? 'dot-boss'
                : stage.stage === 10 && !stage.inBossFight
                ? 'dot-boss-ready'
                : 'dot-hunting'
            }`}
          />
          <span className="hud-auto-text">
            {activeDungeonRun
              ? `던전 진행 중 · 종료 시 Ch.${stage.chapter}-${stage.stage} 복귀`
              : stage.stage === 10 && stage.inBossFight
              ? `보스 결전 중 · 제한시간 ${stage.bossTimeLeft}초`
              : stage.stage === 10 && !stage.inBossFight
              ? '보스 도전 가능 · 자동 파밍 유지 중'
              : prestigeCount > 0 && promotion !== 'none' && stats.level < 30
              ? `환생 ★${prestigeCount} 재성장 · Lv.30 전직 자동 복구`
              : prestigeCount > 0
              ? `환생 ★${prestigeCount} 자동 전투 진행 중`
              : '자동 전투 진행 중'}
          </span>
        </div>
      </div>

      {/* ⚡ Combat Power Growth Chip */}
      {cpDelta && (
        <div className="battle-cp-delta-chip">
          <span className="cp-chip-icon">⚡</span>
          <span className="cp-chip-label">전투력</span>
          <span className="cp-chip-val">{cpDelta.value.toLocaleString()}</span>
          <span className="cp-chip-up">▲ +{cpDelta.delta.toLocaleString()}</span>
        </div>
      )}

      {/* 🌟 Stage/Chapter Transition Notice */}
      {stageNotice && (
        <div className="battle-stage-notice-banner">
          <span>{stageNotice}</span>
        </div>
      )}

      {/* ⚔️ Loot Drop Alert Banner */}
      {lootAlert && (
        <div
          className="battle-loot-alert-banner"
          style={{
            borderColor: RARITY_CONFIGS[lootAlert.item.rarity].borderColor,
            boxShadow: `0 4px 16px ${RARITY_CONFIGS[lootAlert.item.rarity].glowColor}`,
          }}
        >
          <span className="loot-sparkle">✨</span>
          <span className="loot-text" style={{ color: RARITY_CONFIGS[lootAlert.item.rarity].color }}>
            [{lootAlert.item.icon} {lootAlert.item.name}] 획득!
          </span>
        </div>
      )}

      {/* 🔮 Layer 5.8: Skill Visual Effects Layer */}
      <SkillVfxLayer
        activeSkillVfx={activeSkillVfx ?? null}
        isAwakeningCasting={isAwakeningCasting}
        classId={classId}
      />

      {/* ⚔️ Main Combat Arena Stage */}
      <div className={`combat-arena-stage ${screenShake && screenShake !== 'none' ? `shake-${screenShake}` : ''}`}
        data-cast-shake={castingSkillId ? getCombatFxDesign(castingSkillId)?.shape : undefined}>
        {/* Left Side: Adventurer Hero & Companion Pet */}
        <div className="combatant-slot hero-slot">
          <PlayerCharacter
            stats={stats}
            maxHp={maxHp}
            isAttacking={isPlayerAttacking}
            isHit={isPlayerHit}
            isVictory={isMonsterDefeated}
            isDefeated={isPlayerDefeated}
            isMoving={isMoving}
            equippedWeapon={equippedWeapon}
            isHitStop={isHitStop}
            damages={damages.filter((d) => d.isPlayer)}
            classId={classId}
            promotion={promotion}
            isCasting={isCasting}
            castingSkillId={castingSkillId}
            castStartedAt={castStartedAt}
            castingSkillType={castingSkillType}
            isAwakeningCasting={isAwakeningCasting}
            basicComboStep={basicComboStep}
            attackDurationMs={basicAttackEvent?.animDurationMs}
            attackContactMs={basicAttackEvent?.contactDelayMs}
            attackEventId={basicAttackEvent?.id}
          />
          <PetCompanion
            pet={activePet}
            isAttacking={isPetAttacking}
            isMoving={isMoving}
            isVictory={isMonsterDefeated}
          />
        </div>

        {/* Center: Boss Encounter Alert Badge & Emphasized Countdown Timer */}
        {isBossFight && (
          <div className="arena-center-banner">
            <div className={`boss-alert-badge ${!activeDungeonRun && stage.bossTimeLeft <= 10 ? 'boss-alert-urgent' : ''}`}>
              <Skull size={15} color="#ef4444" />
              <span>
                {activeDungeonRun
                  ? 'ANCIENT RUINS BOSS'
                  : (monster.id === 'c4_boss' || monster.id === 'c5_boss') && bossPhase === 2
                  ? 'PHASE 2 · BOSS RAID'
                  : 'BOSS RAID'}
              </span>
              {!activeDungeonRun && (
                <span className={`boss-inline-timer ${stage.bossTimeLeft <= 10 ? 'timer-hurry' : ''}`}>
                  ⏱️ {stage.bossTimeLeft}s
                </span>
              )}
              <Flame size={15} color="#f97316" />
            </div>
            {bossPatternWarning && !activeDungeonRun && (
              <div
                className={`boss-pattern-warning-pill ${
                  bossPatternWarning === 'shadow_drop' || bossPatternWarning === 'crystal_explosion'
                    ? 'warn-shadow'
                    : 'warn-moon'
                }`}
              >
                {bossPatternWarning === 'shadow_drop'
                  ? '2페이즈 특수 패턴 · 그림자 낙하 경고!'
                  : bossPatternWarning === 'crystal_explosion'
                  ? '2페이즈 특수 패턴 · 수정 폭발 경고!'
                  : bossPatternWarning === 'starlight_spear'
                  ? '보스 패턴 · 별빛 창 마력 충전 중!'
                  : '보스 패턴 · 달빛 충격파 시전 중!'}
              </div>
            )}
          </div>
        )}

        {/* Right Side: Monster Sprite & Floating Gold Drops */}
        <div className="combatant-slot enemy-slot">
          {floatingGold && floatingGold.map((drop) => (
            <div key={drop.id} className="floating-gold-drop">
              +{drop.gold.toLocaleString()} <span className="gold-coin-glyph">🪙</span>
            </div>
          ))}
          <EnemyCharacter
            monster={monster}
            isHit={isMonsterHit}
            isDefeated={isMonsterDefeated}
            isAttacking={isMonsterAttacking}
            isMoving={isMoving}
            isHitStop={isHitStop}
            damages={damages.filter((d) => !d.isPlayer)}
            monsterStatuses={monsterStatuses}
            isFinisherHit={isFinisherHit}
            hitComboStep={hitComboStep}
            isCriticalHit={isCriticalHit}
            bossPhase={bossPhase}
            bossPatternWarning={bossPatternWarning}
            bossPatternVfxEvent={bossPatternVfxEvent}
          />
        </div>
      </div>

      {/* 🔮 Live Auto Skill Status HUD */}
      <SkillStatusHUD
        skills={skills ?? []}
        equippedSkillIds={equippedSkillIds ?? []}
        skillCooldowns={skillCooldowns ?? {}}
        castingSkillId={castingSkillId}
        awakeningUnlocked={awakeningUnlocked}
        awakeningGauge={awakeningGauge}
        isAwakeningCasting={isAwakeningCasting}
        promotion={promotion}
        awakeningSkill={awakeningSkill}
        onOpenSkillConfig={onOpenSkillConfig}
      />

      {/* Floating Bottom Status / Boss Trigger Overlay */}
      <div className="battle-bottom-floating-bar">
        {activeDungeonRun ? (
          <button className="floating-retreat-btn dungeon-abandon-btn" onClick={onAbandonDungeon}>
            <span>던전 포기 (Ch.{stage.chapter}-{stage.stage} 복귀)</span>
          </button>
        ) : (
          <>
            {stage.stage === 10 && !stage.inBossFight && (
              <button className="floating-boss-btn" onClick={onChallengeBoss}>
                <Skull size={17} color="#ffffff" />
                <span>보스 소환 도전 (Boss Battle)</span>
              </button>
            )}

            {stage.stage === 10 && stage.inBossFight && (
              <button className="floating-retreat-btn" onClick={onRetreatToNormal}>
                <span>일반 사냥으로 후퇴</span>
              </button>
            )}
          </>
        )}
      </div>

      <style>{`
        .battle-environment-root {
          position: relative;
          width: 100%;
          height: 100%;
          min-height: 500px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          overflow: hidden;
          user-select: none;
        }

        .battle-bg-container {
          position: absolute;
          inset: 0;
          overflow: hidden;
          z-index: 1;
        }

        .battle-bg-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center bottom;
          transform: scale(1.03);
          transition: filter 0.5s ease;
        }

        .boss-battle-mode .battle-bg-image {
          opacity: 0.9;
        }

        /* ☀️ Sunlight Godrays */
        .god-rays-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(254, 240, 138, 0.18) 0%, rgba(254, 240, 138, 0.05) 35%, transparent 60%);
          pointer-events: none;
        }

        /* 🍃 Falling Leaves Animation */
        .floating-leaves-container {
          position: absolute;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .falling-leaf {
          position: absolute;
          font-size: 14px;
          opacity: 0.7;
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
          animation: leafDrift linear infinite;
        }

        .leaf-1 { top: -20px; left: 15%; animation-duration: 7s; animation-delay: 0s; }
        .leaf-2 { top: -20px; left: 45%; animation-duration: 9s; animation-delay: 2.5s; font-size: 12px; }
        .leaf-3 { top: -20px; left: 75%; animation-duration: 8s; animation-delay: 4s; }
        .leaf-4 { top: -20px; left: 90%; animation-duration: 10s; animation-delay: 1s; font-size: 11px; }

        @keyframes leafDrift {
          0% {
            transform: translate(0, 0) rotate(0deg);
            opacity: 0;
          }
          15% {
            opacity: 0.8;
          }
          85% {
            opacity: 0.7;
          }
          100% {
            transform: translate(60px, 580px) rotate(360deg);
            opacity: 0;
          }
        }

        /* ✨ Fireflies */
        .ambient-fireflies {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .firefly {
          position: absolute;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #fef08a;
          box-shadow: 0 0 8px 3px rgba(254, 240, 138, 0.85);
          animation: fireflyFloat 4.5s ease-in-out infinite;
        }

        .firefly-1 { top: 35%; left: 22%; animation-delay: 0s; }
        .firefly-2 { top: 48%; left: 78%; animation-delay: 1.8s; }
        .firefly-3 { top: 58%; left: 42%; animation-delay: 3s; }
        .firefly-4 { top: 25%; left: 65%; animation-delay: 2.2s; }

        /* 🌙 Chapter 4 Moonlit Marsh Background Atmosphere */
        .marsh-atmosphere-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 2;
          overflow: hidden;
        }
        .marsh-crescent-moon {
          position: absolute;
          top: 14%;
          right: 18%;
          width: 46px;
          height: 46px;
          border-radius: 50%;
          box-shadow: -11px 6px 0 3px rgba(224, 231, 255, 0.78), -14px 8px 26px rgba(129, 140, 248, 0.55);
          transform: rotate(-18deg);
          opacity: 0.86;
        }
        .marsh-mist-band {
          position: absolute;
          left: -15%;
          right: -15%;
          height: 90px;
          border-radius: 50%;
          opacity: 0.72;
          animation: marshMistDrift 9s ease-in-out infinite alternate;
        }
        .mist-band-1 {
          bottom: 18%;
          background: radial-gradient(ellipse at center, rgba(129, 140, 248, 0.24) 0%, transparent 72%);
        }
        .mist-band-2 {
          bottom: 8%;
          background: radial-gradient(ellipse at center, rgba(168, 85, 247, 0.22) 0%, transparent 75%);
          animation-delay: -4.5s;
        }
        @keyframes marshMistDrift {
          0% { transform: translateX(-4%); opacity: 0.65; }
          100% { transform: translateX(4%); opacity: 0.95; }
        }
        .boss-pattern-warning-pill {
          margin-top: 6px;
          padding: 4px 12px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 900;
          color: #ffffff;
          letter-spacing: 0.3px;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
          border: 1.5px solid rgba(255, 255, 255, 0.35);
          animation: bossWarnPulse 0.45s ease-in-out infinite alternate;
        }
        .boss-pattern-warning-pill.warn-moon {
          background: linear-gradient(135deg, rgba(59, 130, 246, 0.92), rgba(99, 102, 241, 0.92));
        }
        .boss-pattern-warning-pill.warn-shadow {
          background: linear-gradient(135deg, rgba(147, 51, 234, 0.95), rgba(190, 24, 93, 0.92));
        }
        @keyframes bossWarnPulse {
          0% { transform: scale(0.97); }
          100% { transform: scale(1.03); }
        }

        @keyframes fireflyFloat {
          0%, 100% { transform: translate(0, 0); opacity: 0.3; }
          50% { transform: translate(10px, -14px); opacity: 0.95; }
        }

        /* 🌿 Foreground Foliage Framing */
        .foreground-bush {
          position: absolute;
          bottom: 0px;
          width: 105px;
          height: 70px;
          border-radius: 50% 50% 0 0;
          background: radial-gradient(ellipse at center, rgba(16, 44, 20, 0.62) 0%, transparent 78%);
          pointer-events: none;
          z-index: 8;
          animation: bushWindSway 6s ease-in-out infinite alternate;
        }

        .bush-left { left: -30px; }
        .bush-right { right: -30px; animation-delay: -3s; }

        @keyframes bushWindSway {
          0% { transform: skewX(-2deg); }
          100% { transform: skewX(3deg); }
        }

        /* Boss Vignette Pulse */
        .boss-vignette-pulse {
          position: absolute;
          inset: 0;
          box-shadow: inset 0 0 90px rgba(185, 28, 28, 0.5);
          pointer-events: none;
          animation: vignettePulse 2.5s ease-in-out infinite;
          z-index: 3;
        }

        @keyframes vignettePulse {
          0%, 100% { opacity: 0.65; }
          50% { opacity: 1; }
        }

        /* ⚔️ Combat Arena Stage - Elevated Baseline onto Forest Pathway */
        .combat-arena-stage {
          position: relative;
          z-index: 6;
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: flex-end;
          gap: clamp(14px, 3.8vw, 24px);
          padding: 0 10px clamp(190px, 24vh, 218px) 10px;
          box-sizing: border-box;
          transform: translate3d(0, 0, 0);
          will-change: transform;
        }

        .combatant-slot {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .hero-slot {
          align-self: flex-end;
          width: clamp(154px, 43vw, 175px);
          flex-shrink: 0;
        }

        .enemy-slot {
          align-self: flex-end;
          width: clamp(152px, 42vw, 170px);
          flex-shrink: 0;
        }

        /* Scoped Screen Shake on Battle Stage Only */
        @keyframes scopedShakeNormal {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-1px, 0.8px); }
          50% { transform: translate(1px, -0.8px); }
          75% { transform: translate(-0.6px, -0.5px); }
        }

        @keyframes scopedShakeCrit {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-2.5px, 1.8px); }
          40% { transform: translate(2.5px, -1.8px); }
          60% { transform: translate(-1.8px, -1.2px); }
          80% { transform: translate(1.2px, 1.2px); }
        }

        @keyframes scopedShakeBoss {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-3.5px, 2.5px); }
          40% { transform: translate(3.5px, -2.5px); }
          60% { transform: translate(-2.5px, -2px); }
          80% { transform: translate(2px, 1.5px); }
        }

        .shake-normal {
          animation: scopedShakeNormal 0.12s ease-out;
        }

        .shake-crit {
          animation: scopedShakeCrit 0.16s ease-out;
        }

        .shake-boss {
          animation: scopedShakeBoss 0.22s ease-out;
        }

        @keyframes castDirectionalImpact {
          28% { transform: translate(var(--cast-shake-x), var(--cast-shake-y)); }
          58% { transform: translate(calc(var(--cast-shake-x) * -0.32), calc(var(--cast-shake-y) * -0.28)); }
          100% { transform: translate(0, 0); }
        }
        .combat-arena-stage.shake-crit[data-cast-shake],
        .combat-arena-stage.shake-boss[data-cast-shake] {
          --cast-shake-x: 2px;
          --cast-shake-y: 0.6px;
          animation: castDirectionalImpact 0.15s ease-out;
        }
        .combat-arena-stage.shake-crit:is([data-cast-shake="fissure"],[data-cast-shake="pillar"],[data-cast-shake="thunder"]),
        .combat-arena-stage.shake-boss:is([data-cast-shake="rupture"],[data-cast-shake="rain"],[data-cast-shake="swords"]) {
          --cast-shake-x: 0.8px;
          --cast-shake-y: 3px;
        }

        /* Ground Vignette & Contrast Control */
        .battle-ground-vignette {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse 90% 65% at 50% 68%, transparent 40%, rgba(10, 15, 25, 0.38) 100%),
                      linear-gradient(to top, rgba(10, 15, 25, 0.72) 0%, rgba(10, 15, 25, 0.25) 30%, transparent 60%);
          pointer-events: none;
          z-index: 4;
        }

        /* Live DPS & 3-Hit Combo HUD Pill */
        .battle-live-dps-hud {
          position: absolute;
          top: 102px;
          left: 10px;
          z-index: 12;
          display: flex;
          flex-direction: column;
          gap: 3px;
          padding: 6px 10px;
          border-radius: 12px;
          background: rgba(11, 18, 33, 0.92);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
          pointer-events: none;
          user-select: none;
          transition: top 0.2s ease;
        }

        .battle-live-dps-hud.dps-hud-dungeon-offset {
          top: 138px;
        }

        @media (min-width: 700px) {
          .battle-live-dps-hud {
            top: clamp(78px, 10vh, 96px);
            left: clamp(16px, 2.8vw, 36px);
            padding: 7px 12px;
            border-radius: 14px;
          }
          .battle-live-dps-hud.dps-hud-dungeon-offset {
            top: 162px;
          }
        }

        .dps-combo-top-line {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .hud-v-divider {
          width: 1px;
          height: 12px;
          background: rgba(255, 255, 255, 0.18);
        }

        .hud-auto-state-row {
          display: flex;
          align-items: center;
          gap: 5px;
          padding-top: 2px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }

        .hud-auto-dot {
          width: 5.5px;
          height: 5.5px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .dot-hunting {
          background: #10b981;
          box-shadow: 0 0 6px #10b981;
          animation: huntDotPulse 1.8s ease-in-out infinite;
        }

        .dot-boss-ready {
          background: #f59e0b;
          box-shadow: 0 0 6px #f59e0b;
          animation: huntDotPulse 1.2s ease-in-out infinite;
        }

        .dot-boss {
          background: #ef4444;
          box-shadow: 0 0 8px #ef4444;
          animation: huntDotPulse 0.8s ease-in-out infinite;
        }

        .dot-dungeon {
          background: #38bdf8;
          box-shadow: 0 0 6px #38bdf8;
          animation: huntDotPulse 1.2s ease-in-out infinite;
        }

        .hud-auto-text {
          font-size: 9px;
          font-weight: 800;
          color: #cbd5e1;
          letter-spacing: -0.1px;
          white-space: nowrap;
        }

        .dps-stat-row {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 10px;
          font-weight: 800;
        }

        .dps-icon {
          font-size: 11px;
        }

        .dps-label {
          color: #94a3b8;
          letter-spacing: 0.5px;
        }

        .dps-value {
          color: #fbbf24;
          font-weight: 900;
          font-size: 11.5px;
          text-shadow: 0 0 8px rgba(251, 191, 36, 0.45);
        }

        .combo-pips-row {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .combo-label {
          font-size: 9px;
          font-weight: 800;
          color: #cbd5e1;
          margin-right: 2px;
        }

        .combo-pip {
          width: 15px;
          height: 15px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 8.5px;
          font-weight: 900;
          background: rgba(30, 41, 59, 0.85);
          border: 1px solid rgba(255, 255, 255, 0.18);
          color: #64748b;
          transition: all 0.15s ease;
        }

        .combo-pip.pip-filled {
          background: rgba(56, 189, 248, 0.25);
          border-color: #38bdf8;
          color: #e0f2fe;
        }

        .combo-pip.pip-active {
          background: linear-gradient(135deg, #f59e0b, #ea580c);
          border-color: #fde047;
          color: #ffffff;
          transform: scale(1.18);
          box-shadow: 0 0 8px rgba(245, 158, 11, 0.8);
        }

        .combo-pip.pip-finisher {
          background: linear-gradient(135deg, #ef4444, #f59e0b) !important;
          border-color: #fef08a !important;
          transform: scale(1.24) !important;
          box-shadow: 0 0 12px rgba(239, 68, 68, 0.9), 0 0 4px #fbbf24 !important;
          animation: finisherPipPulse 0.4s ease-in-out infinite alternate;
        }

        @keyframes finisherPipPulse {
          0% { transform: scale(1.2); }
          100% { transform: scale(1.3); }
        }

        /* Center Boss Alert */
        .arena-center-banner {
          position: absolute;
          top: -64px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          white-space: nowrap;
          pointer-events: none;
        }

        .boss-alert-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 14px;
          background: rgba(15, 23, 42, 0.94);
          border: 1px solid rgba(239, 68, 68, 0.6);
          border-radius: 9999px;
          box-shadow: 0 4px 16px rgba(239, 68, 68, 0.45);
          color: #ffffff;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.8px;
        }

        .boss-alert-urgent {
          border-color: #f87171;
          box-shadow: 0 0 18px rgba(239, 68, 68, 0.85);
        }

        .boss-inline-timer {
          font-size: 11px;
          font-weight: 900;
          color: #fef08a;
          background: rgba(239, 68, 68, 0.25);
          border: 1px solid rgba(251, 191, 36, 0.45);
          padding: 1px 6px;
          border-radius: 999px;
          letter-spacing: 0;
        }

        .dungeon-pause-stage-note {
          font-size: 9px;
          font-weight: 700;
          color: #94a3b8;
          margin-left: auto;
          white-space: nowrap;
        }

        /* Floating Bottom Bar (Cleanly anchored above bottom dock and skill HUD) */
        .battle-bottom-floating-bar {
          position: absolute;
          bottom: 136px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 10;
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          pointer-events: auto;
          box-sizing: border-box;
        }

        .floating-boss-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 18px;
          background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 800;
          box-shadow: 0 4px 16px rgba(239, 68, 68, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          cursor: pointer;
          transition: transform 0.1s ease, filter 0.1s ease;
        }

        .floating-boss-btn:active {
          transform: scale(0.96);
          filter: brightness(0.9);
        }

        .floating-retreat-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 14px;
          background: rgba(15, 23, 42, 0.92);
          color: #94a3b8;
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .dungeon-abandon-btn {
          background: rgba(127, 29, 29, 0.85);
          color: #fecaca;
          border-color: rgba(248, 113, 113, 0.45);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
        }

        .dungeon-live-status-banner {
          position: absolute;
          top: 56px;
          left: 50%;
          transform: translateX(-50%);
          width: min(92%, 420px);
          z-index: 18;
          background: rgba(11, 17, 32, 0.94);
          border: 1px solid rgba(245, 158, 11, 0.5);
          border-radius: 14px;
          padding: 7px 12px;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        @media (min-width: 768px) {
          .dungeon-live-status-banner {
            top: 84px;
            width: min(90%, 460px);
          }
        }

        .dungeon-banner-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .dungeon-banner-badge {
          font-size: 9px;
          font-weight: 900;
          color: #ffffff;
          padding: 2px 6px;
          border-radius: 6px;
          letter-spacing: 0.4px;
        }

        .dungeon-banner-title {
          font-size: 11.5px;
          font-weight: 800;
          color: #f8fafc;
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .dungeon-banner-timer {
          font-size: 11px;
          font-weight: 900;
          color: #fef08a;
        }

        .dungeon-banner-timer.timer-critical {
          color: #ef4444;
          animation: pulseTimer 0.5s infinite alternate;
        }

        .dungeon-time-progress-track {
          width: 100%;
          height: 5px;
          background: rgba(255, 255, 255, 0.12);
          border-radius: 9999px;
          overflow: hidden;
        }

        .dungeon-time-progress-fill {
          height: 100%;
          border-radius: 9999px;
          transition: width 0.25s linear;
        }

        .dungeon-banner-metrics {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 10.5px;
          color: #cbd5e1;
        }

        .dungeon-metric-pill strong {
          color: #ffffff;
          font-weight: 900;
        }

        .gold-metric strong {
          color: #fbbf24;
        }

        .exp-metric strong {
          color: #34d399;
        }

        .stone-metric strong {
          color: #c084fc;
        }

        .floating-auto-hunt-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 12px;
          background: rgba(15, 23, 42, 0.9);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 9999px;
          color: #94a3b8;
          font-size: 10px;
          font-weight: 700;
        }

        .pulse-hunting-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 6px #10b981;
          animation: huntDotPulse 1.8s ease-in-out infinite;
        }

        @keyframes huntDotPulse {
          0%, 100% { opacity: 0.4; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }

        /* 🪙 Floating Gold Drops */
        .floating-gold-drop {
          position: absolute;
          top: 10px;
          left: 50%;
          transform: translateX(-50%);
          color: #fde047;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-size: 15px;
          font-weight: 900;
          text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9), 0 0 10px rgba(234, 179, 8, 0.6);
          pointer-events: none;
          z-index: 25;
          display: flex;
          align-items: center;
          gap: 3px;
          animation: goldFloatUp 0.85s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }

        @keyframes goldFloatUp {
          0% {
            opacity: 0;
            transform: translate(-50%, 20px) scale(0.8);
          }
          20% {
            opacity: 1;
            transform: translate(-50%, -10px) scale(1.15);
          }
          70% {
            opacity: 1;
            transform: translate(-50%, -35px) scale(1.05);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -55px) scale(0.95);
          }
        }

        .gold-coin-glyph {
          font-size: 13px;
          filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.5));
        }

        /* ⚔️ Dropped Item Loot Alert */
        .battle-loot-alert-banner {
          position: absolute;
          top: 156px;
          left: 50%;
          transform: translateX(-50%);
          max-width: calc(100% - 24px);
          white-space: nowrap;
          background: rgba(15, 23, 42, 0.94);
          border: 1.5px solid #f59e0b;
          border-radius: 9999px;
          padding: 5px 13px;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11.5px;
          z-index: 30;
          pointer-events: none;
          animation: lootPopIn 1.6s ease-out forwards;
        }
        @media (min-width: 700px) {
          .battle-loot-alert-banner {
            top: 72px;
          }
        }

        @keyframes lootPopIn {
          0% {
            opacity: 0;
            transform: translate(-50%, -12px) scale(0.85);
          }
          15% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1.06);
          }
          30% {
            transform: translate(-50%, 0) scale(1);
          }
          80% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -10px) scale(0.92);
          }
        }

        .loot-text {
          font-size: 12px;
          font-weight: 800;
          letter-spacing: -0.2px;
        }

        /* 🌟 Stage Notice Banner */
        .battle-stage-notice-banner {
          position: absolute;
          top: 156px;
          left: 50%;
          transform: translateX(-50%);
          max-width: calc(100% - 24px);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          background: linear-gradient(135deg, rgba(30, 41, 59, 0.96) 0%, rgba(15, 23, 42, 0.96) 100%);
          border: 1.5px solid rgba(245, 158, 11, 0.65);
          color: #fef08a;
          padding: 6px 14px;
          border-radius: 20px;
          font-size: 11.5px;
          font-weight: 800;
          text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
          z-index: 31;
          pointer-events: none;
          animation: lootPopIn 1.8s ease-out forwards;
        }
        @media (min-width: 700px) {
          .battle-stage-notice-banner {
            top: 72px;
          }
        }
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6), 0 0 12px rgba(245, 158, 11, 0.3);
          z-index: 30;
          pointer-events: none;
          animation: stageNoticeAnim 1.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @media (min-width: 700px) {
          .battle-stage-notice-banner {
            top: 84px;
            font-size: 13px;
            padding: 6px 16px;
          }
        }

        @keyframes stageNoticeAnim {
          0% {
            opacity: 0;
            transform: translate(-50%, -20px) scale(0.85);
          }
          20% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1.04);
          }
          80% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -10px) scale(0.95);
          }
        }

        /* ⚡ CP Delta Chip */
        .battle-cp-delta-chip {
          position: absolute;
          top: 158px;
          left: 10px;
          background: rgba(15, 23, 42, 0.92);
          border: 1.5px solid rgba(245, 158, 11, 0.5);
          padding: 4px 10px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          gap: 5px;
          z-index: 12;
          pointer-events: none;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4), 0 0 10px rgba(245, 158, 11, 0.2);
          animation: cpDeltaAnim 1.4s ease-out forwards;
        }

        @keyframes cpDeltaAnim {
          0% { opacity: 0; transform: translateY(-8px) scale(0.9); }
          20% { opacity: 1; transform: translateY(0) scale(1.05); }
          80% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-6px) scale(0.95); }
        }

        .cp-chip-icon { font-size: 11px; }
        .cp-chip-label { font-size: 10px; font-weight: 700; color: #94a3b8; }
        .cp-chip-val { font-size: 11px; font-weight: 800; color: #f8fafc; }
        .cp-chip-up { font-size: 11px; font-weight: 800; color: #22c55e; }

        .pc-side-panel {
          display: none;
        }

        /* 🖥️ PC Responsive Layout (width >= 768px) */
        @media (min-width: 768px) {
          .battle-bg-image {
            object-fit: cover;
            object-position: center 34%;
            transform: scale(1.0);
          }

          .combat-arena-stage {
            width: min(68vw, 1120px);
            margin: 0 auto;
            gap: clamp(48px, 6.5vw, 108px);
            padding: 0 24px clamp(194px, 22.5vh, 242px) 24px;
          }

          .hero-slot {
            width: clamp(200px, 18.5vw, 280px);
          }

          .enemy-slot {
            width: clamp(195px, 18vw, 275px);
          }

          .battle-bottom-floating-bar {
            bottom: 158px;
          }

          .floating-boss-btn {
            padding: 9px 24px;
            font-size: 13px;
          }

          .floating-retreat-btn {
            padding: 7px 18px;
            font-size: 12px;
          }

          .floating-auto-hunt-pill {
            display: none !important;
          }
        }

        /* 🖥️ Low Height PC Screens (e.g. 1366x768, 1280x720, max-height: 800px) */
        @media (min-width: 768px) and (max-height: 800px) {
          .combat-arena-stage {
            padding-bottom: clamp(174px, 21vh, 194px);
            gap: clamp(32px, 5vw, 72px);
          }

          .battle-bottom-floating-bar {
            bottom: 148px;
          }
        }

        /* 🖥️ Ultra-wide Screens (width >= 1600px) */
        @media (min-width: 1600px) {
          .combat-arena-stage {
            max-width: 1200px;
          }
        }
      `}</style>
    </div>
  );
};
