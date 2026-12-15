import type { ClientPoint, HeroSceneAttachments } from './combatAnchorRegistry';

const designs = {
  power_slash: { id: 'power_slash', scale: 0.9, magic: false, shape: 'edge', color: '#ff9c5d', core: '#fff1bb' },
  sword_wave: { id: 'sword_wave', scale: 1, magic: false, shape: 'wave', color: '#7cfbe0', core: '#ebffea' },
  ground_breaker: { id: 'ground_breaker', scale: 1, magic: false, shape: 'fissure', color: '#ffb35c', core: '#fff4c8' },
  fireball: { id: 'fireball', scale: 0.9, magic: true, shape: 'fire', color: '#ff7245', core: '#fff2b7' },
  ice_spear: { id: 'ice_spear', scale: 1, magic: true, shape: 'ice', color: '#77d9ff', core: '#edfcff' },
  chain_lightning: { id: 'chain_lightning', scale: 1, magic: true, shape: 'bolt', color: '#c3a4ff', core: '#fff6ed' },
  double_slash: { id: 'double_slash', scale: 0.9, magic: false, shape: 'cross', color: '#8ddbff', core: '#f7ffff', cuts: 2, tilt: -.8 },
  whirlwind: { id: 'whirlwind', scale: 1, magic: false, shape: 'spiral', color: '#bee8ff', core: '#faf9ff', turns: 1.55 },
  shield_bash: { id: 'shield_bash', scale: 1.08, magic: false, shape: 'ward', color: '#eac579', core: '#fff1d1', push: true },
  blade_storm: { id: 'blade_storm', scale: 1.16, magic: false, shape: 'cross', color: '#a4dafa', core: '#f1fcff', cuts: 4, tilt: .3 },
  blood_thirst: { id: 'blood_thirst', scale: 1.08, magic: false, shape: 'aura', color: '#ff7d88', core: '#ffd3c5', rise: 42 },
  execution: { id: 'execution', scale: 1.16, magic: false, shape: 'cross', color: '#ffa572', core: '#fff2d8', cuts: 1, tilt: 1.1 },
  flame_sword: { id: 'flame_sword', scale: 1, magic: false, shape: 'flame_edge', color: '#ff7749', core: '#ffdc8c' },
  iron_fortress: { id: 'iron_fortress', scale: 1.08, magic: false, shape: 'ward', color: '#7eccc7', core: '#e7fff8', push: false },
  phantom_blade: { id: 'phantom_blade', scale: 1.16, magic: false, shape: 'cross', color: '#b793ff', core: '#efe2ff', cuts: 3, tilt: -.36 },
  heavenly_blade: { id: 'heavenly_blade', scale: 1.34, magic: false, shape: 'swords', color: '#badcff', core: '#fff4ca', count: 5 },
  ragnarok_cleave: { id: 'ragnarok_cleave', scale: 1.34, magic: false, shape: 'rupture', color: '#ff9060', core: '#fff1bb' },
  wind_blade: { id: 'wind_blade', scale: 1, magic: false, shape: 'spiral', color: '#83f5cb', core: '#e6fff3', turns: .8 },
  meteor_slash: { id: 'meteor_slash', scale: 1.16, magic: false, shape: 'rain', color: '#ff8455', core: '#ffe7a4', count: 2, ice: false },
  magic_missile: { id: 'magic_missile', scale: 0.9, magic: true, shape: 'arcane', color: '#63cafb', core: '#e9fdff', count: 1 },
  blizzard: { id: 'blizzard', scale: 1.08, magic: true, shape: 'rain', color: '#8bdafe', core: '#e0f9ff', count: 6, ice: true },
  arcane_orb: { id: 'arcane_orb', scale: 1, magic: true, shape: 'arcane', color: '#b49aff', core: '#f6e7ff', count: 3 },
  thunder_strike: { id: 'thunder_strike', scale: 1.08, magic: true, shape: 'thunder', color: '#ffe072', core: '#fffad6' },
  frost_nova: { id: 'frost_nova', scale: 1, magic: true, shape: 'frost', color: '#80d4ff', core: '#edfcff', field: 40 },
  flame_pillar: { id: 'flame_pillar', scale: 1.08, magic: true, shape: 'pillar', color: '#fd7748', core: '#fff0ac' },
  gravity_well: { id: 'gravity_well', scale: 1.16, magic: true, shape: 'well', color: '#be97fc', core: '#e9ddff' },
  mana_burst: { id: 'mana_burst', scale: 1.16, magic: true, shape: 'aura', color: '#d3a1fb', core: '#fff0ff', rise: 24 },
  arcane_familiar: { id: 'arcane_familiar', scale: 1.08, magic: true, shape: 'familiar', color: '#7eddf3', core: '#f0fdff' },
  astral_cataclysm: { id: 'astral_cataclysm', scale: 1.34, magic: true, shape: 'eclipse', color: '#aa9afc', core: '#fff2dd' },
  absolute_zero: { id: 'absolute_zero', scale: 1.34, magic: true, shape: 'frost', color: '#bef4ff', core: '#fcffff', field: 72 },
  meteor: { id: 'meteor', scale: 1.08, magic: true, shape: 'rain', color: '#ff9c60', core: '#ffedb4', count: 4, ice: false },
  arcane_storm: { id: 'arcane_storm', scale: 1.16, magic: true, shape: 'spiral', color: '#a296fc', core: '#ede4ff', turns: 2.1 },
} as const;

