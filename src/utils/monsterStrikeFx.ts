import type { ClientRectSnapshot, HeroSceneAttachments, MonsterSceneAttachments } from './combatAnchorRegistry';
import { MONSTER_CONTACT_MS, MONSTER_ATTACK_DURATION } from './monsterAttack';

const tau = Math.PI * 2;
const clamp = (x:number) => Math.max(0,Math.min(1,x));

export function drawMonsterStrike(ctx: CanvasRenderingContext2D, enemy: MonsterSceneAttachments,
  hero: HeroSceneAttachments, rect: ClientRectSnapshot) {
  if (!enemy.strike || !enemy.canvasRect) return;
  const {start,design} = enemy.strike;
  const {color,style,origin} = design;
  const ms = Date.now()-start;
  if (ms<0 || ms>=MONSTER_ATTACK_DURATION) return;
  const t=ms/MONSTER_CONTACT_MS;
  const travel=clamp((t-.36)/.64), tail=clamp(t-1);
  const fade=1-tail;
  const projectileFade=clamp(1-tail*4);
  const box=enemy.canvasRect;
  const size=Math.min(box.width,box.height);
  const sx=box.left+box.width/2+(origin[0]-.5)*size;
  const sy=box.top+box.height/2+(origin[1]-.5)*size;
  const x=hero.bodyCenter.x+9, y=hero.bodyCenter.y+10;
  const floor=hero.groundContact.y-3;
  const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
  ctx.save();
  ctx.globalCompositeOperation='source-over';
  ctx.translate(-rect.left,-rect.top);
  ctx.lineCap='round';ctx.lineJoin='round';
  const paint=(alpha:number,fill:string)=>{ ctx.globalAlpha=clamp(alpha);ctx.fillStyle=fill; };
  function dot(a:number,b:number,r:number,alpha:number,fill=color){
    paint(alpha,fill);ctx.beginPath();ctx.arc(a,b,r,0,tau);ctx.fill();
  }
  function stroke(width:number,alpha:number,tint=color){
    ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.globalAlpha=clamp(alpha);ctx.stroke();
  }
  function jewel(a:number,b:number,r:number,angle:number,alpha:number){
    ctx.save();ctx.translate(a,b);ctx.rotate(angle);
    ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(0,-.41*r);ctx.lineTo(.72*r,0);ctx.lineTo(0,.41*r);ctx.closePath();
    paint(alpha,color);ctx.fill();stroke(1,alpha,'#fffbe4');
    ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(0,-.4*r);ctx.lineTo(.34*r,0);
    paint(.82*alpha,'white');ctx.fill();ctx.restore();
  }
  function crescent(a:number,b:number,r:number,angle:number,alpha:number){
    ctx.save();ctx.translate(a,b);ctx.rotate(angle);
    ctx.beginPath();ctx.moveTo(r*.46,-r);
    ctx.bezierCurveTo(-r*.74,-r*.25,-r*.74,r*.25,r*.46,r);
    ctx.quadraticCurveTo(-r*.4,0,r*.46,-r);
    paint(alpha,color);ctx.fill();stroke(1.4,alpha,'#fff9df');ctx.restore();
  }

  // The tell stays at the emitter until release.
  if(t<.56){
    const charge=Math.sin(t/.56*Math.PI);
    dot(sx,sy,15*charge,.35);dot(sx,sy,5*charge,.95,'white');
    for(let i=0;i<5;i++){
      const a=t*4+tau*i/5,d=24*(1-t/.56);
      dot(sx+Math.cos(a)*d,sy+Math.sin(a)*d,2,charge);
    }
  }
  if(t>.36){
    const a=mix(sx,x,travel), b=mix(sy,y,travel);
    const arc=Math.sin(Math.PI*travel);
    if(style==='quake'){
      // Successive stone plates break the surface under the hero.
      for(let i=0;i<=5;i++){
        const f=i/5,age=t-(.54+.46*f);
        if(age<0||age>.62) continue;
        const px=mix(sx,x,f),py=mix(enemy.groundContact.y-5,floor,f);
        const k=Math.sin(Math.PI*age/.62)**.6;
        ctx.beginPath();ctx.ellipse(px,py,20*k,5*k,0,0,tau);stroke(3,k);
        for(let j=-1;j<=1;j++){
          const h=(j===0?39:21)*k*(.65+f*.55), left=px+9*j;
          ctx.beginPath();ctx.moveTo(left-8,py);ctx.lineTo(left-10,py-h);
          ctx.lineTo(left+4,py-h*.7);ctx.lineTo(left+8,py);
          paint(k,'#463544');ctx.fill();stroke(1.25,k);
          jewel(left-4,py-h-6,4,j+.4,k);
        }
      }
    } else if(style==='claws'||style==='blade'){
      const blade=style==='blade',p=clamp((t-.57)/.43);
      if(t>.57){
        const sweep=mix(sx,x,p);
        for(let j=-1;j<=1;j++){
          if(blade&&j!==0)continue;
          crescent(sweep+9*j,mix(sy,y,p)+10*j,blade?58:33,-.92+1.55*p+j*.12,fade);
        }
        if(blade&&t>=1) crescent(x,y,55+tail*18,-.74,fade*fade);
      }
    } else if(style==='breath'){
      // A tapered stream of frost curls out from the dragon's muzzle.
      const end=mix(sx,x,travel);
      for(let j=-1;j<=1;j++){
        ctx.beginPath();ctx.moveTo(sx,sy);
        for(let i=1;i<=18;i++){
          const p=i/18;
          ctx.lineTo(mix(sx,end,p),mix(sy,b,p)+p*(j*15+Math.sin(11*p-t*16)*6));
        }
        stroke(12,fade*.34);stroke(2,fade,'#edffff');
      }
      for(let i=0;i<8;i++){
        const p=(t*2+i/8)%1;
        jewel(mix(sx,end,p),mix(sy,b,p)+Math.cos(i*4)*17*p,4+p*5,i+t,fade);
      }
    } else if(style==='sting'||style==='shards'||style==='stars'){
      const sting=style==='sting';
      for(let j=-1;j<=1;j++){
        if(sting&&j!==0)continue;
        const bow=style==='stars'? -52+34*j : j*28;
        const py=b+arc*bow,ang=Math.atan2(sy-y-bow*Math.PI*Math.cos(travel*Math.PI),sx-x);
        ctx.beginPath();ctx.moveTo(a,py);
        ctx.lineTo(a+Math.cos(ang)*33,py+Math.sin(ang)*33);
        stroke(6,.34*projectileFade);stroke(1.7,projectileFade,'#fff8d1');
        jewel(a,py,sting?18:10,ang,projectileFade);
        if(style==='stars')jewel(a,py,10,ang+Math.PI/2,projectileFade);
      }
    } else if(style==='gust'){
      for(let j=-1;j<=1;j++){
        ctx.beginPath();ctx.ellipse(a+8*j,b-arc*12+j*9,22,8,.23,t*10+j,t*10+j+4.9);
        stroke(5,.64*fade);stroke(1.4,fade,'white');
        jewel(a+20*Math.cos(t*10+j),b+j*9,5,j+t,fade);
      }
    } else if(style==='spores'){
      for(let j=-2;j<=2;j++){
        const px=a+arc*j*11,py=b-(29+13*j)*arc;
        dot(px,py,8,.24*projectileFade);dot(px,py,4.5,projectileFade);dot(px-1,py-2,1.6,projectileFade,'#fffbd6');
      }
    } else {
      for(let i=2;i>=0;i--){
        const p=clamp(travel-i*.09*arc),px=mix(sx,x,p),py=mix(sy,y,p)-28*Math.sin(Math.PI*p);
        const r=13-i*4;
        dot(px,py,r,.78*projectileFade);stroke(1.6,projectileFade,'#f4fffc');
        dot(px-r*.32,py-r*.4,r*.26,projectileFade,'white');
      }
    }
  }
  if(t>=1){
    const iy=style==='quake'?floor-12:y;
    dot(x,iy,15*fade,fade*.85,'#fffbe4');
    ctx.beginPath();ctx.ellipse(x,iy,9+tail*26,9+tail*22,0,0,tau);stroke(3*fade,fade);
    for(let i=0;i<9;i++){
      const angle=tau*i/9+.4,d=(14+tail*(i%2?38:25));
      jewel(x+Math.cos(angle)*d,iy+Math.sin(angle)*d*.68+tail*tail*15,7*fade,angle,fade);
    }
  }
  ctx.restore();
}
