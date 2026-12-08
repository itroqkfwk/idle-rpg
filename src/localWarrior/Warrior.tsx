import { skillVisualTiming } from '../utils/combatChoreographyFx';
import { resolveHeroClipId } from '../data/heroAnimationClips';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { HeroSkeletalRig } from '../components/HeroSkeletalRig';
import { animationClock } from '../utils/animationClock';
import { combatAnchorRegistry, type HeroSceneAttachments } from '../utils/combatAnchorRegistry';
import { isLocalWarriorTest, type WarriorProps } from './context';
import './battle.css';
import type { AnchorKey } from './renderer';
import { loadCharacterRig, createPainter, clipTime, sample, extent, margin, type Assets } from './renderer';
export const lab = isLocalWarriorTest && new URLSearchParams(location.search).get('warrior') === 'lab';
export const defaults = {
  mode: 'rig',
  playing: true,
  speed: 1,
  replay: 0,
  bones: false,
  anchors: false
};
export const Controls = createContext(defaults);
export const probe = {
  mode: 'png',
  state: 'Idle',
  clock: 0,
  time: 0,
  drawMs: 0,
  atlasBytes: 0,
  trackBytes: 0,
  frames: 0,
  contactMs: 0,
  tipX: 0,
  tipY: 0
};
if (isLocalWarriorTest) Object.assign(window, {
  __warriorProbe: probe
});
const supported = ['Idle', 'Move', 'Attack1', 'Attack2', 'Attack3', 'Hit', 'Victory', 'SkillCast'];

// Rest-pose landmarks in hero_knight.png source pixels.
const warriorRest: Record<AnchorKey, [number, number]> = {
  weaponTip: [944, 77],
  staffTip: [944, 77],
  weaponGrip: [507, 650],
  leftHand: [574, 611],
  rightHand: [463, 643],
  leftFoot: [697, 1000],
  rightFoot: [276, 1000],
  bodyCenter: [490, 534],
  groundContact: [500, 1000]
};
const mageRest: typeof warriorRest = {
  weaponTip: [825, 329], staffTip: [825, 329], weaponGrip: [759, 538],
  leftHand: [492, 548], rightHand: [759, 538], leftFoot: [435, 927],
  rightFoot: [626, 926], bodyCenter: [553, 540], groundContact: [530, 940]
};