type Design = (typeof designs)[keyof typeof designs];
export function getCombatFxDesign(id: string | null | undefined): Design | undefined {
  return id && Object.prototype.hasOwnProperty.call(designs, id) ? designs[id as keyof typeof designs] : undefined;
}
export const skillVisualTiming = (awakening: boolean) =>
  awakening
    ? { awakening, release: 240, impact: 480, end: 820, hitStop: 130, tail: 375 }
    : { awakening, release: 160, impact: 260, end: 480, hitStop: 70, tail: 330 };

type Context = CanvasRenderingContext2D;
type FaceArea = ClientPoint & { radius: number };
type Points = { grip: ClientPoint; tip: ClientPoint; target: ClientPoint; ground: ClientPoint; head?: ClientPoint; face?: FaceArea };
type Viewport = { left: number; top: number; width: number; height: number; compact?: boolean; hudBottom?: number };
type Cast = { key: string; design: Design; elapsed: number; release: number; impact: number; awakening: boolean; tail: number };
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const mix = (a: ClientPoint, b: ClientPoint, t: number) => ({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});

export function combatFxFace(hero: HeroSceneAttachments): FaceArea | undefined {
  if (!hero.canvasRect?.height) return;
  const size = hero.canvasRect.height;
  return { x: hero.bodyCenter.x + size * .045, y: hero.bodyCenter.y - size * .207, radius: size * .13 };
}

