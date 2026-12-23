import { Insignia } from '../components/Insignia';
import { Treasure } from '../components/Treasure';
import React, { useState } from 'react';
import { CharacterStats, Equipment, Pet, Skill, CharacterClassId, PromotionId, StageState, PrestigeUpgrades, ActiveTab } from '../types/game';
import { Sparkles, Shield, Zap, Heart, Swords, X, Wand2, Plus, Check, Crown, ArrowRight, Layers, ChevronsUp, Coins, Lock, RefreshCw, Info } from 'lucide-react';
import { CLASS_CONFIGS, PROMOTION_REQUIREMENTS } from '../data/classes';
import { RARITY_CONFIGS } from '../data/equipment';
import { calculateSkillOwnedStats, calculateTotalSkillOwnedBonus, getSkillPiecesRequired } from '../data/skills';
import { calculatePrestigeStardustReward, getPrestigeUpgradeCost, DEFAULT_PRESTIGE_UPGRADES } from '../utils/storage';
import { sound } from '../utils/audio';
import { GameModalPortal } from '../components/GameModalPortal';
import { SkillEmblem, getSkillElementMeta } from '../components/RpgIcons';
import { SkillPreviewStage } from '../components/SkillPreviewStage';

interface HeroPageProps {
  stats: CharacterStats;
  totalAtk: number;
  totalHp: number;
  totalDef: number;
  combatPower: number;
  equipped: Partial<Record<string, Equipment>>;
  activePet: Pet | null;
  onUpgradeStat: (stat: 'atk' | 'hp' | 'def', count: number) => void;
  onClose?: () => void;
  skills?: Skill[];
  equippedSkillIds?: (string | null)[];
  onEquipSkill?: (slotIndex: number, skillId: string | null) => void;
  onUpgradeSkill?: (skillId: string) => void;
  onBatchUpgradeSkills?: () => void;
  onAutoEquipSkills?: () => void;
  equipmentOwnedBonus?: { ownedAtk: number; ownedHp: number; ownedDef: number; ownedCritRate: number };
  skillOwnedBonus?: { ownedAtk: number; ownedHp: number; ownedDef: number; ownedCritDmg: number };
  classId?: CharacterClassId;
  promotion?: PromotionId;
  awakeningUnlocked?: boolean;
  promotionSeals?: number;
  stage?: StageState;
  onPromote?: () => void;
  onSwitchClass?: (newClassId: CharacterClassId) => void;
  prestigeCount?: number;
  stardust?: number;
  prestigeUpgrades?: PrestigeUpgrades;
  hasPrestigeUnlocked?: boolean;
  onOpenPrestigeModal?: () => void;
  onUpgradePrestige?: (stat: keyof PrestigeUpgrades) => void;
  enhancementStones?: number;
  monsterCodexAtk?: number;
  onNavigateTab?: (tab: ActiveTab) => void;
}