export function Warrior(props: WarriorProps) {
  const scene = lab || props.previewElapsed ? 'skill_preview' : 'main_battle';
  const rest = props.classId === 'mage' ? mageRest : warriorRest;
  const options = useContext(Controls),
    latest = useRef({
      props,
      options
    });
  latest.current = {
    props,
    options
  };
  const slot = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null);
  const engine = useRef<{
    data: Assets;
    painter: ReturnType<typeof createPainter>;
    pose: Float32Array;
    from: Float32Array;
  } | null>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const wantsRig = options.mode === 'rig';
  useEffect(() => {
    if (!wantsRig || !canvas.current) return;
    let alive = true;
    const el = canvas.current;
    const fail = () => {
      setError('렌더링 오류 · 원화로 전환');
      setReady(false);
    };
    const lost = (e: Event) => {
      e.preventDefault();
      fail();
    };
    el.addEventListener('webglcontextlost', lost);
    setError('');
    loadCharacterRig(props.classId).then(data => {
      if (!alive) return;
      const painter = createPainter(el, data);
      const count = 2 * (data.rig.uv.length + data.rig.bones.length * 2 + data.rig.anchors.length);
      engine.current = {
        data,
        painter,
        pose: new Float32Array(count),
        from: new Float32Array(count)
      };
      probe.atlasBytes = Math.round(data.rig.atlas[0] * data.rig.atlas[1] * 4 * 4 / 3);
      probe.trackBytes = data.tracks.byteLength;
      setReady(true);
    }).catch(() => {
      if (alive) fail();
    });
    return () => {
      alive = false;
      el.removeEventListener('webglcontextlost', lost);
      engine.current?.painter.dispose();
      engine.current = null;
      setReady(false);
    };
  }, [wantsRig, props.classId]);
  const active = wantsRig && ready && supported.includes(props.state);
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    const el = slot.current!,
      wrapper = el.closest('.hero-sprite-wrapper') as HTMLElement | null;
    let prev = performance.now(),
      elapsed = 0,
      lastKey = '',
      transition = 0,
      wasRig = false,
      lastDraw = '',
      lastMode = '',
      attackStop = 0;
    let previousStop = false;
    let animations: Animation[] = [];
    const basis = Array.from(el.querySelectorAll('i'));
    const visibility = () => {
      prev = performance.now();
    };
    document.addEventListener('visibilitychange', visibility);
    const arena = el.closest('.combat-arena-stage');
    let pixel: DOMRect | undefined;
    let measuredAt = -Infinity;
    let wasShaking = false;
    const invalidate = () => { pixel = undefined; };
    const observer = new ResizeObserver(invalidate);
    observer.observe(el);
    if (arena) observer.observe(arena);
    window.addEventListener('resize', invalidate);
    window.addEventListener('scroll', invalidate, { capture: true, passive: true });
    const ctx = overlay.current!.getContext('2d')!;
    const stop = animationClock.subscribe(1, now => {
      const {
        props: s,
        options: o
      } = latest.current;
      const active = activeRef.current,
        eng = engine.current;
      const isSkill = s.state === 'SkillCast';
      const authoredSkill = s.castingSkillId && 'skill_' + s.classId + '_cast_' + s.castingSkillId;
      const clipKey = isSkill
        ? authoredSkill && eng?.data.rig.clips[authoredSkill]
          ? authoredSkill
          : resolveHeroClipId(s.classId, s.state, s.castingSkillType, s.isAwakeningCasting)
        : s.state;
      const key = [clipKey, s.state.startsWith('Attack') ? s.eventId : '', s.castStartedAt, s.replayToken, o.replay].join('/');
      const changed = key !== lastKey,
        dt = Math.max(0, now - prev);
      prev = now;
      if (changed) {
        transition = wasRig && active && lastKey && !lab ? 55 : 0;
        if (transition && eng) eng.from.set(eng.pose);
        elapsed = 0;
        attackStop = 0;
        previousStop = false;
        lastKey = key;
      } else if (o.playing && !s.hitStop && document.visibilityState === 'visible') elapsed += dt * o.speed;
      if (isSkill && s.castStartedAt) elapsed = Math.max(0,Date.now() - s.castStartedAt);
      if (isSkill && s.previewElapsed) elapsed = s.previewElapsed.current;
      if (!lab && s.state.startsWith('Attack') && s.eventId) {
        const stamp = /^ba_([0-9]+)_[123]$/.exec(s.eventId);
        if (stamp) {
          const wall = Math.max(0, Date.now() - Number(stamp[1]));
          if (s.hitStop && !previousStop && s.contact && wall >= s.contact - 20) attackStop = s.contact;
          elapsed = s.hitStop && attackStop ? attackStop : wall;
        }
      }
      previousStop = Boolean(s.hitStop);
      const shaking = Boolean(arena?.matches('.shake-normal, .shake-crit, .shake-boss'));
      if (!pixel || active !== wasRig || shaking || wasShaking || !arena || now - measuredAt >= 64) {
        pixel = el.getBoundingClientRect();
        measuredAt = now;
      }
      wasShaking = shaking;
      const bounds = pixel;
      probe.frames++;
      probe.clock = now;
      probe.state = s.state;
      probe.mode = active ? 'rig' : 'png';
      probe.drawMs = 0;
      probe.time = elapsed;
      if (lab && wrapper) {
        if (changed || lastMode !== probe.mode) animations = wrapper.getAnimations({
          subtree: true
        });
        for (const animation of animations) {
          if (animation.playState !== 'paused') animation.pause();
          animation.currentTime = elapsed;
        }
      }
      lastMode = probe.mode;
      wasRig = active;
      let pts = combatAnchorRegistry.getHeroAnchors(scene);
      const overlayCanvas = overlay.current!;
      if (active && eng) {
        const start = performance.now(),
          clip = eng.data.rig.clips[clipKey];
        const contact = clip.events.contactMs;
        const timing = skillVisualTiming(Boolean(s.isAwakeningCasting));
        let time = clipTime(clip, elapsed, s.duration, s.contact);
        if (isSkill && (s.castStartedAt || s.previewElapsed) && elapsed > contact) {
          const resume = contact + timing.hitStop;
          time = contact + Math.max(0, elapsed-resume)*(clip.durationMs-contact)/Math.max(1,timing.end-resume);
          time = Math.min(clip.durationMs,time);
        }
        const face = sample(eng.data, clip, time, eng.pose);
        if (transition && elapsed < transition) {
          const u = elapsed / transition,
            weight = 1 - u * u * (3 - 2 * u);
          for (let i = 0; i < eng.pose.length; i++) eng.pose[i] += (eng.from[i] - eng.pose[i]) * weight;
        }
        const dprLimit = window.innerWidth <= 380 ? 1.35 : 2;
        const size = Math.ceil(pixel.width * extent / 1024 * Math.min(devicePixelRatio, dprLimit));
        const sig = key + '/' + time + '/' + size;
        if (size && (lastDraw !== sig || changed)) {
          eng.painter.draw(eng.pose, face, size);
          lastDraw = sig;
        }
        probe.drawMs = performance.now() - start;
        probe.time = time;
        const rig = eng.data.rig,
          offset = 2 * (rig.uv.length + 2 * rig.bones.length);
        const anchors = {} as Pick<HeroSceneAttachments, typeof rig.anchors[number]>;
        rig.anchors.forEach((name, i) => anchors[name] = {
          x: bounds.left + eng.pose[offset + 2 * i] * bounds.width / 1024,
          y: bounds.top + eng.pose[offset + 2 * i + 1] * bounds.height / 1024
        });
        pts = {
          ...anchors,
          classId: s.classId,
          animState: s.state,
          clipId: clip.id,
          updatedAt: now,
          canvasRect: {
            left: pixel.left,
            top: pixel.top,
            width: pixel.width,
            height: pixel.height
          }
        };
        combatAnchorRegistry.setHeroAnchors(scene, pts);
        probe.contactMs = clip.events.contactMs;
        probe.tipX = anchors.weaponTip.x;
        probe.tipY = anchors.weaponTip.y;
      } else {
        lastDraw = '';
        if (pts && supported.includes(s.state)) {
          // DOM points carry the live CSS transform and its transform-origin.
          const [o, x, y] = basis.map(p => p.getBoundingClientRect());
          const exact = {
            ...pts,
            updatedAt: now
          };
          for (const key of Object.keys(rest) as AnchorKey[]) {
            const [u, v] = rest[key].map(n => n / 1024);
            exact[key] = {
              x: o.x + (x.x - o.x) * u + (y.x - o.x) * v,
              y: o.y + (x.y - o.y) * u + (y.y - o.y) * v
            };
          }
          pts = exact;
          combatAnchorRegistry.setHeroAnchors(scene, pts);
        }
      }
      if (!o.bones && !o.anchors) return;
      const w = Math.round(pixel.width * extent / 1024);
      if (overlayCanvas.width !== w || overlayCanvas.height !== w) overlayCanvas.width = overlayCanvas.height = w;
      ctx.clearRect(0, 0, w, w);
      if (o.bones && active && eng) {
        const ratio = w / extent;
        ctx.strokeStyle = '#27dbe2';
        ctx.lineWidth = 1.2;
        eng.data.rig.bones.forEach((_, i) => {
          const j = eng.data.rig.uv.length * 2 + i * 4;
          const x = (margin + eng.pose[j]) * ratio,
            y = (margin + eng.pose[j + 1]) * ratio;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo((margin + eng.pose[j + 2]) * ratio, (margin + eng.pose[j + 3]) * ratio);
          ctx.stroke();
          ctx.fillStyle = '#ebfdff';
          ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        });
      }
      if (o.anchors && pts) {
        const r = overlayCanvas.getBoundingClientRect();
        for (const [key, color] of [['weaponTip', '#ffda43'], ['leftHand', '#47e4d6'], ['rightHand', '#ff82ac']] as const) {
          const p = pts[key];
          ctx.beginPath();
          ctx.arc(active ? (p.x - r.left) * w / r.width : (rest[key][0] + margin) * w / extent, active ? (p.y - r.top) * w / r.height : (rest[key][1] + margin) * w / extent, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }
    });
    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('scroll', invalidate, true);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [scene, rest]);
  useEffect(() => () => combatAnchorRegistry.clearHeroAnchors(scene), [scene]);
  return <div className="hero-skeletal-stage hero-original-art-stage local-slot" data-rig-class={props.classId} data-facing={wantsRig && !error ? 'enemy' : undefined} data-active={active ? 'rig' : 'png'}>
    {!active && <HeroSkeletalRig fallbackSrc={wantsRig && !error ? './'+props.classId+'-lab/battle-guard.png' : undefined} castingSkillType={props.castingSkillType} isAwakeningCasting={props.isAwakeningCasting} pngOnly classId={props.classId} animState={props.state} attackDurationMs={props.duration} isHitStop={props.hitStop} isMainBattleHero={scene === 'main_battle'} sceneContext={scene} paused={!options.playing} replayToken={props.replayToken ?? options.replay} />}
    <div className="local-square" ref={slot}>
      <i /><i style={{
        left: '100%'
      }} /><i style={{
        top: '100%'
      }} />
      {wantsRig && <canvas ref={canvas} className="local-plane" style={{
        visibility: active ? 'visible' : 'hidden'
      }} aria-label={props.classId === 'mage' ? '법사 리그' : '전사 리그'} />}
      <canvas ref={overlay} className="local-plane" style={{
        visibility: options.bones || options.anchors ? 'visible' : 'hidden'
      }} aria-hidden="true" />
    </div>
    {isLocalWarriorTest && error && wantsRig && <small role="status">{error}</small>}
  </div>;
}