// Canvas draws synchronously. Reuse the high-water mark for the two ribbon edges.
const ribbon: ClientPoint[] = [];
function taperedStroke(ctx: Context, points: ClientPoint[], width: number, color: string) {
  if (points.length < 3) return;
  ctx.fillStyle=color;
  let count = 0;
  for (let side=0;side<2;side++){
    for (let n=0;n<points.length;n++){
      const i=side?points.length-1-n:n;
      const p=points[i], a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
      const d=Math.max(.01,Math.hypot(b.x-a.x,b.y-a.y));
      const w=width*Math.sin(Math.PI*i/(points.length-1))*(side?-1:1);
      const vertex = ribbon[count++] ??= { x:0, y:0 };
      vertex.x = p.x-(b.y-a.y)*w/d;
      vertex.y = p.y+(b.x-a.x)*w/d;
    }
  }
  ctx.beginPath();
  ctx.moveTo(ribbon[0].x,ribbon[0].y);
  for(let i=1;i<count;i++){
    const p=ribbon[i], next=ribbon[(i+1)%count];
    ctx.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2);
  }
  ctx.closePath();
  ctx.fill();
}
let crescentPath: Path2D | undefined;
function crescent(ctx: Context, x: number,y: number, size: number, color: string) {
  crescentPath ??= new Path2D('M0 -.5 C.58 -.36 .69 .34 0 .5 C.24 .28 .32 -.22 0 -.5 Z');
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  ctx.fillStyle=color;
  ctx.fill(crescentPath);
  ctx.restore();
}
function diamond(ctx: Context,x:number,y:number,r:number,color:string) {
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r*.62);
  ctx.lineTo(x+r*1.55,y);ctx.lineTo(x,y+r*.62);ctx.closePath();ctx.fill();
}
function lightning(ctx: Context, a: ClientPoint,b: ClientPoint, color:string,core:string, age:number) {
  const pts = Array.from({length:8},(_,i)=>{
    const t=i/7, m=mix(a,b,t), dis=Math.sin(i*2.8+Math.floor(age/32))*11*Math.sin(t*Math.PI);
    return {x:m.x+dis,y:m.y-dis*.72};
  });
  ctx.lineJoin='bevel';
  const line=(points:ClientPoint[],w:number,c:string)=>{
    ctx.beginPath();points.forEach(p=>ctx.lineTo(p.x,p.y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  };
  line(pts,4,color);line(pts,1.3,core);
  for (const i of [2,4]) {
    const p=pts[i];const s=i===2?-1:1;
    line([p,{x:p.x+9,y:p.y+s*9},{x:p.x+22,y:p.y+s*14}],1.1,color);
  }
}
function fire(ctx:Context,x:number,y:number,age:number,color:string,core:string) {
  ctx.save();ctx.translate(x,y);
  for (let i=0;i<3;i++){
    const wobble=Math.sin(age*.047+i*2)*3;
    ctx.fillStyle=i===2?core:color;ctx.globalAlpha*=i===1?.86:1;
    ctx.beginPath();ctx.moveTo(-30+i*8,0);
    ctx.bezierCurveTo(-14-i*2,-8-wobble,-6,-13+i*2,12-i*3,0);
    ctx.bezierCurveTo(6,11-i*2,-13,10+wobble,-30+i*8,0);
    ctx.fill();
  }
  ctx.restore();
}

type CastStage = { t: number; travel: number; age: number; ready: number; preparing: boolean; landed: boolean };
function rotated(ctx: Context,p: ClientPoint,angle: number,draw:()=>void) {
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);draw();ctx.restore();
}
function armatureGlyph(ctx:Context, p:ClientPoint, r:number, n:number, speed:number, color:string) {
  const pts=Array.from({length:n+1},(_,i)=>{
    const a=i/n*Math.PI*2+speed;
    return {x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r*.34};
  });
  ctx.beginPath();pts.forEach(q=>ctx.lineTo(q.x,q.y));
  ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.stroke();
}
function crystal(ctx:Context,p:ClientPoint,h:number,tilt:number,color:string,core:string) {
  const top={x:p.x+tilt,y:p.y-h};
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p.x-5,p.y);ctx.lineTo(top.x-2,top.y+5);
  ctx.lineTo(top.x,top.y);ctx.lineTo(top.x+5,top.y+6);ctx.lineTo(p.x+6,p.y);ctx.closePath();ctx.fill();
  taperedStroke(ctx,[{x:p.x,y:p.y},mix(p,top,.55),top],1.4,core);
}
function ward(ctx:Context,p:ClientPoint,w:number,h:number,color:string,core:string) {
  ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(p.x-w,p.y-h*.65);ctx.lineTo(p.x,p.y-h);
  ctx.lineTo(p.x+w,p.y-h*.65);ctx.lineTo(p.x+w*.81,p.y+h*.47);ctx.lineTo(p.x,p.y+h);
  ctx.lineTo(p.x-w*.81,p.y+h*.47);ctx.closePath();ctx.stroke();
  diamond(ctx,p.x,p.y,3.5,core);
}
function spiral(ctx:Context,p:ClientPoint,r:number,turns:number,phase:number,color:string,core:string) {
  const pts=Array.from({length:24},(_,i)=>{
    const t=i/23,a=t*Math.PI*2*turns+phase,dist=r*(.28+.72*t);
    return {x:p.x+Math.cos(a)*dist,y:p.y+Math.sin(a)*dist*.46};
  });
  taperedStroke(ctx,pts,4.1,color);taperedStroke(ctx,pts,1.2,core);
}
function drawSpecial(ctx: Context, design:Design, stage:CastStage, grip:ClientPoint, tip:ClientPoint, a:ClientPoint, target:ClientPoint, ground:ClientPoint) {
  const {t,travel,age,ready,preparing,landed}=stage;
  const {shape,color,core}=design;
  const forward=Math.atan2(target.y-a.y,target.x-a.x);
  const p=mix(a,target,travel);
  if (shape==='cross') {
    if(preparing){taperedStroke(ctx,[grip,mix(grip,tip,.8),tip],2.1,color);return true;}
    ctx.globalAlpha=(1-t)*.83;
    for(let i=0;i<design.cuts;i++){
      const f=clamp((travel-i*.12)/(1-i*.12));
      if(f<=0)continue;
      const center=mix(a,target,f);
      rotated(ctx,{x:center.x+i*3,y:center.y+(i%2===0?-4:6)},design.tilt+(i%2===0?-.34:.82),()=>{
        crescent(ctx,0,0,19+(landed?16:4),color);crescent(ctx,2,0,14+(landed?9:2),core);
      });
    }
  } else if(shape==='spiral' || shape==='well') {
    const center=shape==='well'?ground:(preparing?tip:p);
    const turns=shape==='well'?2.6:design.turns;
    ctx.globalAlpha=(1-t)*.72;
    spiral(ctx,center,(shape==='well'?42:28)*(preparing?ready:1+t*.3),turns,age*.016,color,core);
    if(shape==='well') armatureGlyph(ctx,ground,32*(.35+ready),7,-age*.004,color);
  } else if(shape==='ward') {
    const center=design.push?mix(grip,target,travel*.72):grip;
    ctx.globalAlpha=(1-t)*.76;
    ward(ctx,center,10+10*ready,13+13*ready,color,core);
    if(design.push&&landed) taperedStroke(ctx,[{x:target.x-12,y:target.y+9},target,{x:target.x+12,y:target.y-9}],3.4,core);
  } else if(shape==='aura') {
    ctx.globalAlpha=(1-t)*.7;
    for(let i=0;i<9;i++){
      const n=i/8, x=grip.x+(n-.5)*(25+ready*30);
      const shift=Math.sin(age*.012+i)*6;
      taperedStroke(ctx,[{x,y:grip.y+12},{x:x+shift,y:grip.y-design.rise*ready*.6},
        {x:x+shift*.5,y:grip.y-design.rise*ready-(i%3)*5}],2.2,i%4===0?core:color);
    }
  } else if(shape==='arcane' || shape==='familiar') {
    ctx.globalAlpha=(1-t)*.81;
    const count=shape==='arcane'?design.count:2;
    for(let i=0;i<count;i++){
      const s=age*.025+i*2.35,r=shape==='familiar'?14:3+(count-1)*4;
      const c=preparing?tip:p;
      const q={x:c.x+Math.cos(s)*r,y:c.y+Math.sin(s)*r*.7};
      rotated(ctx,q,forward,()=>{
        diamond(ctx,0,0,shape==='familiar'?4:5,color);
        diamond(ctx,1,0,2.4,core);
        if(!preparing)taperedStroke(ctx,[{x:-17,y:0},{x:-5,y:0},{x:3,y:0}],2,color);
      });
    }
  } else if(shape==='rain' || shape==='swords') {
    const count=design.count;
    ctx.globalAlpha=(1-t)*.78;
    if(preparing)armatureGlyph(ctx,ground,14+25*ready,shape==='swords'?5:6,age*.003,color);
    for(let i=0;i<count;i++){
      const spread=(i-(count-1)/2)*(shape==='swords'?13:15);
      const end={x:target.x+spread*.6,y:target.y+(i%3)*4};
      const start={x:end.x+spread*.25-20,y:target.y-59-(i%3)*11};
      const q=mix(start,end,clamp((travel-i*.05)/(1-i*.05)));
      const length=(preparing?ready:1)*(shape==='swords'?22:15);
      if(shape==='swords'||design.ice)crystal(ctx,{x:q.x,y:q.y+length*.5},length,shape==='swords'?2:-7,color,core);
      else if(!preparing)rotated(ctx,q,1.05,()=>fire(ctx,0,0,age+i*8,color,core));
    }
  } else if(shape==='thunder') {
    if(preparing){armatureGlyph(ctx,ground,10+28*ready,3,age*.003,color);return true;}
    ctx.globalAlpha=(1-t)*.95;
    lightning(ctx,{x:target.x-9,y:target.y-67},mix({x:target.x-9,y:target.y-67},target,travel),color,core,age);
  } else if(shape==='frost') {
    ctx.globalAlpha=(1-t)*.76;
    const radius=design.field*(preparing?ready:Math.max(.5,travel));
    armatureGlyph(ctx,ground,radius,6,0,color);
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2;
      const p={x:ground.x+Math.cos(a)*radius,y:ground.y+Math.sin(a)*radius*.25};
      crystal(ctx,p,(12+i%4*4)*ready*(1-t),Math.cos(a)*5,color,core);
    }
  } else if(shape==='pillar' || shape==='rupture') {
    ctx.globalAlpha=(1-t)*.75;
    const count=shape==='rupture'?5:3;
    for(let i=0;i<count;i++){
      const p={x:ground.x+(i-(count-1)/2)*13,y:ground.y};
      const height=(preparing?ready*.2:.65+travel*.35)*(i%2===0?46:64)*(1-t);
      if(shape==='pillar')rotated(ctx,{x:p.x,y:p.y-height*.46},-1.57,()=>fire(ctx,0,0,age+i*4,color,core));
      else crystal(ctx,p,height,5*(i-2),color,core);
    }
    armatureGlyph(ctx,ground,16+16*ready,shape==='rupture'?4:6,0,color);
  } else if(shape==='flame_edge') {
    ctx.globalAlpha=(1-t)*.72;
    rotated(ctx,preparing?tip:p,forward,()=>fire(ctx,0,0,age,color,core));
  } else if(shape==='eclipse') {
    ctx.globalAlpha=(1-t)*.78;
    const orb={x:target.x,y:target.y-39*(1-travel)};
    const r=8+ready*13;
    spiral(ctx,orb,r*1.8,1.55,-age*.009,color,core);
    armatureGlyph(ctx,ground,25+15*ready,5,age*.004,color);
    if(landed)for(let k=0;k<5;k++){
      const x=orb.x+(k-2)*8;
      diamond(ctx,x,orb.y-13+(k%2)*6,3.6,core);
    }
  } else return false;
  return true;
}

