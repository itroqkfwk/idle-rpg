import { MONSTER_ATTACK_DURATION, MONSTER_CONTACT_MS } from './monsterAttack';

type Style = 'bubble'|'spores'|'sting'|'gust'|'claws'|'quake'|'breath'|'blade'|'stars'|'shards';
type Point = [number, number];
type Part = {
  pivot: Point;
  degrees: number;
  contour: string;
  overlap: number;
  behind: boolean;
};
export type Strike = { style: Style; color: string; origin: Point; parts: Part[] };

// Outlines use a 200 x 200 view of each source illustration. The small overlap
// at a pivot keeps the socket covered. No mesh weights reach adjacent features.
function part(x:number, y:number, degrees:number, contour:string, overlap=6, behind=false): Part {
  return { pivot:[x,y], degrees, contour, overlap, behind };
}
function strike(style:Style, color:string, origin:Point, ...parts:Part[]): Strike {
  return { style, color, origin, parts };
}
const styles: Record<string, Strike> = {
  monster_slime: strike('bubble','#80ea41',[.5,.58],
    part(101,46,-29,'M95 46 L107 46 L142 38 V4 H63 V38 Z',5)),
  monster_mushroom: strike('spores','#ff9449',[.18,.42],
    part(61,128,38,'M66 116 Q62 130 62 138 L42 145 L31 118 Z',7,true),
    part(133,127,-19,'M129 114 L155 111 L168 148 L157 154 L143 149 L130 140 Q134 128 129 114 Z',7,true)),
  monster_bee: strike('sting','#ffb51c',[.29,.68],
    part(60,85,-24,'M61 66 Q54 78 61 89 L55 113 L8 113 L2 30 H48 Z',6,true),
    part(134,84,24,'M135 63 L134 84 L139 96 L147 115 L198 115 V26 H155 Z',6,true)),
  monster_spirit: strike('gust','#76ed8a',[.32,.5],
    part(81,97,-9,'M82 92 L69 75 L28 43 L5 27 L5 84 L35 104 L65 112 Z',13,true),
    part(118,97,9,'M119 92 L131 75 L172 43 L195 27 L195 84 L165 104 L135 112 Z',13,true)),
  ch2_water_spirit: strike('bubble','#28dafa',[.34,.53],
    part(168,127,-10,'M150 124 L151 109 L142 96 L138 52 L196 44 L197 135 L176 139 Z',20)),
  ch3_fox: strike('claws','#ff7d35',[.28,.85],
    part(58,135,24,'M44 135 L52 138 L65 140 L64 189 L28 190 Z',8,true)),
  ch4_slime: strike('spores','#92defc',[.28,.31],
    part(154,127,-23,'M151 115 Q142 126 157 151 L180 160 L175 120 Z',9)),
  ch4_spirit: strike('gust','#55eeff',[.29,.54],
    part(48,109,-38,'M7 72 H46 L47 107 L55 119 V151 H9 Z',0),
    part(149,69,28,'M140 18 L178 15 L184 80 H152 L143 61 Z',0)),
  ch4_wolf: strike('claws','#947bff',[.3,.85],
    part(83,135,26,'M69 145 L76 137 L76 130 Q86 126 94 136 L97 141 Q83 150 76 160 L76 183 L57 191 L50 180 L57 164 L61 154 Z',10)),
  ch5_slime: strike('shards','#ff8adf',[.47,.22],
    part(161,139,-22,'M163 126 Q148 132 153 149 L170 162 L192 161 L192 122 L171 127 Z',12)),
  ch5_butterfly: strike('stars','#ee92ff',[.33,.52],
    part(63,93,-16,'M73 64 L64 68 L63 92 L56 97 L56 112 L34 109 L6 62 L7 17 L39 17 L58 42 Z',7,true),
    part(132,93,16,'M117 61 L125 76 L131 95 L140 100 L141 112 L164 105 L193 60 L193 15 L151 15 L133 42 Z',7,true)),
  ch5_fox: strike('claws','#60c9ff',[.26,.82],
    part(58,143,22,'M45 137 L60 144 L62 157 L57 197 L23 199 L39 165 Z',8,true)),
  ch4_golem: strike('quake','#4effdc',[.15,.71],
    part(44,95,32,'M6 77 L28 67 L36 83 Q53 79 60 99 L49 127 L46 165 L3 162 Z',13)),
  ch5_golem: strike('shards','#bd88ff',[.13,.64],
    part(54,94,27,'M18 77 L41 77 Q58 79 69 95 L55 121 L55 151 L13 153 Z',12)),
  ch1_boss: strike('quake','#adeb67',[.15,.72],
    part(40,99,25,'M3 78 L28 83 Q33 99 54 103 L45 165 L0 168 Z',12)),
  ch2_boss: strike('breath','#55ebff',[.19,.37],
    part(106,77,-13,'M92 48 L90 62 Q109 56 105 89 L93 109 Q105 109 117 114 Q119 97 140 111 L144 115 L155 115 L179 141 L198 49 Z',14,true)),
  ch3_boss: strike('quake','#ff6526',[.17,.71],
    part(49,99,25,'M12 74 L39 84 Q48 95 62 97 L54 122 L52 166 L4 160 Z',12)),
  ch4_boss: strike('blade','#79d7ff',[.39,.61],
    part(66,113,-15,'M32 89 L43 91 L56 100 L57 107 L74 110 L81 112 L86 104 L95 101 L94 112 L99 116 L108 117 L135 134 L167 148 L188 174 L156 172 L150 167 L121 150 L105 141 L96 140 L90 133 L86 130 L86 138 L73 134 L77 123 L73 121 L69 125 L57 117 L55 109 L32 100 Z',10)),
  ch5_boss: strike('stars','#ffdf81',[.21,.58],
    part(134,86,23,'M120 89 L143 72 L152 79 L143 106 L145 119 L128 117 L122 106 L128 100 Z',10)),
  ruins_boss: strike('quake','#ffbe58',[.2,.71],
    part(49,101,30,'M15 84 L35 86 Q50 92 65 101 L56 130 L57 162 L12 166 Z',12)),
};

