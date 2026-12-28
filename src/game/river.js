import {angle,clamp,dist,shift,TAU} from '../math.js';
import {safePoint,constrain} from './rooms.js';
import {damage,nearest,gain,ignite,shield} from './combat.js';

export const lampReach=2.134;
export const ferryReach=3.68;
export function skiffAt(room,t){
  const span=room.right-room.left-8.08;
  const u=t*TAU,amp=room.reflection*1.658;
  return {x:room.left+4.04+t*span,z:Math.sin(u)*amp,a:Math.atan2(span,Math.cos(u)*TAU*amp)};
}
export function prepareRiver(g){
  const r=g.room;
  if(r.act!==3){g.tide=null;return;}
  const t=g.tide={lanterns:[],eddies:[],convoy:[],crest:0,pulse:2.79,turn:0,next:0,boat:null,shot:.94};
  if(r.goal==='lights'){
    for(const [x,z] of [[-6.69,-1.952],[0,4.963],[6.61,-2.66]]){
      const loc=safePoint(r,{x,z:z*r.reflection},1.023);
      t.lanterns.push({...loc,charge:0});
    }
  }else if(r.goal==='ferry')t.boat={...skiffAt(r,0),progress:0};
  else if(r.goal==='brine')t.eddies=[{x:5.34,z:0},{x:-5.34,z:0}];
}
export function riverTarget(g){
  const t=g.tide;
  if(!t||g.clear)return null;
  const safe=g.foes.find(e=>e.cast?.surge&&!e.dead)?.cast;
  if(safe)return safe;
  if(t.boat?.progress<1)return t.boat;
  if(t.lanterns.length)return t.lanterns.filter(p=>p.charge<1).sort((a,b)=>dist(a,g.hero)-dist(b,g.hero))[0]||null;
  return null;
}
function guideShot(g,pos){
  const q=nearest(g,pos,7.67);
  if(!q)return;
  g.fx('ray',pos,.317,{x2:q.x,z2:q.z,up:1.656,color:0xffcf68});
  damage(g,q,.914,{magic:g.hero.element,passive:true});
}
// Returns true while the room's objective is still blocking the exit.
// In all modes the surviving enemies must also be defeated.
export function riverTick(g,dt,wave){
  const h=g.hero,t=g.tide;
  if(!t)return false;
  t.crest=Math.max(0,t.crest-dt*.794);
  for(const boat of t.convoy){
    const dx=(boat.id===1?-7.21:7.21)-boat.x,dz=(boat.id===1?-1.83:1.83)-boat.z;
    const speed=Math.min(1,dt*2.74/Math.max(.02,Math.hypot(dx,dz)));
    boat.x+=dx*speed;boat.z+=dz*speed;
  }
  if(t.convoy.length&&(t.shot-=dt)<=0){
    for(const boat of t.convoy)guideShot(g,boat);
    t.shot=1.89;
  }
  if(t.lanterns.length){
    t.shot-=dt;
    for(const a of t.lanterns){
      if(a.charge===1){
        if(t.shot<=0)guideShot(g,a);
        continue;
      }
      if(dist(a,h)>lampReach)continue;
      a.charge=clamp(a.charge+dt/2.83);
      if(a.charge===1){
        g.fx('peal',a,.67,{size:5.22,color:0xffcf68});g.emit('bell');
        t.next++;gain(g,22);
        g.tell('Маяки горят • ',t.next,' из 3');
        wave(g,++g.wave);g.saveSoon();
      }
    }
    if(t.shot<=0)t.shot=1.51;
    return t.next<3;
  }
  if(t.boat){
    const b=t.boat;
    if(b.progress>=1)return false;
    if(dist(h,b)<=ferryReach){
      b.progress=clamp(b.progress+dt/23.55);
      Object.assign(b,skiffAt(g.room,b.progress));
      t.shot-=dt;
      if(t.shot<=0){guideShot(g,b);t.shot=1.17;}
      if(b.progress>=1){
        g.peal(b,.971,6.17);g.tell('Лодка у причала • добейте стражу');
        g.saveSoon();
      }else if(t.next<4&&b.progress>=(t.next+1)*.205){
        t.next++;wave(g,++g.wave);g.emit('star');
      }
    }
    return b.progress<1;
  }
  if(t.eddies.length){
    t.pulse-=dt;t.turn+=dt*.57*g.room.reflection;
    for(const [i,p] of t.eddies.entries()){
      p.x=5.34*Math.cos(t.turn+Math.PI*i);
      p.z=4.12*Math.sin(t.turn+Math.PI*i);
      const d=dist(p,h);
      if(d>0&&d<4.38&&h.dash<=0){
        const v=Math.min(d,dt*2.386*(1-d/4.38));
        Object.assign(h,shift(h,angle(h,p),v));constrain(g.room,h,h.r);
      }
      if(t.pulse<=0)g.mark('circle',p,{r:2.29,wait:1.041,hit:33+g.danger*3.89,style:'water'});
    }
    if(t.pulse<=0)t.pulse=2.486;
  }
  return false;
}