const layeringShapes = new Set<Design['shape']>([
  'cross', 'fissure', 'rain', 'swords', 'frost', 'pillar', 'rupture', 'eclipse', 'well', 'thunder',
]);

const casterShapes = new Set<Design['shape']>([
  'edge', 'wave', 'cross', 'ice', 'fire', 'flame_edge', 'bolt', 'spiral', 'arcane', 'familiar', 'aura', 'ward',
]);

function protectEnemy(ctx: Context, target: ClientPoint, ground: ClientPoint, head: ClientPoint | undefined, view: Viewport, awakening: boolean) {
  const height = Math.max(28, ground.y - (head?.y ?? target.y - 21));
  const rx = Math.min(awakening ? 46 : 38, Math.max(13, height * (awakening ? .44 : .35)));
  const ry = Math.min(awakening ? 58 : 52, Math.max(22, height * (awakening ? .61 : .54)));
  ctx.beginPath();
  ctx.rect(0, 0, view.width, view.height);
  ctx.ellipse(target.x, Math.min(target.y, ground.y - ry * .68), rx, ry, 0, 0, Math.PI * 2);
  ctx.clip('evenodd');
}

function drawAwakeningFloor(ctx: Context, floor: ClientPoint, age: number, impact: number, duration: number, color: string, core: string) {
  const buildup = clamp(age / impact);
  const tail = clamp((age - impact) / duration);
  const radius = 21 + 38 * buildup + 12 * tail;
  ctx.globalAlpha = (.28 + .52 * buildup) * (1 - tail);
  armatureGlyph(ctx, floor, radius, 8, age * .0018, color);
  if (age >= impact) armatureGlyph(ctx, floor, radius + 13 * tail, 8, -age * .0018, core);
}