export const HeroPage: React.FC<HeroPageProps> = ({
  stats,
  totalAtk,
  totalHp,
  totalDef,
  combatPower,
  equipped = {},
  activePet,
  onUpgradeStat,
  onClose,
  skills = [],
  equippedSkillIds = [null, null, null, null],
  onEquipSkill,
  onUpgradeSkill,
  onBatchUpgradeSkills,
  onAutoEquipSkills,
  equipmentOwnedBonus = { ownedAtk: 0, ownedHp: 0, ownedDef: 0, ownedCritRate: 0 },
  skillOwnedBonus = { ownedAtk: 0, ownedHp: 0, ownedDef: 0, ownedCritDmg: 0 },
  classId = 'warrior',
  promotion = 'none',
  awakeningUnlocked = false,
  promotionSeals = 1,
  stage = { chapter: 1, stage: 1, killCount: 0, killsRequired: 5, isBossStage: false, bossTimeLeft: 30, bossMaxTime: 30, inBossFight: false, highestChapter: 1, highestStage: 1 },
  onPromote,
  onSwitchClass,
  prestigeCount = 0,
  stardust = 0,
  prestigeUpgrades = DEFAULT_PRESTIGE_UPGRADES,
  hasPrestigeUnlocked = false,
  onOpenPrestigeModal,
  onUpgradePrestige,
  enhancementStones = 0,
  monsterCodexAtk = 0,
  onNavigateTab,
}) => {
  const [subTab, setSubTab] = useState<'stats' | 'skills' | 'promotion' | 'prestige'>('stats');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [multiplier, setMultiplier] = useState<1 | 10 | 'max'>(1);
  const [breakdownStat, setBreakdownStat] = useState<'atk' | 'hp' | 'def' | null>(null);
  const [inspectSkillId, setInspectSkillId] = useState<string | null>(null);
  const inspectSkill = inspectSkillId ? skills.find((s) => s.id === inspectSkillId) || null : null;

  const currentClassConfig = CLASS_CONFIGS[classId];
  const isMage = classId === 'mage';
  const hasPromotionQualification = promotion !== 'none';
  const isPromoted = hasPromotionQualification && stats.level >= 30;
  const isPromotionPending = hasPromotionQualification && stats.level < 30;

  // Filter skills strictly to active class and non-awakening for regular 4 slots
  const classSkills = skills.filter((s) => s.classId === classId && !s.isAwakening);
  const awakenings = skills.filter((s) => s.classId === classId && s.isAwakening);
  const awakeningSkill = awakenings[0];

  const getAtkCost = (level: number) => Math.floor(25 * Math.pow(1.12, level - 1));
  const getHpCost = (level: number) => Math.floor(20 * Math.pow(1.10, level - 1));
  const getDefCost = (level: number) => Math.floor(30 * Math.pow(1.13, level - 1));

  const calculateUpgradeInfo = (stat: 'atk' | 'hp' | 'def') => {
    let currentLvl = stat === 'atk' ? stats.atkLevel : stat === 'hp' ? stats.hpLevel : stats.defLevel;
    const costFn = stat === 'atk' ? getAtkCost : stat === 'hp' ? getHpCost : getDefCost;

    let targetCount = 1;
    let totalCost = 0;

    if (multiplier === 1) {
      targetCount = 1;
      totalCost = costFn(currentLvl);
    } else if (multiplier === 10) {
      targetCount = 10;
      for (let i = 0; i < 10; i++) {
        totalCost += costFn(currentLvl + i);
      }
    } else {
      let tempGold = stats.gold;
      let count = 0;
      while (tempGold >= costFn(currentLvl + count) && count < 100) {
        tempGold -= costFn(currentLvl + count);
        totalCost += costFn(currentLvl + count);
        count++;
      }
      targetCount = Math.max(1, count);
    }

    return {
      count: targetCount,
      cost: totalCost,
      canAfford: stats.gold >= totalCost && totalCost > 0,
      nextLvl: currentLvl + targetCount,
    };
  };

  const atkInfo = calculateUpgradeInfo('atk');
  const hpInfo = calculateUpgradeInfo('hp');
  const defInfo = calculateUpgradeInfo('def');

  const [bumpStat, setBumpStat] = useState<{ stat: 'atk' | 'hp' | 'def'; amount: number; id: number } | null>(null);

  const handleUpgrade = (stat: 'atk' | 'hp' | 'def', count: number) => {
    sound.playUpgrade();
    setBumpStat({ stat, amount: count, id: Date.now() });
    onUpgradeStat(stat, count);
    setTimeout(() => {
      setBumpStat((prev) => (prev?.stat === stat ? null : prev));
    }, 900);
  };

  // Promotion requirements check
  const reqLevelMet = stats.level >= PROMOTION_REQUIREMENTS.requiredLevel;
  const reqStageMet = (stage.highestChapter > PROMOTION_REQUIREMENTS.requiredChapter) ||
    (stage.highestChapter === PROMOTION_REQUIREMENTS.requiredChapter && stage.highestStage >= PROMOTION_REQUIREMENTS.requiredStage);
  const reqGoldMet = stats.gold >= PROMOTION_REQUIREMENTS.requiredGold;
  const reqSealMet = promotionSeals >= PROMOTION_REQUIREMENTS.requiredSeals;
  const canPromote = reqLevelMet && reqStageMet && reqGoldMet && reqSealMet && !isPromoted;

  const isPrestigeUnlocked =
    hasPrestigeUnlocked ||
    prestigeCount > 0 ||
    stage.highestChapter >= 4 ||
    (stage.highestChapter === 3 && stage.highestStage >= 10);
  const highestCh = Math.max(stage.highestChapter || 1, stage.chapter);
  const highestSt = Math.max(stage.highestStage || 1, stage.stage);
  const expectedReward = calculatePrestigeStardustReward(highestCh, highestSt, stats.level, prestigeCount);

  const prestigeUpgradeItems = [
    {
      key: 'atkLevel' as const,
      name: '공격력 증폭',
      level: prestigeUpgrades.atkLevel || 0,
      currentDesc: `기본 공격력 +${(prestigeUpgrades.atkLevel || 0) * 10}%`,
      nextDesc: `+${((prestigeUpgrades.atkLevel || 0) + 1) * 10}%`,
      icon: <Swords size={17} />,
      iconBg: 'rgba(239, 68, 68, 0.15)',
      iconColor: '#f87171',
    },
    {
      key: 'hpLevel' as const,
      name: '최대 체력 증폭',
      level: prestigeUpgrades.hpLevel || 0,
      currentDesc: `최대 체력 +${(prestigeUpgrades.hpLevel || 0) * 10}%`,
      nextDesc: `+${((prestigeUpgrades.hpLevel || 0) + 1) * 10}%`,
      icon: <Heart size={17} />,
      iconBg: 'rgba(16, 185, 129, 0.15)',
      iconColor: '#34d399',
    },
    {
      key: 'defLevel' as const,
      name: '방어력 증폭',
      level: prestigeUpgrades.defLevel || 0,
      currentDesc: `기본 방어력 +${(prestigeUpgrades.defLevel || 0) * 10}%`,
      nextDesc: `+${((prestigeUpgrades.defLevel || 0) + 1) * 10}%`,
      icon: <Shield size={17} />,
      iconBg: 'rgba(59, 130, 246, 0.15)',
      iconColor: '#60a5fa',
    },
    {
      key: 'goldLevel' as const,
      name: '골드 획득량 증가',
      level: prestigeUpgrades.goldLevel || 0,
      currentDesc: `골드 획득 +${(prestigeUpgrades.goldLevel || 0) * 8}%`,
      nextDesc: `+${((prestigeUpgrades.goldLevel || 0) + 1) * 8}%`,
      icon: <Coins size={17} />,
      iconBg: 'rgba(245, 158, 11, 0.15)',
      iconColor: '#fbbf24',
    },
    {
      key: 'expLevel' as const,
      name: '경험치 획득량 증가',
      level: prestigeUpgrades.expLevel || 0,
      currentDesc: `경험치 획득 +${(prestigeUpgrades.expLevel || 0) * 8}%`,
      nextDesc: `+${((prestigeUpgrades.expLevel || 0) + 1) * 8}%`,
      icon: <Sparkles size={17} />,
      iconBg: 'rgba(56, 189, 248, 0.15)',
      iconColor: '#38bdf8',
    },
    {
      key: 'critDmgLevel' as const,
      name: '치명타 피해 증폭',
      level: prestigeUpgrades.critDmgLevel || 0,
      currentDesc: `치명타 피해 +${(prestigeUpgrades.critDmgLevel || 0) * 5}%`,
      nextDesc: `+${((prestigeUpgrades.critDmgLevel || 0) + 1) * 5}%`,
      icon: <Zap size={17} />,
      iconBg: 'rgba(168, 85, 247, 0.15)',
      iconColor: '#c084fc',
    },
  ];

  return (
    <div className="half-sheet-drawer">
      {/* Drawer Header */}
      <div className="drawer-header">
        <div className="drawer-title">
          <div className="drawer-title-icon">
            <Swords size={18} color="#f59e0b" />
          </div>
          <span>영웅 수첩</span>
          <span className="hero-level-chip">Lv.{stats.level}</span>
          <span className="hero-class-tag">{isPromoted ? currentClassConfig.promotionName : isPromotionPending ? `${currentClassConfig.promotionName} (대기)` : currentClassConfig.name}</span>
        </div>
        {onClose && (
          <button className="drawer-close-btn" onClick={onClose} title="닫기">
            <X size={18} color="#94a3b8" />
          </button>
        )}
      </div>

      <div className="drawer-content">
        {/* 3 Sub-tabs Nav */}
        <div className="hero-subtabs-nav">
          <button
            className={`hero-subtab-btn ${subTab === 'stats' ? 'subtab-active' : ''}`}
            onClick={() => {
              sound.playTap();
              setSubTab('stats');
            }}
          >
            <Swords size={13} />
            <span>스탯 강화</span>
          </button>
          <button
            className={`hero-subtab-btn ${subTab === 'skills' ? 'subtab-active' : ''}`}
            onClick={() => {
              sound.playTap();
              setSubTab('skills');
            }}
          >
            <Wand2 size={13} />
            <span>스킬 편성</span>
            {classSkills.some((s) => s.pieces >= s.piecesRequired) && (
              <span className="subtab-badge-dot" />
            )}
          </button>
          <button
            className={`hero-subtab-btn ${subTab === 'promotion' ? 'subtab-active' : ''}`}
            onClick={() => {
              sound.playTap();
              setSubTab('promotion');
            }}
          >
            <Crown size={13} />
            <span>전직 & 각성</span>
            {canPromote && <span className="subtab-badge-dot" />}
          </button>
          <button
            className={`hero-subtab-btn ${subTab === 'prestige' ? 'subtab-active subtab-prestige-active' : ''}`}
            onClick={() => {
              sound.playTap();
              setSubTab('prestige');
            }}
          >
            <Sparkles size={13} color={subTab === 'prestige' ? '#fbbf24' : '#c084fc'} />
            <span>환생</span>
            {isPrestigeUnlocked && <span className="subtab-badge-dot dot-star" />}
          </button>
        </div>

        {/* ========================================================
            TAB 1: STATS UPGRADE
           ======================================================== */}
        {subTab === 'stats' && (
          <>
            {/* Combat Power & Hero Showcase */}
            <div className="combat-power-banner">
              <div className="hero-mini-avatar-box">
                <img
                  src={isMage ? './assets/hero_mage.png' : './assets/hero_knight.png'}
                  alt="Hero"
                  className="hero-mini-avatar-img"
                />
              </div>
              <div className="power-banner-center">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span className="power-banner-label">종합 전투력</span>
                  <span className="power-banner-badge">
                    <Sparkles size={12} color="#f59e0b" />
                    <span>{isPromoted ? currentClassConfig.promotionSubTitle : currentClassConfig.subTitle}</span>
                  </span>
                </div>
                <span className="power-banner-val">{combatPower.toLocaleString()}</span>
                <div className="hero-exp-mini-bar" title={`경험치 ${stats.exp.toLocaleString()} / ${stats.maxExp.toLocaleString()}`}>
                  <div
                    className="hero-exp-mini-fill"
                    style={{ width: `${Math.min(100, Math.round((stats.exp / Math.max(1, stats.maxExp)) * 100))}%` }}
                  />
                  <span className="hero-exp-mini-txt">
                    Lv.{stats.level} EXP {Math.min(100, Math.round((stats.exp / Math.max(1, stats.maxExp)) * 100))}%
                  </span>
                </div>
              </div>
              {onSwitchClass && (
                <button
                  type="button"
                  data-testid="hero-switch-class-btn"
                  className="btn-game btn-game-wood hero-switch-class-pill"
                  onClick={() => onSwitchClass(isMage ? 'warrior' : 'mage')}
                  title="전사 / 마법사 직업 즉시 전환"
                >
                  <RefreshCw size={13} color="#fbbf24" />
                  <span>{isMage ? '전사 전환' : '마법사 전환'}</span>
                </button>
              )}
            </div>

            {/* 🎯 Current Growth Goal & Owned Currencies Bar */}
            <div className="hero-growth-goal-card">
              <div className="growth-goal-top-row">
                <span className="growth-goal-badge">성장 목표</span>
                <span className="growth-goal-text">
                  {isPromotionPending
                    ? `Lv.30 재달성 시 [${currentClassConfig.promotionName}] 전직 및 각성기 자동 복구 (현재 Lv.${stats.level}/30)`
                    : !hasPromotionQualification
                    ? `Lv.30 달성 & Ch.3-10 보스 격파 시 [${currentClassConfig.promotionName}] 전직 해금 (Lv.${stats.level}/30 · 최고 ${stage.highestChapter}-${stage.highestStage})`
                    : !isPrestigeUnlocked
                    ? `Ch.3-10 보스 격파 시 [환생 & 별가루 영구 강화] 해금 (현재 최고 ${stage.highestChapter}-${stage.highestStage})`
                    : <>상위 스테이지 돌파 후 환생 진행 가능 (예상 별가루 +{expectedReward.toLocaleString()} <Insignia name="dust" />)</>}
                </span>
                {!hasPromotionQualification && canPromote && (
                  <button
                    className="growth-goal-jump-btn"
                    onClick={() => {
                      sound.playTap();
                      setSubTab('promotion');
                    }}
                  >
                    전직 가능! →
                  </button>
                )}
              </div>
              <div className="growth-wallet-row">
                <div className="wallet-item-chip gold-chip">
                  <span>보유 골드</span>
                  <strong><Treasure kind="gold" /> {stats.gold.toLocaleString()}</strong>
                </div>
                <div className="wallet-item-chip stone-chip">
                  <span>강화석</span>
                  <strong><Treasure kind="stone" /> {enhancementStones.toLocaleString()}</strong>
                </div>
                <div className="wallet-item-chip stardust-chip">
                  <span>별가루</span>
                  <strong><Insignia name="dust" /> {stardust.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            {/* 4 Core Stats Grid (Interactive Breakdown) */}
            <div className="core-stats-deck">
              <div
                className="stat-card-glass stat-card-interactive"
                onClick={() => {
                  sound.playTap();
                  setBreakdownStat('atk');
                }}
                title="공격력 상세 기여도 보기"
              >
                <div className="stat-icon-wrapper atk-tint">
                  <Swords size={15} color="#ef4444" />
                </div>
                <div className="stat-texts">
                  <div className="stat-name-row">
                    <span className="stat-name">공격력 (ATK)</span>
                    <span className="stat-info-pill">분석</span>
                  </div>
                  <span className="stat-value">{totalAtk.toLocaleString()}</span>
                </div>
              </div>

              <div
                className="stat-card-glass stat-card-interactive"
                onClick={() => {
                  sound.playTap();
                  setBreakdownStat('hp');
                }}
                title="체력 상세 기여도 보기"
              >
                <div className="stat-icon-wrapper hp-tint">
                  <Heart size={15} color="#10b981" />
                </div>
                <div className="stat-texts">
                  <div className="stat-name-row">
                    <span className="stat-name">최대 체력 (HP)</span>
                    <span className="stat-info-pill">분석</span>
                  </div>
                  <span className="stat-value">{totalHp.toLocaleString()}</span>
                </div>
              </div>

              <div
                className="stat-card-glass stat-card-interactive"
                onClick={() => {
                  sound.playTap();
                  setBreakdownStat('def');
                }}
                title="방어력 상세 기여도 보기"
              >
                <div className="stat-icon-wrapper def-tint">
                  <Shield size={15} color="#38bdf8" />
                </div>
                <div className="stat-texts">
                  <div className="stat-name-row">
                    <span className="stat-name">방어력 (DEF)</span>
                    <span className="stat-info-pill">분석</span>
                  </div>
                  <span className="stat-value">{totalDef.toLocaleString()}</span>
                </div>
              </div>

              <div className="stat-card-glass">
                <div className="stat-icon-wrapper crit-tint">
                  <Zap size={15} color="#f59e0b" />
                </div>
                <div className="stat-texts">
                  <span className="stat-name">치명타 확률</span>
                  <span className="stat-value">{Math.round(stats.critRate * 100)}%</span>
                </div>
              </div>
            </div>


            {/* Multiplier Row */}
            <div className="upgrade-multiplier-row">
              <span className="multiplier-text">강화 배율 설정</span>
              <div className="multiplier-btn-group">
                <button
                  className={`multiplier-pill-btn ${multiplier === 1 ? 'pill-active' : ''}`}
                  onClick={() => setMultiplier(1)}
                >
                  +1
                </button>
                <button
                  className={`multiplier-pill-btn ${multiplier === 10 ? 'pill-active' : ''}`}
                  onClick={() => setMultiplier(10)}
                >
                  +10
                </button>
                <button
                  className={`multiplier-pill-btn ${multiplier === 'max' ? 'pill-active' : ''}`}
                  onClick={() => setMultiplier('max')}
                >
                  MAX
                </button>
              </div>
            </div>

            {/* Stat Upgrade Cards */}
            <div className="stat-upgrade-list">
              {/* ATK */}
              {(() => {
                const curBaseAtk = stats.baseAtk + (stats.atkLevel - 1) * 4;
                const deltaAtk = atkInfo.count * 4;
                const nextBaseAtk = curBaseAtk + deltaAtk;
                const shortageAtk = Math.max(0, atkInfo.cost - stats.gold);
                return (
                  <div className="parchment-panel upgrade-card-row upgrade-card-col-wrap">
                    <div className="upgrade-card-main-line">
                      <div className="upgrade-meta-left">
                        <div className="upgrade-icon-slot atk-glow">
                          <Swords size={18} color="#ef4444" />
                        </div>
                        <div className="upgrade-name-col">
                          <div className="upgrade-name-title-row">
                            <span className="upgrade-title-txt">공격력 강화</span>
                            <span className={`upgrade-afford-tag ${atkInfo.canAfford ? 'tag-ready' : 'tag-short'}`}>
                              {atkInfo.canAfford ? '강화 가능' : '골드 부족'}
                            </span>
                            {bumpStat?.stat === 'atk' && (
                              <span className="stat-bump-badge">+{bumpStat.amount * 4}</span>
                            )}
                          </div>
                          <span className="upgrade-lvl-txt">
                            Lv.{stats.atkLevel} → <span className="next-lvl-highlight">Lv.{atkInfo.nextLvl}</span>
                          </span>
                          <span className="upgrade-delta-txt">
                            기본 ATK {curBaseAtk.toLocaleString()} → <strong>{nextBaseAtk.toLocaleString()} (+{deltaAtk})</strong>
                          </span>
                        </div>
                      </div>
                      <button
                        className={`btn-game ${atkInfo.canAfford ? 'btn-game-gold' : 'btn-game-wood'} upgrade-buy-btn`}
                        disabled={!atkInfo.canAfford}
                        onClick={() => handleUpgrade('atk', atkInfo.count)}
                      >
                        <span className="buy-count-label">+{atkInfo.count} 레벨 (+{deltaAtk} ATK)</span>
                        <span className="buy-cost-label"><Treasure kind="gold" /> {atkInfo.cost.toLocaleString()}</span>
                      </button>
                    </div>
                    {!atkInfo.canAfford && (
                      <div className="upgrade-shortage-bar">
                        <span className="shortage-amount-txt"><Treasure kind="gold" /> {shortageAtk.toLocaleString()} 골드 부족</span>
                        <div className="shortage-links-group">
                          <button
                            className="shortage-go-btn"
                            onClick={() => {
                              sound.playTap();
                              if (onNavigateTab) onNavigateTab('adventure');
                              else if (onClose) onClose();
                            }}
                          >
                            <Insignia name="battle" /> 일반 전투
                          </button>
                          <button
                            className="shortage-go-btn shortage-dungeon-btn"
                            onClick={() => {
                              sound.playTap();
                              if (onNavigateTab) onNavigateTab('dungeon');
                            }}
                          >
                            <Insignia name="mine" /> 황금 광산
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* HP */}
              {(() => {
                const curBaseHp = stats.baseHp + (stats.hpLevel - 1) * 35;
                const deltaHp = hpInfo.count * 35;
                const nextBaseHp = curBaseHp + deltaHp;
                const shortageHp = Math.max(0, hpInfo.cost - stats.gold);
                return (
                  <div className="parchment-panel upgrade-card-row upgrade-card-col-wrap">
                    <div className="upgrade-card-main-line">
                      <div className="upgrade-meta-left">
                        <div className="upgrade-icon-slot hp-glow">
                          <Heart size={18} color="#10b981" />
                        </div>
                        <div className="upgrade-name-col">
                          <div className="upgrade-name-title-row">
                            <span className="upgrade-title-txt">생명력 강화</span>
                            <span className={`upgrade-afford-tag ${hpInfo.canAfford ? 'tag-ready' : 'tag-short'}`}>
                              {hpInfo.canAfford ? '강화 가능' : '골드 부족'}
                            </span>
                            {bumpStat?.stat === 'hp' && (
                              <span className="stat-bump-badge">+{bumpStat.amount * 35}</span>
                            )}
                          </div>
                          <span className="upgrade-lvl-txt">
                            Lv.{stats.hpLevel} → <span className="next-lvl-highlight">Lv.{hpInfo.nextLvl}</span>
                          </span>
                          <span className="upgrade-delta-txt">
                            기본 HP {curBaseHp.toLocaleString()} → <strong>{nextBaseHp.toLocaleString()} (+{deltaHp})</strong>
                          </span>
                        </div>
                      </div>
                      <button
                        className={`btn-game ${hpInfo.canAfford ? 'btn-game-green' : 'btn-game-wood'} upgrade-buy-btn`}
                        disabled={!hpInfo.canAfford}
                        onClick={() => handleUpgrade('hp', hpInfo.count)}
                      >
                        <span className="buy-count-label">+{hpInfo.count} 레벨 (+{deltaHp} HP)</span>
                        <span className="buy-cost-label"><Treasure kind="gold" /> {hpInfo.cost.toLocaleString()}</span>
                      </button>
                    </div>
                    {!hpInfo.canAfford && (
                      <div className="upgrade-shortage-bar">
                        <span className="shortage-amount-txt"><Treasure kind="gold" /> {shortageHp.toLocaleString()} 골드 부족</span>
                        <div className="shortage-links-group">
                          <button
                            className="shortage-go-btn"
                            onClick={() => {
                              sound.playTap();
                              if (onNavigateTab) onNavigateTab('adventure');
                              else if (onClose) onClose();
                            }}
                          >
                            <Insignia name="battle" /> 일반 전투
                          </button>
                          <button
                            className="shortage-go-btn shortage-dungeon-btn"
                            onClick={() => {
                              sound.playTap();
                              if (onNavigateTab) onNavigateTab('dungeon');
                            }}
                          >
                            <Insignia name="mine" /> 황금 광산
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* DEF */}
              {(() => {
                const curBaseDef = stats.baseDef + (stats.defLevel - 1) * 2;
                const deltaDef = defInfo.count * 2;
                const nextBaseDef = curBaseDef + deltaDef;
                const shortageDef = Math.max(0, defInfo.cost - stats.gold);
                return (
                  <div className="parchment-panel upgrade-card-row upgrade-card-col-wrap">
                    <div className="upgrade-card-main-line">
                      <div className="upgrade-meta-left">
                        <div className="upgrade-icon-slot def-glow">
                          <Shield size={18} color="#38bdf8" />
                        </div>
                        <div className="upgrade-name-col">
                          <div className="upgrade-name-title-row">
                            <span className="upgrade-title-txt">방어력 강화</span>
                            <span className={`upgrade-afford-tag ${defInfo.canAfford ? 'tag-ready' : 'tag-short'}`}>
                              {defInfo.canAfford ? '강화 가능' : '골드 부족'}
                            </span>
                            {bumpStat?.stat === 'def' && (
                              <span className="stat-bump-badge">+{bumpStat.amount * 2}</span>
                            )}
                          </div>
                          <span className="upgrade-lvl-txt">
                            Lv.{stats.defLevel} → <span className="next-lvl-highlight">Lv.{defInfo.nextLvl}</span>
                          </span>
                          <span className="upgrade-delta-txt">
                            기본 DEF {curBaseDef.toLocaleString()} → <strong>{nextBaseDef.toLocaleString()} (+{deltaDef})</strong>
                          </span>
                        </div>
                      </div>
                      <button
                        className={`btn-game ${defInfo.canAfford ? 'btn-game-blue' : 'btn-game-wood'} upgrade-buy-btn`}
                        disabled={!defInfo.canAfford}
                        onClick={() => handleUpgrade('def', defInfo.count)}
                      >
                        <span className="buy-count-label">+{defInfo.count} 레벨 (+{deltaDef} DEF)</span>
                        <span className="buy-cost-label"><Treasure kind="gold" /> {defInfo.cost.toLocaleString()}</span>
                      </button>
                    </div>
                    {!defInfo.canAfford && (
                      <div className="upgrade-shortage-bar">
                        <span className="shortage-amount-txt"><Treasure kind="gold" /> {shortageDef.toLocaleString()} 골드 부족</span>
                        <div className="shortage-links-group">
                          <button
                            className="shortage-go-btn"
                            onClick={() => {
                              sound.playTap();
                              if (onNavigateTab) onNavigateTab('adventure');
                              else if (onClose) onClose();
                            }}
                          >
                            <Insignia name="battle" /> 일반 전투
                          </button>
                          <button
                            className="shortage-go-btn shortage-dungeon-btn"
                            onClick={() => {
                              sound.playTap();
                              if (onNavigateTab) onNavigateTab('dungeon');
                            }}
                          >
                            <Insignia name="mine" /> 황금 광산
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </>
        )}

        {/* ========================================================
            TAB 2: SKILL LOADOUT & COLLECTION (Active Class Only)
           ======================================================== */}
        {subTab === 'skills' && (() => {
          const totalSkillBonus = calculateTotalSkillOwnedBonus(skills);
          const ownedSkillsCount = skills.filter((s) => s.owned).length;
          const totalSkillsCount = skills.length;
          const upgradeableSkills = classSkills.filter((s) => s.owned && s.pieces >= s.piecesRequired);

          return (
            <div className="skills-subtab-container">
              {/* Skill Collection Power Summary Card */}
              <div className="collection-summary-card">
                <div className="collection-card-header">
                  <div className="collection-title-row">
                    <Layers size={16} color="#fbbf24" />
                    <strong className="collection-card-title">스킬 수집 & 보유 효과 (계정 상시 적용)</strong>
                  </div>
                  <div className="collection-badge">
                    수집 {ownedSkillsCount} / {totalSkillsCount}
                  </div>
                </div>
                <div className="collection-stats-grid">
                  <div className="collection-stat-chip">
                    <span className="stat-name">보유 ATK</span>
                    <strong className="stat-val text-red">+{totalSkillBonus.ownedAtk.toLocaleString()}</strong>
                  </div>
                  <div className="collection-stat-chip">
                    <span className="stat-name">보유 HP</span>
                    <strong className="stat-val text-green">+{totalSkillBonus.ownedHp.toLocaleString()}</strong>
                  </div>
                  <div className="collection-stat-chip">
                    <span className="stat-name">보유 DEF</span>
                    <strong className="stat-val text-blue">+{totalSkillBonus.ownedDef.toLocaleString()}</strong>
                  </div>
                  <div className="collection-stat-chip">
                    <span className="stat-name">치명타 피해</span>
                    <strong className="stat-val text-yellow">+{totalSkillBonus.ownedCritDmg}%</strong>
                  </div>
                </div>
              </div>

              {/* Skills Action Bar: Batch Upgrade & Auto Equip */}
              <div className="equip-control-action-bar">
                <span className="slots-deck-desc" style={{ fontSize: '11px', color: '#94a3b8' }}>
                  스킬 레벨 상승 시 계정 전체 스탯 추가 강화
                </span>
                <div className="equip-action-btns">
                  <button
                    className="btn-game btn-game-gold equip-batch-btn"
                    disabled={upgradeableSkills.length === 0}
                    onClick={() => {
                      if (onBatchUpgradeSkills) {
                        sound.playUpgrade();
                        onBatchUpgradeSkills();
                      }
                    }}
                    title="강화 가능한 모든 직업 스킬 일괄 강화"
                  >
                    <ChevronsUp size={15} />
                    <span>일괄 강화 ({upgradeableSkills.length})</span>
                  </button>
                  <button
                    className="btn-game btn-game-blue equip-auto-btn"
                    onClick={() => {
                      if (onAutoEquipSkills) {
                        sound.playFanfare();
                        onAutoEquipSkills();
                      }
                    }}
                    title="현재 직업 최적 DPS 스킬 자동 편성"
                  >
                    <Zap size={15} />
                    <span>자동 장착</span>
                  </button>
                </div>
              </div>

              {/* 4 Skill Slots Deck */}
              <div className="parchment-panel skill-slots-deck-panel">
                <div className="slots-deck-header">
                  <span className="slots-deck-title"><Insignia name="bolt" /> 자동 발동 스킬 슬롯 (1 ~ 4)</span>
                  <span className="slots-deck-desc">슬롯을 선택한 후 아래 보유 스킬을 장착하세요</span>
                </div>

                <div className="equipped-slots-grid">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const skillId = equippedSkillIds[slotIdx];
                    const eqSkill = skillId ? skills.find((s) => s.id === skillId) : null;
                    const isSelected = selectedSlotIndex === slotIdx;

                    return (
                      <div
                        key={slotIdx}
                        data-testid={`hero-skill-slot-${slotIdx}`}
                        className={`hero-skill-slot-card ${isSelected ? 'slot-card-selected' : ''}`}
                        onClick={() => {
                          sound.playTap();
                          setSelectedSlotIndex(slotIdx);
                        }}
                      >
                        <div className="slot-index-pip">슬롯 {slotIdx + 1}</div>
                        {eqSkill ? (
                          <div className="slot-card-body">
                            <SkillEmblem skillId={eqSkill.id} effectType={eqSkill.effectType} size={32} />
                            <span className="slot-skill-name">{eqSkill.name}</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <span className="slot-skill-lvl">Lv.{eqSkill.level}</span>
                              <button
                                type="button"
                                className="slot-inspect-mini-btn"
                                title="스킬 상세 정보"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  sound.playTap();
                                  setInspectSkillId(eqSkill.id);
                                }}
                              >
                                <Info size={10} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="slot-empty-body">
                            <Plus size={16} color="#64748b" />
                            <span className="empty-txt">비어있음</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Owned Class Skills List */}
              <div className="skills-collection-header">
                <span className="collection-title">
                  {currentClassConfig.name} 스킬 도감 & 보관함 ({classSkills.length + awakenings.length})
                </span>
                <span className="collection-hint">카드를 눌러 상세 모션·연출 및 장착 슬롯을 설정하세요</span>
              </div>

              <div className="skills-collection-list">
                {[...classSkills, ...awakenings].map((skill) => {
                  const isEquippedInSlot = equippedSkillIds.indexOf(skill.id);
                  const isEquipped = isEquippedInSlot !== -1;
                  const reqPieces = skill.piecesRequired || getSkillPiecesRequired(skill);
                  const canLevelUp = skill.owned && skill.pieces >= reqPieces;
                  const ownedStats = calculateSkillOwnedStats(skill);
                  const elemMeta = getSkillElementMeta(skill.effectType);
                  const rConf = RARITY_CONFIGS[skill.rarity] || RARITY_CONFIGS.common;
                  const totalMultPct = Math.round((skill.baseDamageMult + (skill.level - 1) * skill.damageMultPerLevel) * 100);

                  return (
                    <div
                      key={skill.id}
                      data-testid={`skill-card-${skill.id}`}
                      className={`parchment-panel skill-card-row ${isEquipped ? 'skill-card-equipped' : ''}`}
                      style={{
                        borderColor: isEquipped ? '#fbbf24' : elemMeta.border,
                      }}
                      onClick={() => {
                        sound.playTap();
                        setInspectSkillId(skill.id);
                      }}
                    >
                      <div className="skill-card-main">
                        <div className="skill-icon-frame" style={{ borderColor: rConf.borderColor }}>
                          <SkillEmblem skillId={skill.id} effectType={skill.effectType} size={38} />
                          <span className="skill-lvl-badge">Lv.{skill.level}</span>
                          {canLevelUp && (
                            <div className="skill-up-badge">UP</div>
                          )}
                        </div>
                        <div className="skill-info-col">
                          <div className="skill-name-row">
                            <span className="skill-name-txt" style={{ color: skill.rarity === 'common' ? '#f8fafc' : rConf.color }}>{skill.name}</span>
                            <span
                              className="skill-elem-tag"
                              style={{ color: elemMeta.color, background: elemMeta.bg, borderColor: elemMeta.border }}
                            >
                              {elemMeta.label}
                            </span>
                            <span className="skill-rarity-tag" style={{ color: skill.rarity === "common" ? "#e4d1b5" : rConf.color }}>
                              {skill.isAwakening ? '각성기' : rConf.label}
                            </span>
                            <span className="skill-cooldown-badge">
                              {skill.isAwakening ? '게이지 100% 발동' : `쿨타임 ${skill.cooldown}초`}
                            </span>
                          </div>
                          <div className="skill-desc-txt">{skill.description}</div>
                          <div className="skill-combat-spec-row">
                            <span>시전당 피해 배율 <strong>{totalMultPct}%</strong></span>
                            <span className="skill-detail-open-hint">상세 보기 →</span>
                          </div>

                          {/* Skill Owned Effect Preview */}
                          {skill.owned && (
                            <div className="skill-owned-effect-badge">
                              <span style={{ color: '#fbbf24', fontWeight: 800 }}>보유 효과:</span>{' '}
                              {ownedStats.ownedAtk > 0 && <span className="text-red">ATK +{ownedStats.ownedAtk} </span>}
                              {ownedStats.ownedHp > 0 && <span className="text-green">HP +{ownedStats.ownedHp} </span>}
                              {ownedStats.ownedDef > 0 && <span className="text-blue">DEF +{ownedStats.ownedDef} </span>}
                              {ownedStats.ownedCritDmg > 0 && <span className="text-yellow">치명피해 +{ownedStats.ownedCritDmg}% </span>}
                            </div>
                          )}

                          {/* Piece progress bar */}
                          {skill.owned && (
                            <div className="skill-piece-progress-box">
                              <div className="piece-text-row">
                                <span className="piece-label">스킬 조각</span>
                                <span className="piece-val">
                                  {skill.pieces} / {reqPieces}
                                </span>
                              </div>
                              <div className="piece-track">
                                <div
                                  className="piece-fill"
                                  style={{
                                    width: `${Math.min(100, Math.round((skill.pieces / reqPieces) * 100))}%`,
                                    backgroundColor: skill.pieces >= reqPieces ? '#22c55e' : '#38bdf8',
                                  }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="skill-actions-row" onClick={(e) => e.stopPropagation()}>
                        {/* Level Up Button */}
                        <button
                          type="button"
                          className="btn-game btn-game-gold skill-action-btn"
                          disabled={!canLevelUp}
                          onClick={() => {
                            if (canLevelUp && onUpgradeSkill) {
                              sound.playFanfare();
                              onUpgradeSkill(skill.id);
                            }
                          }}
                        >
                          <Sparkles size={12} />
                          <span>레벨업</span>
                        </button>

                        {/* Equip / Unequip Button (Regular skills only; Awakening is auto-equipped in slot 5) */}
                        {skill.isAwakening ? (
                          <button
                            type="button"
                            className="btn-game btn-game-purple skill-action-btn"
                            onClick={() => {
                              sound.playTap();
                              setInspectSkillId(skill.id);
                            }}
                          >
                            <Crown size={12} />
                            <span>{awakeningUnlocked ? '각성 슬롯 활성' : '전직 시 해금'}</span>
                          </button>
                        ) : isEquipped ? (
                          <button
                            type="button"
                            className="btn-game btn-game-wood skill-action-btn"
                            onClick={() => {
                              if (onEquipSkill) {
                                sound.playTap();
                                onEquipSkill(isEquippedInSlot, null);
                              }
                            }}
                          >
                            <Check size={12} color="#10b981" />
                            <span>슬롯 {isEquippedInSlot + 1} 해제</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-game btn-game-ruby skill-action-btn"
                            disabled={!skill.owned}
                            onClick={() => {
                              if (skill.owned && onEquipSkill) {
                                sound.playTap();
                                onEquipSkill(selectedSlotIndex, skill.id);
                              }
                            }}
                          >
                            <span>슬롯 {selectedSlotIndex + 1} 장착</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}


        {/* ========================================================
            TAB 3: PROMOTION & AWAKENING SYSTEM
           ======================================================== */}
        {subTab === 'promotion' && (
          <div className="promotion-subtab-container">
            {/* Current Class Overview Card */}
            <div className="parchment-panel class-current-card">
              <div className="class-current-avatar-col">
                <img
                  src={isMage ? './assets/hero_mage.png' : './assets/hero_knight.png'}
                  alt={currentClassConfig.name}
                  className="class-current-sprite"
                />
              </div>
              <div className="class-current-info-col">
                <div className="class-badge-title-row">
                  <span className="class-title-large">
                    {isPromoted ? currentClassConfig.promotionName : isPromotionPending ? `${currentClassConfig.promotionName} (대기)` : currentClassConfig.name}
                  </span>
                  <span className={`class-rank-badge ${isPromoted ? 'rank-promoted' : isPromotionPending ? 'rank-pending' : 'rank-base'}`}>
                    {isPromoted ? <>각성 달성 <Insignia name="crown" /></> : isPromotionPending ? '자격 보존 (Lv.30 복구)' : '기본 직업'}
                  </span>
                </div>
                <span className="class-motto-txt">
                  {isPromoted ? currentClassConfig.promotionDesc : currentClassConfig.description}
                </span>
                <div className="class-bonuses-row">
                  <span className="bonus-chip">체력 x{currentClassConfig.statBuffs.hpMult}</span>
                  <span className="bonus-chip">방어 x{currentClassConfig.statBuffs.defMult}</span>
                  <span className="bonus-chip">공격 x{currentClassConfig.statBuffs.atkMult}</span>
                  {onSwitchClass && (
                    <button
                      type="button"
                      className="bonus-chip class-switch-inline-btn"
                      onClick={() => onSwitchClass(isMage ? 'warrior' : 'mage')}
                    >
                      <RefreshCw size={10} />
                      <span>{isMage ? '전사 클래스로 변경' : '마법사 클래스로 변경'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Target Promotion Stage Card */}
            <div className="parchment-panel promotion-dest-card">
              <div className="dest-header">
                <Crown size={16} color="#fbbf24" />
                <span className="dest-title">
                  {isPromoted ? '현재 전직 완료' : `다음 목표: ${currentClassConfig.promotionName}`}
                </span>
              </div>

              {/* Stat Buffs Comparison */}
              <div className="dest-buffs-grid">
                <div className="buff-cell">
                  <span className="buff-cell-label">공격 속도</span>
                  <span className="buff-cell-val">+{Math.round(currentClassConfig.promotionBuffs.atkSpeedBonus * 100)}%</span>
                </div>
                <div className="buff-cell">
                  <span className="buff-cell-label">치명타 확률</span>
                  <span className="buff-cell-val">+{Math.round(currentClassConfig.promotionBuffs.critRateBonus * 100)}%</span>
                </div>
                <div className="buff-cell">
                  <span className="buff-cell-label">스킬 데미지</span>
                  <span className="buff-cell-val">+{Math.round(currentClassConfig.promotionBuffs.skillDamageBonus * 100)}%</span>
                </div>
                <div className="buff-cell">
                  <span className="buff-cell-label">스킬 쿨다운</span>
                  <span className="buff-cell-val">-{Math.round(currentClassConfig.promotionBuffs.cooldownReduction * 100)}%</span>
                </div>
              </div>

              {/* Awakening Skill Showcase */}
              {awakeningSkill && (
                <div
                  className="awakening-preview-box"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    sound.playTap();
                    setInspectSkillId(awakeningSkill.id);
                  }}
                >
                  <div className="awakening-preview-top">
                    <SkillEmblem skillId={awakeningSkill.id} effectType={awakeningSkill.effectType} size={38} />
                    <div className="awakening-preview-names">
                      <span className="awakening-preview-name">{awakeningSkill.name}</span>
                      <span className="awakening-preview-type">전직 전용 궁극 각성기 (클릭 시 상세 보기)</span>
                    </div>
                    <span className="awakening-preview-hits">{awakeningSkill.hits}연타 강타</span>
                  </div>
                  <div className="awakening-preview-desc">{awakeningSkill.description}</div>
                  <div className="awakening-rule-hint">
                    전투 중 기본 공격 및 스킬 적중으로 각성 게이지 100% 충전 시 <strong>자동 발동</strong>
                  </div>
                </div>
              )}

              {/* Promotion Requirements Checklist (When not yet promoted and no qualification) */}
              {!hasPromotionQualification && (
                <div className="promotion-checklist-box">
                  <span className="checklist-heading">전직 심사 조건</span>
                  <div className="checklist-item-row">
                    <span className={`check-pip ${reqLevelMet ? 'pip-pass' : 'pip-fail'}`}>
                      {reqLevelMet ? <Insignia name="check" /> : <Insignia name="close" />}
                    </span>
                    <span className="check-text">영웅 레벨 30 달성 (현재: Lv.{stats.level})</span>
                  </div>
                  <div className="checklist-item-row">
                    <span className={`check-pip ${reqStageMet ? 'pip-pass' : 'pip-fail'}`}>
                      {reqStageMet ? <Insignia name="check" /> : <Insignia name="close" />}
                    </span>
                    <span className="check-text">
                      보스 스테이지 3-10 격파 (현재 진행: {stage.chapter}-{stage.stage})
                    </span>
                  </div>
                  <div className="checklist-item-row">
                    <span className={`check-pip ${reqGoldMet ? 'pip-pass' : 'pip-fail'}`}>
                      {reqGoldMet ? <Insignia name="check" /> : <Insignia name="close" />}
                    </span>
                    <span className="check-text">
                      10,000 골드 보유 (현재: {stats.gold.toLocaleString()} <Treasure kind="gold" />)
                    </span>
                  </div>
                  <div className="checklist-item-row">
                    <span className={`check-pip ${reqSealMet ? 'pip-pass' : 'pip-fail'}`}>
                      {reqSealMet ? <Insignia name="check" /> : <Insignia name="close" />}
                    </span>
                    <span className="check-text">
                      전직의 인장 1개 보유 (현재: {promotionSeals}개)
                    </span>
                  </div>

                  <button
                    className={`btn-game ${canPromote ? 'btn-game-gold' : 'btn-game-wood'} promote-action-btn`}
                    disabled={!canPromote}
                    onClick={() => {
                      if (canPromote && onPromote) {
                        sound.playFanfare();
                        onPromote();
                      }
                    }}
                  >
                    <Crown size={15} />
                    <span>{currentClassConfig.promotionName}(으)로 전직하기</span>
                  </button>
                </div>
              )}

              {/* Promotion Qualified but waiting for Lv. 30 post-prestige */}
              {isPromotionPending && (
                <div className="promotion-pending-box" style={{
                  padding: '14px 16px',
                  background: 'linear-gradient(135deg, rgba(30, 27, 75, 0.75) 0%, rgba(15, 23, 42, 0.85) 100%)',
                  borderRadius: '12px',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  marginTop: '10px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24', fontWeight: 700, fontSize: '13.5px' }}>
                    <Crown size={16} />
                    <span>전직 자격 영구 보존 중 ({currentClassConfig.promotionName})</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '11.5px', color: '#94a3b8', lineHeight: 1.45 }}>
                    환생 전 획득한 전직 자격이 안전하게 보존되었습니다. 재시험이나 추가 비용 없이, 영웅 레벨 30 재달성 시 기존 전직의 스탯 버프와 궁극 각성기가 즉시 자동 복구됩니다!
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: '#e2e8f0' }}>
                    <span>레벨 30 복구 진행도</span>
                    <strong style={{ color: '#fbbf24' }}>Lv.{stats.level} / 30 ({Math.min(100, Math.floor((stats.level / 30) * 100))}%)</strong>
                  </div>
                  <div style={{ width: '100%', height: '7px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, (stats.level / 30) * 100)}%`, height: '100%', background: 'linear-gradient(90deg, #f59e0b, #fbbf24)', borderRadius: '4px', transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              )}

              {isPromoted && (
                <div className="promoted-success-banner">
                  <Sparkles size={16} color="#fbbf24" />
                  <span>전직 및 각성기 해금 완료! 전장에서 찬란한 극의를 펼쳐보세요.</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: PRESTIGE & PERMANENT UPGRADES
           ======================================================== */}
        {subTab === 'prestige' && (
          <div className="prestige-subtab-container">
            {/* 1. Prestige Status & Stardust Balance Card */}
            <div className="parchment-panel prestige-summary-card">
              <div className="prestige-summary-header">
                <div className="prestige-badge-pill">
                  <Sparkles size={14} color="#fbbf24" />
                  <span>환생 {prestigeCount}회 완료</span>
                </div>
                <div className="stardust-balance-pill">
                  <span className="balance-label">보유 별가루</span>
                  <span className="balance-val"><Insignia name="dust" /> {stardust.toLocaleString()}</span>
                </div>
              </div>

              {/* Unlock / Progress Banner */}
              {isPrestigeUnlocked ? (
                <div className="prestige-ready-banner">
                  <div className="ready-text-col">
                    <div className="ready-title"><Insignia name="star" /> 환생 준비 완료</div>
                    <div className="ready-desc">
                      현재 성장치 기준 예상 별가루: <strong>+{expectedReward.toLocaleString()}</strong>
                    </div>
                  </div>
                  <button
                    className="btn-prestige-action"
                    onClick={() => {
                      sound.playTap();
                      if (onOpenPrestigeModal) onOpenPrestigeModal();
                    }}
                  >
                    <Sparkles size={14} />
                    <span>환생하기</span>
                  </button>
                </div>
              ) : (
                <div className="prestige-locked-banner">
                  <Lock size={16} color="#94a3b8" />
                  <div className="locked-text-col">
                    <div className="locked-title">환생 조건 미달성</div>
                    <div className="locked-desc">
                      챕터 3 보스(3-10) 격파 시 해금 (현재 최고: {stage.highestChapter}-{stage.highestStage})
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. 5 Permanent Stardust Upgrades Section */}
            <div className="prestige-upgrades-section">
              <div className="section-title-row">
                <span className="section-title-text"><Insignia name="dust" /> 별빛 영구 강화</span>
                <span className="section-subtitle-text">환생 후에도 영구히 유지되는 절대적 힘</span>
              </div>

              <div className="prestige-upgrades-list">
                {prestigeUpgradeItems.map((item) => {
                  const cost = getPrestigeUpgradeCost(item.level);
                  const canAfford = stardust >= cost;
                  const shortage = Math.max(0, cost - stardust);

                  return (
                    <div key={item.key} className="prestige-upgrade-card">
                      <div className="upgrade-icon-box" style={{ background: item.iconBg, color: item.iconColor }}>
                        {item.icon}
                      </div>

                      <div className="upgrade-info-col">
                        <div className="upgrade-name-row">
                          <span className="upgrade-name">{item.name}</span>
                          <span className="upgrade-lvl">Lv.{item.level}</span>
                          <span className={`upgrade-afford-tag ${canAfford ? 'tag-ready' : 'tag-short-star'}`}>
                            {canAfford ? '강화 가능' : <><Insignia name="dust" /> {shortage.toLocaleString()} 부족</>}
                          </span>
                        </div>
                        <div className="upgrade-effect-row">
                          <span className="upgrade-effect-current">{item.currentDesc}</span>
                          <ArrowRight size={11} color="#64748b" />
                          <span className="upgrade-effect-next">{item.nextDesc}</span>
                        </div>
                        {!canAfford && (
                          <div className="stardust-shortage-action-row">
                            {isPrestigeUnlocked ? (
                              <button
                                className="shortage-go-btn shortage-star-btn"
                                onClick={() => {
                                  sound.playTap();
                                  if (onOpenPrestigeModal) onOpenPrestigeModal();
                                }}
                              >
                                <Insignia name="dust" /> 환생 진행 (+{expectedReward} 별가루 획득)
                              </button>
                            ) : (
                              <button
                                className="shortage-go-btn"
                                onClick={() => {
                                  sound.playTap();
                                  if (onNavigateTab) onNavigateTab('adventure');
                                  else if (onClose) onClose();
                                }}
                              >
                                <Insignia name="battle" /> Ch.3-10 보스 격파하러 이동
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        className={`upgrade-buy-btn ${canAfford ? 'can-buy' : 'cant-buy'}`}
                        disabled={!canAfford}
                        onClick={() => {
                          if (canAfford && onUpgradePrestige) {
                            sound.playPowerUp();
                            onUpgradePrestige(item.key);
                          }
                        }}
                      >
                        <span className="upgrade-btn-label">강화</span>
                        <div className="upgrade-btn-cost">
                          <Sparkles size={11} />
                          <span>{cost.toLocaleString()}</span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stat Breakdown Modal (Portal) */}
      <GameModalPortal
        isOpen={Boolean(breakdownStat)}
        onClose={() => setBreakdownStat(null)}
        dataTestId="stat-breakdown-modal"
        ariaLabel="능력치 기여도 분석"
      >
        {breakdownStat && (
          <div className="modal-content stat-breakdown-modal" onClick={(e) => e.stopPropagation()}>
            <div className="breakdown-header">
              <div className="breakdown-title-row">
                {breakdownStat === 'atk' ? (
                  <Swords size={18} color="#ef4444" />
                ) : breakdownStat === 'hp' ? (
                  <Heart size={18} color="#10b981" />
                ) : (
                  <Shield size={18} color="#38bdf8" />
                )}
                <h3 className="breakdown-title">
                  {breakdownStat === 'atk'
                    ? '공격력 (ATK) 기여도 분석'
                    : breakdownStat === 'hp'
                    ? '체력 (HP) 기여도 분석'
                    : '방어력 (DEF) 기여도 분석'}
                </h3>
              </div>
              <button className="breakdown-close-btn" onClick={() => setBreakdownStat(null)} aria-label="닫기">
                <Insignia name="close" />
              </button>
            </div>

            {/* Total Result Showcase */}
            <div className="breakdown-total-card">
              <span className="total-label">최종 적용 능력치</span>
              <span className="total-val">
                {breakdownStat === 'atk'
                  ? totalAtk.toLocaleString()
                  : breakdownStat === 'hp'
                  ? totalHp.toLocaleString()
                  : totalDef.toLocaleString()}
              </span>
            </div>

            {/* Step-by-Step Layered Calculation */}
            <div className="breakdown-sources-list">
              <div className="source-row">
                <span className="source-name">1. 캐릭터 기본 성장치</span>
                <strong className="source-val text-white">
                  {breakdownStat === 'atk'
                    ? (stats.baseAtk + (stats.atkLevel - 1) * 4).toLocaleString()
                    : breakdownStat === 'hp'
                    ? (stats.baseHp + (stats.hpLevel - 1) * 35).toLocaleString()
                    : (stats.baseDef + (stats.defLevel - 1) * 2).toLocaleString()}
                </strong>
              </div>
              <div className="source-sub-desc">
                기본 스탯 + 골드 레벨업 Lv.{breakdownStat === 'atk' ? stats.atkLevel : breakdownStat === 'hp' ? stats.hpLevel : stats.defLevel}
              </div>

              {(() => {
                const eqStatVal = Object.values(equipped).reduce((sum, item) => {
                  if (!item) return sum;
                  return sum + (breakdownStat === 'atk' ? item.atk || 0 : breakdownStat === 'hp' ? item.hp || 0 : item.def || 0);
                }, 0);
                return (
                  <>
                    <div className="source-row">
                      <span className="source-name">2. 장착 장비 효과 (착용 4슬롯)</span>
                      <strong className="source-val text-white">+{eqStatVal.toLocaleString()}</strong>
                    </div>
                    <div className="source-sub-desc">현재 장착된 장비들의 착용 능력치 합산</div>
                  </>
                );
              })()}

              <div className="source-row">
                <span className="source-name">3. 장비 도감 보유 효과 (계정 상시)</span>
                <strong className="source-val text-green">
                  +{breakdownStat === 'atk'
                    ? equipmentOwnedBonus.ownedAtk.toLocaleString()
                    : breakdownStat === 'hp'
                    ? equipmentOwnedBonus.ownedHp.toLocaleString()
                    : equipmentOwnedBonus.ownedDef.toLocaleString()}
                </strong>
              </div>
              <div className="source-sub-desc">수집한 모든 장비 레벨에 따른 영구 계정 패시브 합산</div>

              <div className="source-row">
                <span className="source-name">4. 스킬 도감 보유 효과 (계정 상시)</span>
                <strong className="source-val text-yellow">
                  +{breakdownStat === 'atk'
                    ? skillOwnedBonus.ownedAtk.toLocaleString()
                    : breakdownStat === 'hp'
                    ? skillOwnedBonus.ownedHp.toLocaleString()
                    : skillOwnedBonus.ownedDef.toLocaleString()}
                </strong>
              </div>
              <div className="source-sub-desc">수집한 전사/마법사 스킬 레벨에 따른 영구 계정 패시브 합산</div>

              {breakdownStat === 'atk' && (
                <>
                  <div className="source-row">
                    <span className="source-name">5. 몬스터 도감 처치 보너스</span>
                    <strong className="source-val text-purple">+{monsterCodexAtk.toLocaleString()}</strong>
                  </div>
                  <div className="source-sub-desc">몬스터 도감 누적 처치 마일스톤 영구 공격력 합산</div>
                </>
              )}

              <div className="breakdown-divider" />

              <div className="source-row">
                <span className="source-name">직업 기본 보정 배율</span>
                <strong className="source-val text-blue">
                  x{breakdownStat === 'atk'
                    ? currentClassConfig.statBuffs.atkMult
                    : breakdownStat === 'hp'
                    ? currentClassConfig.statBuffs.hpMult
                    : currentClassConfig.statBuffs.defMult}
                </strong>
              </div>

              {activePet && (
                <div className="source-row">
                  <span className="source-name">동행 펫 ({activePet.name}) 버프</span>
                  <strong className="source-val text-blue">
                    +{breakdownStat === 'atk' && activePet.buffType === 'atk'
                      ? Math.round(activePet.baseBuffValue * (1 + (activePet.level - 1) * 0.2) * 100)
                      : 0}%
                  </strong>
                </div>
              )}

              {isPromoted && (
                <div className="source-row">
                  <span className="source-name">승급 보너스 ({currentClassConfig.promotionName})</span>
                  <strong className="source-val text-yellow">
                    +{breakdownStat === 'atk' ? Math.round(currentClassConfig.promotionBuffs.skillDamageBonus * 100) : 0}%
                  </strong>
                </div>
              )}

              {prestigeUpgrades && (
                breakdownStat === 'atk'
                  ? (prestigeUpgrades.atkLevel || 0) > 0
                  : breakdownStat === 'hp'
                  ? (prestigeUpgrades.hpLevel || 0) > 0
                  : (prestigeUpgrades.defLevel || 0) > 0
              ) && (
                <div className="source-row">
                  <span className="source-name">별빛 환생 영구 증폭</span>
                  <strong className="source-val text-yellow">
                    +{breakdownStat === 'atk'
                      ? (prestigeUpgrades.atkLevel || 0) * 10
                      : breakdownStat === 'hp'
                      ? (prestigeUpgrades.hpLevel || 0) * 10
                      : (prestigeUpgrades.defLevel || 0) * 10}%
                  </strong>
                </div>
              )}
            </div>

            <div className="breakdown-footer-tip">
              모든 장비·스킬·몬스터 도감을 수집하고 강화할수록 보유 효과가 영구 누적되어 캐릭터가 더욱 강해집니다!
            </div>
          </div>
        )}
      </GameModalPortal>

      {/* Skill Detail & Tactical Preview Modal (Portal) */}
      <GameModalPortal
        isOpen={Boolean(inspectSkill)}
        onClose={() => setInspectSkillId(null)}
        dataTestId="skill-detail-modal"
        ariaLabel="스킬 상세 정보 및 편성"
      >
        {inspectSkill && (() => {
          const elemMeta = getSkillElementMeta(inspectSkill.effectType);
          const rConf = RARITY_CONFIGS[inspectSkill.rarity] || RARITY_CONFIGS.common;
          const reqPieces = inspectSkill.piecesRequired || getSkillPiecesRequired(inspectSkill);
          const canLevelUp = inspectSkill.owned && inspectSkill.pieces >= reqPieces;
          const curMultPct = Math.round(inspectSkill.baseDamageMult * 100);
          const nextMultPct = Math.round((inspectSkill.baseDamageMult + inspectSkill.damageMultPerLevel) * 100);
          const hits = inspectSkill.hits || 1;
          const ownedStats = calculateSkillOwnedStats(inspectSkill);
          const equippedSlotIdx = equippedSkillIds.indexOf(inspectSkill.id);

          return (
            <div
              className="modal-content skill-detail-modal-card"
              style={{ borderColor: elemMeta.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="breakdown-header">
                <div className="breakdown-title-row">
                  <SkillEmblem skillId={inspectSkill.id} effectType={inspectSkill.effectType} size={38} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                      <span
                        className="skill-elem-tag"
                        style={{ color: elemMeta.color, background: elemMeta.bg, borderColor: elemMeta.border }}
                      >
                        {elemMeta.label} 속성
                      </span>
                      <span className="skill-rarity-tag" style={{ color: inspectSkill.rarity === "common" ? "#e4d1b5" : rConf.color }}>
                        {inspectSkill.isAwakening ? '궁극 각성기' : `${rConf.label} 액티브`}
                      </span>
                      <span className="skill-lvl-badge" style={{ position: 'static' }}>Lv.{inspectSkill.level}</span>
                    </div>
                    <h3 className="breakdown-title" style={{ color: inspectSkill.rarity === 'common' ? '#f8fafc' : rConf.color, marginTop: '2px' }}>
                      {inspectSkill.name}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  className="breakdown-close-btn"
                  data-testid="skill-detail-close-btn"
                  onClick={() => setInspectSkillId(null)}
                  aria-label="닫기"
                >
                  <Insignia name="close" />
                </button>
              </div>

              <p style={{ fontSize: '11.5px', color: '#e2e8f0', lineHeight: 1.45, marginBottom: '8px' }}>
                {inspectSkill.description}
              </p>

              {/* Live Isolated Visual Skill Motion + Canvas 2D VFX Preview Stage */}
              <SkillPreviewStage skill={inspectSkill} />

              {/* Current vs Next Level Comparison */}
              <div className="breakdown-sources-list" style={{ marginBottom: '10px' }}>
                <div className="source-row">
                  <span className="source-name">발동 조건</span>
                  <strong className="source-val text-white">
                    {inspectSkill.isAwakening ? '각성 게이지 100%' : `${inspectSkill.cooldown}초`}
                  </strong>
                </div>
                <div className="source-row">
                  <span className="source-name">피해 배율 (Lv.{inspectSkill.level} → Lv.{inspectSkill.level + 1})</span>
                  <strong className="source-val text-yellow">
                    {curMultPct}% → <span className="text-green">{nextMultPct}%</span>
                  </strong>
                </div>
                {inspectSkill.mechanics?.some(effect => ['burn','freeze','shock','def_shred','stun'].includes(effect)) && (
                  <div className="source-row">
                    <span className="source-name">상태 이상</span>
                    <strong className="source-val text-white">
                      {inspectSkill.mechanics.map(effect => ({
                        burn: '화상', freeze: '빙결', shock: '감전', def_shred: '방어력 감소', stun: '기절',
                      } as Partial<Record<string,string>>)[effect]).filter(Boolean).join(' · ')}
                    </strong>
                  </div>
                )}
                <div className="source-row">
                  <span className="source-name">보유 효과</span>
                  <strong className="source-val text-blue">
                    ATK +{ownedStats.ownedAtk} / HP +{ownedStats.ownedHp}
                    {ownedStats.ownedDef > 0 ? ` / DEF +${ownedStats.ownedDef}` : ''}
                    {ownedStats.ownedCritDmg > 0 ? ` / 치명 +${ownedStats.ownedCritDmg}%` : ''}
                  </strong>
                </div>
                <div className="source-row">
                  <span className="source-name">보유 스킬 조각</span>
                  <strong className="source-val text-white">
                    {inspectSkill.pieces} / {reqPieces}개
                  </strong>
                </div>
              </div>

              {/* Actions inside Modal */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  data-testid="skill-modal-upgrade-btn"
                  className="btn-game btn-game-gold"
                  style={{ width: '100%', minHeight: '38px', fontSize: '12px' }}
                  disabled={!canLevelUp}
                  onClick={() => {
                    if (canLevelUp && onUpgradeSkill) {
                      sound.playFanfare();
                      onUpgradeSkill(inspectSkill.id);
                    }
                  }}
                >
                  <Sparkles size={14} />
                  <span>
                    {canLevelUp
                      ? `스킬 레벨업 (조각 ${reqPieces}개 소모 → Lv.${inspectSkill.level + 1})`
                      : `레벨업 조각 부족 (${inspectSkill.pieces} / ${reqPieces})`}
                  </span>
                </button>

                {!inspectSkill.isAwakening && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                    {[0, 1, 2, 3].map((sIdx) => {
                      const isThisSlot = equippedSlotIdx === sIdx;
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          data-testid={`skill-modal-equip-slot-${sIdx}`}
                          className={`btn-game ${isThisSlot ? 'btn-game-green' : 'btn-game-blue'}`}
                          style={{ minHeight: '34px', padding: '4px 6px', fontSize: '10.5px' }}
                          disabled={!inspectSkill.owned}
                          onClick={() => {
                            if (!onEquipSkill || !inspectSkill.owned) return;
                            sound.playTap();
                            setSelectedSlotIndex(sIdx);
                            onEquipSkill(sIdx, isThisSlot ? null : inspectSkill.id);
                          }}
                        >
                          <span>{isThisSlot ? `슬롯${sIdx + 1} 해제` : `슬롯${sIdx + 1} 장착`}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </GameModalPortal>

      <style>{`
        .hero-growth-goal-card {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 10px 12px;
          margin-bottom: 10px;
          border-radius: 12px;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(30, 41, 59, 0.85));
          border: 1px solid rgba(251, 191, 36, 0.28);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
        }

        .hero-exp-mini-bar {
          position: relative;
          width: 100%;
          max-width: 180px;
          height: 12px;
          background: rgba(2, 6, 23, 0.78);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 999px;
          overflow: hidden;
          margin-top: 3px;
        }

        .hero-exp-mini-fill {
          height: 100%;
          background: linear-gradient(90deg, #3b82f6, #38bdf8);
          border-radius: 999px;
          transition: width 0.25s ease;
        }

        .hero-exp-mini-txt {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 8.5px;
          font-weight: 800;
          color: #f8fafc;
          text-shadow: 0 1px 2px #000;
        }

        .hero-switch-class-pill {
          min-height: 36px;
          padding: 6px 11px;
          font-size: 11px;
          border-radius: 11px;
          border-color: rgba(251, 191, 36, 0.45);
          flex-shrink: 0;
        }

        .class-switch-inline-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: pointer;
          border-color: rgba(251, 191, 36, 0.5) !important;
          color: #fde047 !important;
          background: rgba(245, 158, 11, 0.16) !important;
        }

        .slot-inspect-mini-btn {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: rgba(15, 23, 42, 0.85);
          color: #93c5fd;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
        }

        .skill-elem-tag {
          font-size: 9px;
          font-weight: 800;
          padding: 1px 6px;
          border-radius: 999px;
          border: 1px solid;
        }

        .skill-rarity-tag {
          font-size: 9.5px;
          font-weight: 900;
        }

        .skill-combat-spec-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 10px;
          color: #cbd5e1;
          margin-top: 2px;
        }

        .skill-combat-spec-row strong {
          color: #fef08a;
        }

        .skill-detail-open-hint {
          font-size: 9.5px;
          font-weight: 800;
          color: #93c5fd;
        }

        .skill-card-row {
          cursor: pointer;
        }

        .skill-card-equipped {
          box-shadow: 0 0 14px rgba(245, 158, 11, 0.22);
        }

        .growth-goal-top-row {
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
        }

        .growth-goal-badge {
          font-size: 9.5px;
          font-weight: 900;
          color: #0f172a;
          background: linear-gradient(135deg, #fbbf24, #f59e0b);
          padding: 2px 6px;
          border-radius: 6px;
          flex-shrink: 0;
        }

        .growth-goal-text {
          font-size: 11px;
          font-weight: 700;
          color: #f1f5f9;
          line-height: 1.35;
          flex: 1;
          min-width: 180px;
        }

        .growth-goal-jump-btn {
          background: rgba(245, 158, 11, 0.2);
          border: 1px solid rgba(251, 191, 36, 0.6);
          color: #fef08a;
          font-size: 10px;
          font-weight: 800;
          padding: 3px 8px;
          border-radius: 999px;
          cursor: pointer;
        }

        .growth-wallet-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          padding-top: 6px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
        }

        .wallet-item-chip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          padding: 4px 7px;
          border-radius: 8px;
          background: rgba(2, 6, 23, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.08);
          font-size: 9.5px;
          color: #94a3b8;
          white-space: nowrap;
          word-break: keep-all;
          min-width: 0;
        }

        .wallet-item-chip strong {
          font-size: 10px;
          font-weight: 800;
          color: #f8fafc;
        }

        .gold-chip strong { color: #fde047; }
        .stone-chip strong { color: #93c5fd; }
        .stardust-chip strong { color: #d8b4fe; }

        .upgrade-card-col-wrap {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 8px !important;
        }

        .upgrade-card-main-line {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          width: 100%;
        }

        .upgrade-delta-txt {
          font-size: 10.5px;
          color: #94a3b8;
          line-height: 1.3;
        }

        .upgrade-delta-txt strong {
          color: #34d399;
          font-weight: 800;
        }

        .upgrade-afford-tag {
          font-size: 9px;
          font-weight: 800;
          padding: 1px 6px;
          border-radius: 999px;
          white-space: nowrap;
          word-break: keep-all;
          flex-shrink: 0;
        }

        .upgrade-afford-tag.tag-ready {
          background: rgba(16, 185, 129, 0.2);
          border: 1px solid rgba(52, 211, 153, 0.45);
          color: #6ee7b7;
        }

        .upgrade-afford-tag.tag-short {
          background: rgba(239, 68, 68, 0.18);
          border: 1px solid rgba(248, 113, 113, 0.45);
          color: #fca5a5;
        }

        .upgrade-afford-tag.tag-short-star {
          background: rgba(168, 85, 247, 0.2);
          border: 1px solid rgba(192, 132, 252, 0.45);
          color: #e9d5ff;
        }

        .upgrade-shortage-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 6px 10px;
          border-radius: 8px;
          background: rgba(15, 23, 42, 0.68);
          border: 1px dashed rgba(248, 113, 113, 0.35);
          flex-wrap: wrap;
        }

        .shortage-amount-txt {
          font-size: 10.5px;
          font-weight: 800;
          color: #fca5a5;
        }

        .shortage-links-group {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .shortage-go-btn {
          font-size: 10px;
          font-weight: 800;
          padding: 3px 9px;
          border-radius: 6px;
          background: rgba(30, 41, 59, 0.9);
          border: 1px solid rgba(148, 163, 184, 0.35);
          color: #e2e8f0;
          cursor: pointer;
          transition: transform 0.1s ease, border-color 0.15s ease;
        }

        .shortage-go-btn:active {
          transform: scale(0.96);
        }

        .shortage-dungeon-btn {
          background: rgba(120, 53, 15, 0.45);
          border-color: rgba(251, 191, 36, 0.45);
          color: #fef08a;
        }

        .shortage-star-btn {
          background: rgba(88, 28, 135, 0.45);
          border-color: rgba(192, 132, 252, 0.5);
          color: #f3e8ff;
        }

        .stardust-shortage-action-row {
          margin-top: 4px;
        }

        .stat-card-interactive {
          cursor: pointer;
          transition: transform 0.15s ease, border-color 0.15s ease;
        }

        .stat-card-interactive:hover {
          transform: translateY(-2px);
          border-color: rgba(245, 158, 11, 0.4);
        }

        .stat-name-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
        }

        .stat-info-pill {
          font-size: 8px;
          color: #fde047;
          background: rgba(245, 158, 11, 0.2);
          border: 1px solid rgba(245, 158, 11, 0.35);
          padding: 1px 4px;
          border-radius: 4px;
          font-weight: 800;
        }

        .skill-up-badge {
          position: absolute;
          top: -3px;
          right: -3px;
          background: #10b981;
          color: #ffffff;
          font-size: 8px;
          font-weight: 800;
          padding: 1px 4px;
          border-radius: 4px;
          box-shadow: 0 0 6px rgba(16, 185, 129, 0.8);
        }

        .skill-owned-effect-badge {
          font-size: 10px;
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 6px;
          padding: 3px 6px;
          margin: 3px 0;
          line-height: 1.4;
        }

        .stat-breakdown-modal {
          background: linear-gradient(135deg, #0f172a, #1e1b4b);
          border: 1.5px solid #f59e0b;
          border-radius: 16px;
          padding: 16px;
          max-width: 440px;
          width: 92%;
          color: #f8fafc;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);
        }

        .breakdown-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          padding-bottom: 8px;
        }

        .breakdown-title-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .breakdown-title {
          font-size: 1.05rem;
          font-weight: 800;
          color: #fde68a;
        }

        .breakdown-close-btn {
          background: rgba(255, 255, 255, 0.1);
          border: none;
          color: #94a3b8;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          cursor: pointer;
          font-weight: 800;
        }

        .breakdown-total-card {
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid rgba(245, 158, 11, 0.3);
          border-radius: 10px;
          padding: 10px 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .total-label {
          font-size: 11px;
          color: #94a3b8;
          font-weight: 700;
        }

        .total-val {
          font-size: 1.3rem;
          font-weight: 900;
          color: #fbbf24;
        }

        .breakdown-sources-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
          background: rgba(15, 23, 42, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.06);
          border-radius: 10px;
          padding: 10px 12px;
        }

        .source-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
          font-weight: 700;
        }

        .source-name {
          color: #cbd5e1;
        }

        .source-sub-desc {
          font-size: 9px;
          color: #64748b;
          margin-top: -3px;
          margin-bottom: 4px;
          padding-left: 2px;
        }

        .breakdown-divider {
          height: 1px;
          background: rgba(255, 255, 255, 0.08);
          margin: 4px 0;
        }

        .breakdown-footer-tip {
          font-size: 10px;
          color: #fbbf24;
          background: rgba(245, 158, 11, 0.1);
          border: 1px dashed rgba(245, 158, 11, 0.3);
          border-radius: 8px;
          padding: 8px 10px;
          margin-top: 10px;
          line-height: 1.4;
        }

        .drawer-title-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: rgba(245, 158, 11, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .hero-class-tag {
          font-size: 10px;
          font-weight: 800;
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.15);
          border: 1px solid rgba(56, 189, 248, 0.3);
          border-radius: 9999px;
          padding: 1px 7px;
        }

        .drawer-close-btn {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s ease;
        }

        .drawer-close-btn:active {
          background: rgba(255, 255, 255, 0.2);
        }

        .hero-level-chip {
          background: linear-gradient(135deg, #f59e0b, #d97706);
          color: #ffffff;
          font-size: 10px;
          font-weight: 800;
          padding: 2px 7px;
          border-radius: 9999px;
        }

        .combat-power-banner {
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(245, 158, 11, 0.35);
          border-radius: 16px;
          padding: 10px 14px;
          display: flex;
          align-items: center;
          gap: 12px;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
        }

        .hero-mini-avatar-box {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: linear-gradient(135deg, #1e293b, #0f172a);
          border: 1.5px solid #f59e0b;
          overflow: hidden;
          display: flex;
          justify-content: center;
          align-items: center;
          flex-shrink: 0;
        }

        .hero-mini-avatar-img {
          width: 120%;
          height: 120%;
          object-fit: cover;
          transform: translateY(2px);
        }

        .power-banner-center {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .power-banner-label {
          font-size: 11px;
          font-weight: 700;
          color: #94a3b8;
        }

        .power-banner-val {
          font-size: 1.35rem;
          font-weight: 900;
          color: #fef08a;
          text-shadow: 0 0 10px rgba(245, 158, 11, 0.5);
          letter-spacing: 0.5px;
        }

        .power-banner-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          background: rgba(245, 158, 11, 0.15);
          border: 1px solid rgba(245, 158, 11, 0.3);
          border-radius: 9999px;
          padding: 3px 8px;
          font-size: 11px;
          font-weight: 800;
          color: #fef08a;
        }

        .core-stats-deck {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }

        .stat-card-glass {
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 8px 10px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .stat-icon-wrapper {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .atk-tint { background: rgba(239, 68, 68, 0.15); }
        .hp-tint { background: rgba(16, 185, 129, 0.15); }
        .def-tint { background: rgba(56, 189, 248, 0.15); }
        .crit-tint { background: rgba(245, 158, 11, 0.15); }

        .stat-texts {
          display: flex;
          flex-direction: column;
        }

        .stat-name {
          font-size: 10px;
          color: #94a3b8;
          font-weight: 700;
        }

        .stat-value {
          font-size: 12px;
          font-weight: 800;
          color: #f8fafc;
        }

        .upgrade-multiplier-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 2px 4px;
        }

        .multiplier-text {
          font-size: 12px;
          font-weight: 700;
          color: #94a3b8;
        }

        .multiplier-btn-group {
          display: flex;
          gap: 6px;
        }

        .multiplier-pill-btn {
          min-width: 44px;
          height: 26px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: #94a3b8;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }

        .multiplier-pill-btn.pill-active {
          background: #f59e0b;
          border-color: #f59e0b;
          color: #ffffff;
        }

        .stat-upgrade-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .upgrade-card-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
        }

        .upgrade-meta-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .upgrade-icon-slot {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .atk-glow { background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); }
        .hp-glow { background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); }
        .def-glow { background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.3); }

        .upgrade-name-col {
          display: flex;
          flex-direction: column;
          gap: 1px;
        }

        .upgrade-name-title-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .stat-bump-badge {
          display: inline-flex;
          align-items: center;
          font-size: 10px;
          font-weight: 800;
          color: #22c55e;
          background: rgba(34, 197, 94, 0.15);
          border: 1px solid rgba(34, 197, 94, 0.4);
          padding: 1px 5px;
          border-radius: 9999px;
          animation: floatBump 0.85s ease-out forwards;
        }

        @keyframes floatBump {
          0% { transform: translateY(3px) scale(0.9); opacity: 0; }
          30% { transform: translateY(-2px) scale(1.15); opacity: 1; }
          100% { transform: translateY(-12px) scale(1); opacity: 0; }
        }

        .upgrade-title-txt {
          font-size: 13px;
          font-weight: 800;
          color: #f8fafc;
        }

        .upgrade-lvl-txt {
          font-size: 11px;
          color: #94a3b8;
          font-weight: 600;
        }

        .next-lvl-highlight {
          color: #38bdf8;
          font-weight: 800;
        }

        .upgrade-buy-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-width: 110px;
          height: 38px;
          padding: 2px 8px;
        }

        .buy-count-label {
          font-size: 11px;
          font-weight: 800;
          line-height: 1.1;
        }

        .buy-cost-label {
          font-size: 10px;
          font-weight: 700;
          opacity: 0.95;
          line-height: 1.1;
        }

        /* --- Sub-tabs Nav --- */
        .hero-subtabs-nav {
          display: flex;
          gap: 6px;
          background: rgba(15, 23, 42, 0.85);
          padding: 4px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .hero-subtab-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 32px;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: #94a3b8;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
          position: relative;
        }

        .subtab-active {
          background: rgba(245, 158, 11, 0.2);
          color: #fbbf24;
          border: 1px solid rgba(245, 158, 11, 0.4);
        }

        .subtab-badge-dot {
          position: absolute;
          top: 6px;
          right: 8px;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #ef4444;
          box-shadow: 0 0 6px #ef4444;
        }

        .subtab-prestige-active {
          background: rgba(124, 58, 237, 0.25) !important;
          color: #c084fc !important;
          border: 1px solid rgba(168, 85, 247, 0.5) !important;
        }

        .dot-star {
          background: #fbbf24 !important;
          box-shadow: 0 0 6px #fbbf24 !important;
        }

        /* --- Prestige Subtab Styles --- */
        .prestige-subtab-container {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .prestige-summary-card {
          padding: 12px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          border-color: rgba(168, 85, 247, 0.35);
          background: linear-gradient(135deg, rgba(30, 27, 75, 0.5) 0%, rgba(15, 23, 42, 0.8) 100%);
        }

        .prestige-summary-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .prestige-badge-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
          font-weight: 700;
          color: #f1f5f9;
          background: rgba(124, 58, 237, 0.2);
          border: 1px solid rgba(168, 85, 247, 0.4);
          padding: 3px 10px;
          border-radius: 9999px;
        }

        .stardust-balance-pill {
          display: flex;
          align-items: baseline;
          gap: 6px;
        }

        .balance-label {
          font-size: 0.72rem;
          color: #94a3b8;
        }

        .balance-val {
          font-size: 0.95rem;
          font-weight: 800;
          color: #d8b4fe;
          text-shadow: 0 0 8px rgba(168, 85, 247, 0.4);
        }

        .prestige-ready-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          background: linear-gradient(135deg, rgba(88, 28, 135, 0.35) 0%, rgba(245, 158, 11, 0.15) 100%);
          border: 1px solid rgba(251, 191, 36, 0.4);
          border-radius: 10px;
          padding: 10px 12px;
        }

        .ready-text-col {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .ready-title {
          font-size: 0.82rem;
          font-weight: 800;
          color: #fbbf24;
        }

        .ready-desc {
          font-size: 0.73rem;
          color: #cbd5e1;
        }

        .ready-desc strong {
          color: #fef08a;
        }

        .btn-prestige-action {
          display: flex;
          align-items: center;
          gap: 6px;
          height: 34px;
          padding: 0 14px;
          background: linear-gradient(135deg, #7c3aed 0%, #d97706 100%);
          border: 1px solid rgba(251, 191, 36, 0.6);
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 800;
          border-radius: 8px;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 2px 10px rgba(124, 58, 237, 0.4);
          transition: transform 0.1s ease;
        }

        .btn-prestige-action:hover {
          filter: brightness(1.1);
        }

        .btn-prestige-action:active {
          transform: scale(0.96);
        }

        .prestige-locked-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(15, 23, 42, 0.6);
          border: 1px dashed rgba(255, 255, 255, 0.15);
          border-radius: 10px;
          padding: 10px 12px;
        }

        .locked-text-col {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .locked-title {
          font-size: 0.8rem;
          font-weight: 700;
          color: #94a3b8;
        }

        .locked-desc {
          font-size: 0.72rem;
          color: #64748b;
        }

        .prestige-upgrades-section {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .section-title-row {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 0 2px;
        }

        .section-title-text {
          font-size: 0.84rem;
          font-weight: 800;
          color: #e2e8f0;
        }

        .section-subtitle-text {
          font-size: 0.72rem;
          color: #94a3b8;
        }

        .prestige-upgrades-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .prestige-upgrade-card {
          background: rgba(15, 23, 42, 0.75);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 8px 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          transition: border-color 0.15s ease;
        }

        .prestige-upgrade-card:hover {
          border-color: rgba(168, 85, 247, 0.35);
        }

        .upgrade-icon-box {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .upgrade-info-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .upgrade-name-row {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }

        .upgrade-name {
          font-size: 0.82rem;
          font-weight: 800;
          color: #f1f5f9;
          word-break: keep-all;
        }

        .upgrade-lvl {
          font-size: 0.72rem;
          font-weight: 700;
          color: #c084fc;
          background: rgba(168, 85, 247, 0.15);
          padding: 1px 6px;
          border-radius: 4px;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .upgrade-effect-row {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.73rem;
        }

        .upgrade-effect-current {
          color: #cbd5e1;
        }

        .upgrade-effect-next {
          color: #fbbf24;
          font-weight: 700;
        }

        .upgrade-buy-btn {
          height: 36px;
          min-width: 74px;
          padding: 0 8px;
          border-radius: 8px;
          border: 1px solid transparent;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          gap: 1px;
          transition: all 0.15s ease;
          flex-shrink: 0;
        }

        .upgrade-buy-btn.can-buy {
          background: linear-gradient(135deg, rgba(124, 58, 237, 0.8) 0%, rgba(88, 28, 135, 0.9) 100%);
          border-color: rgba(192, 132, 252, 0.5);
          color: #ffffff;
          box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
        }

        .upgrade-buy-btn.can-buy:hover {
          filter: brightness(1.15);
          transform: translateY(-1px);
        }

        .upgrade-buy-btn.can-buy:active {
          transform: translateY(0);
        }

        .upgrade-buy-btn.cant-buy {
          background: rgba(30, 41, 59, 0.78);
          border-color: rgba(148, 163, 184, 0.22);
          color: #94a3b8;
          cursor: not-allowed;
        }

        .upgrade-btn-label {
          font-size: 0.7rem;
          font-weight: 800;
          line-height: 1;
        }

        .upgrade-btn-cost {
          display: flex;
          align-items: center;
          gap: 3px;
          font-size: 0.7rem;
          font-weight: 700;
          line-height: 1;
        }

        .upgrade-buy-btn.can-buy .upgrade-btn-cost {
          color: #fde047;
        }

        /* --- Skills Deck --- */
        .skills-subtab-container {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .skill-slots-deck-panel {
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .slots-deck-header {
          display: flex;
          flex-direction: column;
          gap: 1px;
        }

        .slots-deck-title {
          font-size: 12px;
          font-weight: 800;
          color: #f8fafc;
        }

        .slots-deck-desc {
          font-size: 10px;
          color: #94a3b8;
        }

        .equipped-slots-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
        }

        .hero-skill-slot-card {
          background: rgba(15, 23, 42, 0.8);
          border: 1.5px solid rgba(255, 255, 255, 0.12);
          border-radius: 10px;
          padding: 6px 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          transition: border-color 0.15s ease, transform 0.15s ease;
        }

        .slot-card-selected {
          border-color: #fbbf24;
          box-shadow: 0 0 10px rgba(251, 191, 36, 0.4);
          transform: translateY(-2px);
        }

        .slot-index-pip {
          font-size: 8px;
          font-weight: 800;
          color: #64748b;
          margin-bottom: 2px;
        }

        .slot-card-body {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .slot-skill-glyph {
          font-size: 20px;
        }

        .slot-skill-name {
          font-size: 9px;
          font-weight: 800;
          color: #f1f5f9;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 58px;
        }

        .slot-skill-lvl {
          font-size: 8px;
          font-weight: 800;
          color: #fbbf24;
        }

        .slot-empty-body {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
          padding: 6px 0;
        }

        .empty-txt {
          font-size: 8px;
          color: #64748b;
          font-weight: 700;
        }

        .skills-collection-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 2px 4px;
        }

        .collection-title {
          font-size: 12px;
          font-weight: 800;
          color: #f8fafc;
        }

        .collection-hint {
          font-size: 10px;
          color: #94a3b8;
        }

        .skills-collection-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .skill-card-row {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 10px 12px;
        }

        .skill-card-main {
          display: flex;
          gap: 10px;
          align-items: flex-start;
        }

        .skill-icon-frame {
          position: relative;
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: rgba(15, 23, 42, 0.9);
          border: 1.5px solid rgba(255, 255, 255, 0.16);
          display: flex;
          justify-content: center;
          align-items: center;
          flex-shrink: 0;
        }

        .skill-frame-glyph {
          font-size: 22px;
        }

        .skill-lvl-badge {
          position: absolute;
          bottom: -4px;
          font-size: 8px;
          font-weight: 800;
          color: #ffffff;
          background: #d97706;
          border-radius: 4px;
          padding: 1px 4px;
        }

        .skill-info-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .skill-name-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .skill-name-txt {
          font-size: 12px;
          font-weight: 800;
          color: #f8fafc;
        }

        .skill-cooldown-badge {
          font-size: 9px;
          color: #94a3b8;
          font-weight: 700;
        }

        .skill-desc-txt {
          font-size: 10px;
          color: #cbd5e1;
          line-height: 1.3;
        }

        .skill-piece-progress-box {
          display: flex;
          flex-direction: column;
          gap: 2px;
          margin-top: 3px;
        }

        .piece-text-row {
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          font-weight: 700;
          color: #94a3b8;
        }

        .piece-track {
          width: 100%;
          height: 4px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 9999px;
          overflow: hidden;
        }

        .piece-fill {
          height: 100%;
          background: linear-gradient(90deg, #38bdf8, #818cf8);
          border-radius: 9999px;
        }

        .skill-actions-row {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
        }

        .skill-action-btn {
          height: 28px;
          font-size: 10px;
          font-weight: 800;
          padding: 0 10px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        /* --- Tab 3: Promotion Styles --- */
        .promotion-subtab-container {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .class-current-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
        }

        .class-current-avatar-col {
          width: 58px;
          height: 58px;
          border-radius: 14px;
          background: linear-gradient(135deg, #1e293b, #0f172a);
          border: 2px solid #f59e0b;
          overflow: hidden;
          display: flex;
          justify-content: center;
          align-items: center;
          flex-shrink: 0;
        }

        .class-current-sprite {
          width: 120%;
          height: 120%;
          object-fit: cover;
          transform: translateY(3px);
        }

        .class-current-info-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .class-badge-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .class-title-large {
          font-size: 14px;
          font-weight: 900;
          color: #f8fafc;
        }

        .class-rank-badge {
          font-size: 9px;
          font-weight: 800;
          padding: 1px 6px;
          border-radius: 9999px;
        }

        .rank-base {
          background: rgba(148, 163, 184, 0.2);
          color: #cbd5e1;
          border: 1px solid rgba(148, 163, 184, 0.3);
        }

        .rank-promoted {
          background: rgba(245, 158, 11, 0.2);
          color: #fbbf24;
          border: 1px solid rgba(245, 158, 11, 0.4);
        }

        .class-motto-txt {
          font-size: 10px;
          color: #94a3b8;
          line-height: 1.3;
        }

        .class-bonuses-row {
          display: flex;
          gap: 6px;
          margin-top: 2px;
        }

        .bonus-chip {
          font-size: 9px;
          font-weight: 800;
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.12);
          border: 1px solid rgba(56, 189, 248, 0.25);
          border-radius: 4px;
          padding: 1px 5px;
        }

        .promotion-dest-card {
          padding: 12px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          border: 1.5px solid rgba(245, 158, 11, 0.4);
        }

        .dest-header {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .dest-title {
          font-size: 13px;
          font-weight: 900;
          color: #fbbf24;
        }

        .dest-buffs-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
        }

        .buff-cell {
          background: rgba(0, 0, 0, 0.3);
          border-radius: 8px;
          padding: 6px 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .buff-cell-label {
          font-size: 9px;
          color: #94a3b8;
          font-weight: 700;
        }

        .buff-cell-val {
          font-size: 11px;
          font-weight: 900;
          color: #22c55e;
        }

        .awakening-preview-box {
          background: rgba(15, 23, 42, 0.85);
          border: 1px solid rgba(251, 191, 36, 0.35);
          border-radius: 10px;
          padding: 8px 10px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .awakening-preview-top {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .awakening-preview-icon {
          font-size: 18px;
        }

        .awakening-preview-names {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .awakening-preview-name {
          font-size: 12px;
          font-weight: 800;
          color: #fbbf24;
        }

        .awakening-preview-type {
          font-size: 9px;
          color: #94a3b8;
        }

        .awakening-preview-hits {
          font-size: 9px;
          font-weight: 800;
          color: #ef4444;
          background: rgba(239, 68, 68, 0.15);
          padding: 2px 6px;
          border-radius: 9999px;
        }

        .awakening-preview-desc {
          font-size: 10px;
          color: #cbd5e1;
          line-height: 1.3;
        }

        .awakening-rule-hint {
          font-size: 9px;
          color: #fef08a;
          background: rgba(245, 158, 11, 0.1);
          padding: 3px 6px;
          border-radius: 6px;
          margin-top: 2px;
        }

        .promotion-checklist-box {
          display: flex;
          flex-direction: column;
          gap: 6px;
          background: rgba(0, 0, 0, 0.25);
          padding: 8px 10px;
          border-radius: 10px;
        }

        .checklist-heading {
          font-size: 11px;
          font-weight: 800;
          color: #cbd5e1;
          margin-bottom: 2px;
        }

        .checklist-item-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .check-pip {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: 900;
          flex-shrink: 0;
        }

        .pip-pass {
          background: #10b981;
          color: #ffffff;
        }

        .pip-fail {
          background: rgba(255, 255, 255, 0.1);
          color: #64748b;
        }

        .check-text {
          font-size: 10px;
          font-weight: 700;
          color: #e2e8f0;
        }

        .promote-action-btn {
          height: 38px;
          margin-top: 6px;
          font-size: 12px;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }

        .promoted-success-banner {
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(16, 185, 129, 0.15);
          border: 1px solid rgba(16, 185, 129, 0.4);
          border-radius: 8px;
          padding: 8px 10px;
          font-size: 11px;
          font-weight: 800;
          color: #6ee7b7;
        }

        .class-switch-panel {
          padding: 10px 14px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .switch-panel-header {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .switch-panel-title {
          font-size: 12px;
          font-weight: 800;
          color: #f8fafc;
        }

        .switch-panel-desc {
          font-size: 10px;
          color: #94a3b8;
          line-height: 1.3;
          margin: 0;
        }

        .switch-buttons-row {
          display: flex;
          gap: 8px;
          margin-top: 4px;
        }

        .switch-btn {
          flex: 1;
          height: 32px;
          font-size: 10px;
          font-weight: 800;
        }
      `}</style>
    </div>
  );
};
