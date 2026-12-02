import type { SkillEffectType } from '../types/game';
import React, { useState } from 'react';
import { PlayerCharacter } from '../components/PlayerCharacter';
import { getDefaultSaveData } from '../utils/storage';
import { WarriorTestContext } from './context';
import { Controls, defaults, lab, Warrior } from './Warrior';
import './test.css';
const skillPreviews = {
  '강타': 'power_slash', '연속 베기': 'double_slash', '회전 베기': 'whirlwind',
  '방패 강타': 'shield_bash', '지면 강타': 'ground_breaker', '검기': 'sword_wave',
  '철벽': 'iron_fortress', '각성': 'heavenly_blade',
} satisfies Record<string, SkillEffectType>;
const mageSkills = {
  '투사체': 'magic_missile', '마력 집중': 'arcane_orb', '천공 소환': 'chain_lightning',
  '지면 마법': 'flame_pillar', '광역 보호막': 'frost_nova', '각성': 'astral_cataclysm',
} satisfies Record<string, SkillEffectType>;
const baseMotions = ['Idle', 'Run', 'Attack1', 'Attack2', 'Attack3', 'Hit', 'Victory'];
export function TestMode({
  children
}: {
  children: React.ReactNode;
}) {
  const [o, set] = useState({
    ...defaults,
    mode: new URLSearchParams(location.search).get('mode') === 'png' ? 'png' : 'rig'
  });
  const [classId, setClassId] = useState<'warrior' | 'mage'>(
    new URLSearchParams(location.search).get('class') === 'mage' ? 'mage' : 'warrior');
  const [state, select] = useState('Idle'),
    [save] = useState(() => lab ? getDefaultSaveData() : null);
  function option<K extends keyof typeof o>(key: K, value: typeof o[K]) {
    set(v => ({
      ...v,
      [key]: value
    }));
  }
  const previews: Partial<Record<string, SkillEffectType>> = classId === 'mage' ? mageSkills : skillPreviews;
  const skill = previews[state];
  const names = [...baseMotions, ...Object.keys(previews)];
  const step = state === 'Attack3' ? 3 : state === 'Attack2' ? 2 : 1;
  const [duration, contact] = (classId === 'mage' ? [[300,170],[340,190],[440,230]] : [[280,120],[320,150],[420,190]])[step-1];
  const controls = <section className="war-controls" aria-label="전사 렌더링 설정">
    <label>렌더링 <select aria-label="렌더링" value={o.mode} onChange={e => option('mode', e.target.value)}>
      <option value="png">기존 원화</option><option value="rig">Blender 리그</option></select></label>
    {lab && <>
      <label>직업 <select aria-label="직업" value={classId} onChange={e => {
        setClassId(e.target.value === 'mage' ? 'mage' : 'warrior');
        select('Idle');
      }}><option value="warrior">전사</option><option value="mage">법사</option></select></label>
      <label>동작 <select aria-label="동작" value={state} onChange={e => {
          select(e.target.value);
          option('replay', o.replay + 1);
        }}>{names.map(n => <option key={n}>{n}</option>)}</select></label>
      <button onClick={() => option('playing', !o.playing)}>{o.playing ? '일시정지' : '재생'}</button>
      <button onClick={() => option('replay', o.replay + 1)}>다시 보기</button>
      <label>속도 <select aria-label="속도" value={o.speed} onChange={e => option('speed', Number(e.target.value))}>{[.25, .5, 1, 1.5, 2].map(s => <option key={s} value={s}>{s}×</option>)}</select></label>
    </>}
    <label><input type="checkbox" checked={o.anchors} onChange={e => option('anchors', e.target.checked)} /> VFX 앵커</label>
    <label><input type="checkbox" checked={o.bones} disabled={o.mode === 'png'} onChange={e => option('bones', e.target.checked)} /> 본·관절</label>
    <a href={'?warrior=' + (lab ? 'battle' : 'lab') + '&mode=' + o.mode}>{lab ? '일반 전투에서 보기' : '비교 화면 열기'}</a>
  </section>;
  return <Controls.Provider value={o}><WarriorTestContext.Provider value={Warrior}>
    {lab && save ? <main className="war-lab"><h1>{classId === 'mage' ? '법사 애니메이션' : '전사 애니메이션'}</h1>
      <div className="war-field"><PlayerCharacter classId={classId} stats={save.stats} maxHp={save.stats.currentHp} isCasting={Boolean(skill)} castingSkillType={skill} isAwakeningCasting={state === '각성'} isAttacking={state.startsWith('Attack')} basicComboStep={step} attackDurationMs={duration} attackContactMs={contact} isMoving={state === 'Run'} isHit={state === 'Hit'} isVictory={state === 'Victory'} /></div>
      {controls}{o.anchors && <p>노랑 {classId === 'mage' ? '지팡이 수정' : '검 끝'} · 청록 왼손 · 분홍 오른손</p>}
    </main> : <>{children}<details className="war-battle"><summary>전사 테스트</summary>{controls}</details></>}
  </WarriorTestContext.Provider></Controls.Provider>;
}