// A cast has one fixed-size emitter. Replaying from elapsed time keeps the preview
// and battle in phase, even when the browser skips an animation frame.
const spokes = Array.from({ length: 16 }, (_, i) => ({
  x: Math.cos(i * 2.4), y: Math.sin(i * 2.4), length: 0.62 + (i * 7 % 11) / 26,
}));

function streak(ctx: Context, x: number, y: number, dx: number, dy: number, w: number, color: string) {
  const s = w / Math.max(.01, Math.hypot(dx, dy));
  const mx = x + dx * .38, my = y + dy * .38;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(mx - dy*s, my + dx*s);
  ctx.lineTo(x + dx, y + dy);
  ctx.lineTo(mx + dy*s, my - dx*s);
  ctx.fill();
}

function orbit(ctx: Context, x: number, y: number, r: number, tilt: number, phase: number, color: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r*.31, tilt, phase, phase+4.7);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const a = phase+4.7;
  diamond(ctx, x+r*(Math.cos(a)*Math.cos(tilt)-.31*Math.sin(a)*Math.sin(tilt)),
    y+r*(Math.cos(a)*Math.sin(tilt)+.31*Math.sin(a)*Math.cos(tilt)),3,color);
}

function flourish(ctx: Context, cast: Cast, tip: ClientPoint, from: ClientPoint, goal: ClientPoint,
                  floor: ClientPoint, compact: boolean) {
  const { elapsed, release, impact, design } = cast;
  const { id, core, color } = design;
  const age = elapsed-impact;
  const v = clamp((elapsed-release)/(impact-release));
  const u = clamp(age/cast.tail);
  const turn = elapsed*.012;
  const size = (compact ? .86 : 1) * design.scale;
  const prep = clamp(elapsed/release);
  ctx.save();
  ctx.globalAlpha = .84*(1-u);
  if (elapsed < release) {
    if (design.magic) {
      const radius = size*(18-11*prep);
      orbit(ctx,tip.x,tip.y,radius,-.5,turn,color);
      if (cast.awakening) orbit(ctx,tip.x,tip.y,radius,.6,-turn,core);
    } else if (id !== 'iron_fortress' && id !== 'blood_thirst') {
      streak(ctx,tip.x-4,tip.y,10*prep,0,1.5,core);
      streak(ctx,tip.x,tip.y-8,0,16*prep,1.5,color);
    }
    ctx.restore();
    return;
  }
  const angle = Math.atan2(goal.y-from.y,goal.x-from.x);
  const x = lerp(from.x,goal.x,v), y = lerp(from.y,goal.y,v);
  const burst = Math.sqrt(u);
  const r = (27+burst*38)*size;
  const arc = (cx:number,cy:number,tilt:number,reach:number,ink:string) => {
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(tilt);
    crescent(ctx,-reach*.25,0,reach,ink);
    crescent(ctx,-reach*.14,0,reach*.68,core);
    ctx.restore();
  };
  const cut = (tilt:number,length:number) => {
    const dx=Math.cos(tilt)*length, dy=Math.sin(tilt)*length;
    streak(ctx,x-dx,y-dy,dx*2,dy*2,4*size,color);
    streak(ctx,x-dx,y-dy,dx*2,dy*2,1.3,core);
  };
  switch (id) {
    case 'power_slash':
      arc(x,y,angle-.58,82*size*(.55+.45*v),color); break;
    case 'double_slash':
      cut(-.72,52*size); // paired cuts converge only on contact
      if(v>.48) cut(.72,52*size*(v-.48)*1.92);
      break;
    case 'execution':
      streak(ctx,goal.x,goal.y-68*size,0,68*v*size,5,color);
      if(age>=0) streak(ctx,goal.x-30,goal.y,60,0,1.5,core);
      break;
    case 'blade_storm':
      for(let i=0;i<4;i++) {
        const a=i*Math.PI/2+turn*.44, d=32*(1-v)+r*.8;
        arc(goal.x+Math.cos(a)*d,goal.y+Math.sin(a)*d,a+.6,36*size,color);
      }
      break;
    case 'phantom_blade':
      for(let i=-1;i<=1;i++) arc(x-i*11,y+i*17,angle-.64,49*size,i===0?core:color);
      break;
    case 'sword_wave':
      arc(x-16,y,angle,72*size,color);
      streak(ctx,x,y+9,-42,2,1.8,core); break;
    case 'wind_blade':
      for(let i=0;i<3;i++) orbit(ctx,x-i*9,y,18*size,i*.55-1.2,turn+i*2,color);
      break;
    case 'whirlwind':
      for(let i=0;i<3;i++) orbit(ctx,x,y+17-i*15,(21+i*8)*size,.1,turn+i*2,i===1?core:color);
      break;
    case 'ground_breaker':
    case 'ragnarok_cleave': {
      const deep=id==='ragnarok_cleave';
      const d=deep?1.25:.7;
      const foot=lerp(from.x,floor.x,v);
      streak(ctx,from.x,floor.y,foot-from.x,0,2.4*d,color);
      if(deep) arc(x,y,angle-.72,102*size,color);
      if(age>=0) for(const sign of [-1,1]) {
        for(let i=0;i<(deep?4:2);i++) {
          const h=(1-u)*d*(34-i*5)*clamp(1+u*4-i*.44);
          const px=floor.x+sign*(12+i*15+burst*8);
          streak(ctx,px,floor.y,sign*h*.5,-h,5,color);
          streak(ctx,px,floor.y,sign*h*.5,-h,1.4,core);
        }
      }
      break;
    }
    case 'shield_bash':
      if(age<0) ward(ctx,{x,y},15*size,20*size,color,core);
      else {
        arc(x+burst*15,y,angle,55*size,color);
        for(let i=-1;i<=1;i++) streak(ctx,x+4,y+i*7,30*burst,i*14,2.2,core);
      }
      break;
    case 'iron_fortress':
      for(let i=-1;i<=1;i++) ward(ctx,{x:from.x+13+i*14,y:from.y+24+i*i*6},8,i?10:16,color,core);
      break;
    case 'blood_thirst':
      for(let i=0;i<4;i++){
        const t=clamp((age-i*20)/250);
        diamond(ctx,lerp(goal.x,from.x,t),lerp(goal.y,from.y,t)+Math.sin(Math.PI*t)*(i-1.5)*14,4,color);
      }
      break;
    case 'flame_sword':
      arc(x,y,.62,62*size,color);
      for(let i=1;i<4;i++) streak(ctx,x-10*i,y+8,-5,-10-6*i,2,i===1?core:color);
      break;
    case 'heavenly_blade':
      streak(ctx,goal.x,goal.y-76,0,76*v,6,core);
      for(const sign of [-1,1]) for(let i=0;i<3;i++)
        streak(ctx,x+sign*8,y+i*8,sign*(48-8*i),-29+i*6,3.6,i===0?core:color);
      break;
    case 'meteor_slash': cut(.96,54*size); break;
    case 'magic_missile':
      for(const sign of [-1,1]) {
        const dy=sign*Math.sin(v*Math.PI)*19;
        streak(ctx,x,y+dy,-19,-dy*.4,2.8,color);
        diamond(ctx,x,y+dy,3.5,core);
      }
      break;
    case 'fireball':
      if(age<0) streak(ctx,x,y,from.x-x,from.y-y,4,color);
      else for(let i=0;i<5;i++) {
        const a=i*1.26;
        arc(x+Math.cos(a)*r,y+Math.sin(a)*r,a,19*(1-u),color);
      }
      break;
    case 'ice_spear':
      cut(angle,32*size);
      if(age>=0) for(const sign of [-1,1]) crystal(ctx,{x:x+sign*r,y:y+13},30*(1-u),sign*14,color,core);
      break;
    case 'chain_lightning':
      if(age>=0 && u<.48) lightning(ctx,goal,{x:x+32,y:y+22},color,core,elapsed);
      break;
    case 'thunder_strike':
      if(age>=0 && u<.52) for(const sign of [-1,1])
        lightning(ctx,{x:x+sign*32,y:y-41},{x:x+sign*15,y:floor.y},color,core,elapsed);
      break;
    case 'blizzard':
      for(let i=0;i<6;i++) {
        const a=i*1.05+turn*.4;
        diamond(ctx,goal.x+Math.cos(a)*42,goal.y-53+((elapsed+i*43)%240)*.39,3+i%3,core);
      }
      break;
    case 'arcane_orb':
      orbit(ctx,x,y,24*size,.62,turn,core);
      orbit(ctx,x,y,25*size,-.62,-turn,color); break;
    case 'absolute_zero':
    case 'frost_nova': {
      const zero=id==='absolute_zero';
      const cx=goal.x, cy=zero?goal.y:floor.y;
      const length=(zero?54:43)*size*(.35+.65*v+u*.3);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+Math.PI/6, dx=Math.cos(a)*length, dy=Math.sin(a)*length*(zero?1:.4);
        streak(ctx,cx,cy,dx,dy,2.4,color);
        if(zero) for(const sign of [-1,1])
          streak(ctx,cx+dx*.66,cy+dy*.66,dx*.19+sign*dy*.18,dy*.19-sign*dx*.18,1.6,core);
      }
      break;
    }
    case 'flame_pillar':
      for(const sign of [-1,1]) {
        const h=73*v*(1-u);
        streak(ctx,floor.x+sign*18,floor.y,sign*(13+u*16),-h,7,color);
        streak(ctx,floor.x+sign*18,floor.y,sign*14,-h*.8,2,core);
      }
      break;
    case 'gravity_well':
      for(let i=0;i<7;i++){
        const a=i*.9-turn*.5,d=(1-u)*(63-20*v);
        diamond(ctx,goal.x+Math.cos(a)*d,goal.y+Math.sin(a)*d*.57,3,core);
      }
      break;
    case 'mana_burst':
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        streak(ctx,x,y,Math.cos(a)*r,Math.sin(a)*r,3,color);
      }
      break;
    case 'arcane_familiar':
      for(const sign of [-1,1]) arc(x+sign*13,y-9,sign*.8,19+Math.sin(turn*3)*6,core);
      break;
    case 'astral_cataclysm':
      for(let i=0;i<5;i++) {
        const a=i*1.257+turn*.24, b=a+2.513, radius=52*size;
        const px=x+Math.cos(a)*radius, py=y+Math.sin(a)*radius;
        diamond(ctx,px,py,5,core);
        streak(ctx,px,py,x+Math.cos(b)*radius-px,y+Math.sin(b)*radius-py,1.3,color);
      }
      break;
    case 'meteor':
      streak(ctx,goal.x-63,goal.y-78,63*v,78*v,6,color);
      if(age>=0) orbit(ctx,floor.x,floor.y,r*1.28,0,0,core);
      break;
    case 'arcane_storm':
      for(const sign of [-1,1]) orbit(ctx,x,y,r,sign*.85,turn,color);
      break;
  }
  ctx.restore();
}