export function strikeFor(src:string) {
  return styles[src.split('/').pop()!.split('.')[0]] ?? styles.monster_slime;
}

export function poseAt(ms:number, style:Style) {
  const t=ms/MONSTER_CONTACT_MS;
  const ease=(v:number)=>v*v*(3-2*v);
  if (t<.38) return -.48*ease(Math.max(0,t/.38));
  const release=style==='quake'||style==='claws'||style==='blade' ? .88 : .54;
  if (t<release) return -.48+1.48*ease((t-.38)/(release-.38));
  if (t<1.02) return 1;
  return 1-ease(Math.min(1,(ms-1.02*MONSTER_CONTACT_MS)/(MONSTER_ATTACK_DURATION-1.02*MONSTER_CONTACT_MS)));
}

export function jointTransform({ pivot:[x,y], degrees }: Part, value:number) {
  const angle = degrees * value * Math.PI/180;
  const c = Math.cos(angle), s = Math.sin(angle);
  return [c, s, -s, c, x-x*c+y*s, y-x*s-y*c] as const;
}

const pixels = 400;
function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(pixels/200,pixels/200);
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

// The original blade covers the inside of the cloak and the second knee.
// Borrow the opposite folds and greave only inside this blade-shaped opening.
function uncoverArmor(base: CanvasRenderingContext2D, img: HTMLImageElement, outline: Path2D) {
  base.save();
  base.clip(outline);
  const unit = img.naturalWidth/200;
  // Match the trailing edge of the cloak. Never sample the weapon itself.
  base.clip(new Path2D('M47 107 L66 103 L94 97 L131 125 L148 151 L151 170 L132 166 L106 148 L74 142 L48 119 Z'));
  base.drawImage(img, 46*unit, 124*unit, 15*unit, 18*unit, 44, 97, 108, 74);
  base.save();
  base.clip(new Path2D('M112 127 L125 133 L126 148 L116 159 L109 146 Z'));
  base.translate(186,-3);
  base.scale(-1,1);
  base.drawImage(img, 53*unit, 140*unit, 27*unit, 27*unit, 53, 130, 27, 27);
  base.restore();
  base.restore();
}

function split(img: HTMLImageElement, design: Strike) {
  const art = layer();
  art.drawImage(img,0,0,200,200);
  const base = layer();
  base.drawImage(art.canvas,0,0,200,200);
  const parts = design.parts.map(joint => {
    const outline = new Path2D(joint.contour);
    base.save();
    base.globalCompositeOperation = 'destination-out';
    base.fill(outline);
    base.restore();
    if (design.style==='blade') uncoverArmor(base,img,outline);
    if (joint.overlap) {
      base.save();
      base.beginPath();
      base.arc(...joint.pivot,joint.overlap,0,2*Math.PI);
      base.clip();
      base.drawImage(img,0,0,200,200);
      base.restore();
    }
    return {joint, outline};
  });
  return {base:base.canvas, art:art.canvas, parts};
}

export function makeStrikeRenderer(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  let loaded='';
  let layers: ReturnType<typeof split>;
  return {
    draw(img:HTMLImageElement, design:Strike, value:number) {
      if(!img.complete || !img.naturalWidth) return false;
      if(loaded!==img.src){
        layers=split(img,design);
        loaded=img.src;
      }
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.scale(canvas.width/250,canvas.height/250);
      ctx.translate(25,25);
      for (const behind of [true,false]) {
        if(!behind) ctx.drawImage(layers.base,0,0,200,200);
        for(const {joint,outline} of layers.parts) {
          if(joint.behind!==behind) continue;
          ctx.save();
          ctx.transform(...jointTransform(joint,value));
          ctx.clip(outline);
          ctx.drawImage(layers.art,0,0,200,200);
          ctx.restore();
        }
      }
      return true;
    },
  };
}