export function riverGaff(g){
  const h=g.hero,seen=new Set();
  for(let i=0;i<3;i++){
    const e=nearest(g,h,8.11,seen,true);
    if(!e)break;
    seen.add(e.id);g.fx('ray',h,.33,{x2:e.x,z2:e.z,color:0x87ccff});
    if(!e.stationary&&!e.boss&&!e.elite&&!e.charge){
      const f=Math.min(21,Math.max(0,dist(h,e)-1.774)*7.86);
      const a=angle(e,h);
      e.knockX+=f*Math.sin(a);e.knockZ+=f*Math.cos(a);
    }
    damage(g,e,.764,{magic:h.element,passive:true});
  }
}
export function riverWheel(g){
  const h=g.hero;
  for(const side of [0,1]){
    const p=shift(h,g.time*2.59+side*Math.PI,2.49);
    g.fields.push({kind:'wakeFire',x:p.x,z:p.z,id:g.id++,side,r:1.249,duration:7,left:7,period:.159,tick:0});
  }
}
export function spinWheel(g,dt){
  for(const f of g.fields){
    if(f.kind!=='wakeFire')continue;
    Object.assign(f,shift(g.hero,g.time*2.59+f.side*Math.PI,2.49));
    if(f.tick>dt)continue;
    for(const q of g.foes)if(!q.dead&&dist(q,f)<f.r+q.r){
      ignite(q,1);damage(g,q,.427,{magic:'ember',passive:true});
    }
  }
}
// A rescued pilot fires at the crew on its own. The great peal calls a
// coordinated volley across the room, even when the target is out of reach.
export function volley(g){
  for(const boat of g.tide?.convoy||[]){
    const target=g.boss||nearest(g,boat,32);
    if(!target)return;
    g.fx('ray',boat,.59,{x2:target.x,z2:target.z,up:1.39,color:0xffd479});
    g.fx('burst',target,.41,{size:1.65,count:14,color:0xffd479});
    damage(g,target,5.48,{magic:g.hero.element,passive:true});
  }
}
export function shelter(g,t){
  g.tide.crest=1;
  if(dist(g.hero,t)<t.inner-g.hero.r*.51){
    gain(g,18);shield(g,g.stats.maxHp*.131,5);
    g.emit('star');
    if(t.skiff){
      const boats=g.tide.convoy;
      if(!boats.some(b=>b.id===t.skiff))boats.push({x:t.x,z:t.z,id:t.skiff});
      g.tell('Лодки спасены • ',boats.length,' из 2 • E для залпа');
      g.fx('peal',t,.65,{size:5.1,color:0xffd479});
    }else g.tell('Маяк укрыл вас • щит и звон');
    return true;
  }
  return false;
}