// Radial glints are sampled analytically, with no per-frame particle arrays.
function contact(ctx: Context, cast: Cast, center: ClientPoint, origin: ClientPoint, compact: boolean) {
  const { color,core,scale,shape } = cast.design;
  const age=cast.elapsed-cast.impact;
  if(age<0 || age>210) return;
  const t=age/210, count=Math.round((compact?6:9)*scale);
  const direction=Math.atan2(center.y-origin.y,center.x-origin.x);
  ctx.save();
  ctx.translate(center.x,center.y);
  ctx.rotate(direction);
  ctx.globalAlpha=(1-t)*(1-t);
  if (t < .65) {
    ctx.globalAlpha *= .24;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0,0,(10+t*22)*scale,0,Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = (1-t)*(1-t);
  }
  for(let i=0;i<count;i++){
    const s=spokes[i], d=(6+Math.sqrt(t)*39)*scale*s.length;
    const dx=d*s.x, dy=d*s.y;
    if(shape==='frost'||shape==='ice'||shape==='well') diamond(ctx,dx,dy,3*(1-t),i%2?core:color);
    else streak(ctx,dx,dy,dx*.65,dy*.65+9*t*t,1.8*(1-t),i%3?color:core);
  }
  if(t<.48) {
    const len=(1-t*2)*scale*16;
    streak(ctx,-len,0,2*len,0,3,core);
    streak(ctx,0,-len*.5,0,len,1.8,color);
  }
  ctx.restore();
}


// One bounded effect per caster and canvas. Samples stay in client coordinates
// so a scroll or resize never migrates the trail to a different actor.
export function createCombatFx() {
  let key='';
  let history: ClientPoint[]=[];
  let origin: ClientPoint | undefined;
  let hit: Points | undefined;
  let lastSample=-1;
  return {
    draw(ctx:Context, cast:Cast|null, points:Points|null, rect:Viewport) {
      if (!cast || !points) {key='';return;}
      const { design, elapsed, release, impact, awakening, tail: decay }=cast;
      if (elapsed>impact+decay) return;
      if (key!==cast.key || elapsed<lastSample) {
        key=cast.key;history=[];origin=undefined;hit=undefined;lastSample=-1;
      }
      const local=({x,y}:ClientPoint)=>({x:x-rect.left,y:y-rect.top});
      const tip=local(points.tip), grip=local(points.grip);
      const target=local(points.target), ground=local(points.ground);
      const { shape,color,core }=design;
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      {
        const top = Math.max(0, (rect.hudBottom ?? rect.top) - rect.top);
        ctx.beginPath();
        ctx.rect(0, top, rect.width, Math.max(0, Math.min(rect.height, ground.y + 32) - top));
        ctx.clip();
        const face = points.face;
        if (face && casterShapes.has(shape) && (elapsed < impact || shape === 'aura' || shape === 'ward' || shape === 'edge')) {
          const center = local(face);
          ctx.beginPath();
          ctx.rect(0, 0, rect.width, rect.height);
          ctx.ellipse(center.x, center.y, face.radius, face.radius * 1.1, 0, 0, Math.PI * 2);
          ctx.clip('evenodd');
        }
      }
      if(elapsed>=release) origin ??= {...points.tip};
      if(elapsed>=impact) hit ??= points;
      const protectedImpact = Boolean(rect.compact && (elapsed >= impact || layeringShapes.has(shape)));
      if (protectedImpact) {
        ctx.save();
        protectEnemy(ctx, target, ground, points.head && local(points.head), rect, awakening);
      }
      if (awakening) {
        drawAwakeningFloor(ctx, local(hit?.ground ?? points.ground), elapsed, impact, decay, color, core);
        ctx.globalAlpha = 1;
      }
      const finish = () => {
        if (protectedImpact) ctx.restore();
        const start = local(origin ?? points.tip), goal = local(hit?.target ?? points.target);
        flourish(ctx, cast, tip, start, goal, local(hit?.ground ?? points.ground), !!rect.compact);
        if (design.id !== "iron_fortress") contact(ctx, cast, goal, start, !!rect.compact);
        ctx.restore();
        lastSample = elapsed;
      };
      const special=drawSpecial(ctx,design,{
        t:clamp((elapsed-impact)/330), travel:clamp((elapsed-release)/(impact-release)),
        age:elapsed,ready:clamp(elapsed/release),preparing:elapsed<release,landed:elapsed>=impact,
      },grip,tip,local(origin??points.tip),local(hit?.target??points.target),local(hit?.ground??points.ground));
      if(special){
        finish();
        return;
      }
      if (elapsed<release) {
        const v=clamp(elapsed/release);
        ctx.globalAlpha=.25+v*.4;
        if (shape==='fissure') {
          ctx.save();ctx.translate(ground.x,ground.y);ctx.scale(1,.24);
          for(let i=0;i<4;i++){
            ctx.rotate(Math.PI/2);taperedStroke(ctx,[{x:9,y:-14},{x:16+13*v,y:0},{x:9,y:14}],2,color);
          }
          ctx.restore();
        } else if (shape==='ice') {
          diamond(ctx,tip.x,tip.y,3+6*v,core);
          for(let i=-1;i<=1;i+=2) diamond(ctx,tip.x+4,tip.y+i*(13-6*v),2.1,color);
        } else if (shape==='fire') fire(ctx,tip.x,tip.y,elapsed,color,core);
        else if (shape==='bolt') lightning(ctx,{x:tip.x-8,y:tip.y+9},tip,color,core,elapsed);
        else {
          const v1=mix(grip,tip,.68);
          taperedStroke(ctx,[v1,mix(v1,tip,.45),tip],2+v*2,color);
        }
      } else {
        origin ??= {...points.tip};
        if (elapsed>=impact) hit ??= points;
        const p=clamp((elapsed-release)/(impact-release));
        const tail=clamp(1-(elapsed-impact)/195);
        const targetAtHit=local(hit?.target??points.target);
        const groundAtHit=local(hit?.ground??points.ground);
        if (shape==='edge' || shape==='wave') {
          if (elapsed!==lastSample && elapsed<=impact+36){
            history.push({...points.tip});
            if(history.length>10) history.shift();
          }
          ctx.globalAlpha=tail*.7;
          const trail=history.map(local);
          taperedStroke(ctx,trail,10,color);ctx.globalAlpha=tail*.91;
          taperedStroke(ctx,trail,2.1,core);
          if(shape==='wave' && p<1){
            const q=mix(local(origin),target,p);crescent(ctx,q.x,q.y,26,color);crescent(ctx,q.x+2,q.y,19,core);
          }
        } else if (shape==='bolt') {
          ctx.globalAlpha=(elapsed<impact?.93:tail*.65);
          lightning(ctx,local(origin),mix(local(origin),targetAtHit,p),color,core,elapsed);
        } else if (shape!=='fissure' && elapsed<impact) {
          const a=local(origin), q=mix(a,target,p);
          const angle=Math.atan2(target.y-a.y,target.x-a.x);
          ctx.translate(q.x,q.y);ctx.rotate(angle);
          if(shape==='fire')fire(ctx,0,0,elapsed,color,core);
          else {diamond(ctx,0,0,11,color);diamond(ctx,3,0,6,core);taperedStroke(ctx,[{x:-29,y:0},{x:-11,y:0},{x:1,y:0}],2.4,color);}
          ctx.rotate(-angle);ctx.translate(-q.x,-q.y);
        }
        if (elapsed>=impact){
          const t=clamp((elapsed-impact)/330);
          const center=shape==='fissure'?groundAtHit:targetAtHit;
          ctx.globalAlpha=(1-t)*(shape==='fissure'?.65:.8);
          for(let i=0;i<8;i++){
            const angle=i*2.399, d=6+(20+i*2.5)*Math.sqrt(t);
            const x=center.x+Math.cos(angle)*d;
            const y=center.y+Math.sin(angle)*d*(shape==='fissure'?.24:.8)-t*(shape==='fissure'?12:4);
            if(shape==='ice') diamond(ctx,x,y,1.5+(1-t)*3,color);
            else taperedStroke(ctx,[{x:x-5*(1-t),y:y+3},{x,y},{x:x+3,y:y-2}],1.4,i%3===0?core:color);
          }
          if (shape==='fissure') {
            for(const side of [-1,1]){
              const w=12+42*Math.min(1,t*3);
              taperedStroke(ctx,[center,{x:center.x+w*.3*side,y:center.y-3},
                {x:center.x+w*.61*side,y:center.y+2},{x:center.x+w*side,y:center.y-4}],2.5,core);
            }
          }
          if (shape==='edge' && t<.55) {
            ctx.save();ctx.translate(center.x,center.y);
            ctx.rotate(.58+.35*t);
            crescent(ctx,-1,0,27+23*t,color);
            crescent(ctx,2,0,22+22*t,core);
            ctx.restore();
          }
          if (shape==='fire' && t<.42) fire(ctx,center.x,center.y,elapsed,color,core);
        }
      }
      finish();
    }
  };
}
