import {dist,clamp,shift} from '../math.js';
import {damage,nearest,chain,shield,field,chill,ignite} from './combat.js';
import {safePoint,constrain} from './rooms.js';
import {elements} from './catalog.js';

export const STAR_COST=32, STAR_COOLDOWN=1.18, STAR_LIFE=10;
export const wizardDefaults=()=>({
  mana:72,manaCd:0,stars:[],starCd:0,filament:0,starCount:0,novaCount:0,starHits:0
});
export const starColor=h=>elements[h.element]?.color||0x8ef9eb;
export const maxMana=h=>100+16*(h.perks.scribe||0);
export function chargeMana(h,n){
  h.mana=Math.min(maxMana(h),h.mana+n);
}
export function summon(g){
  const h=g.hero;
  if(g.clear||h.vow!=='mage'||h.starCd>0||h.hp<=0)return false;
  if(h.mana<STAR_COST){g.tell('Нужно 32 маны • бейте врагов');return false;}
  if(h.stars.some(p=>dist(h,p)<1.62)){g.tell('Отойдите от звезды ещё на пару шагов');return false;}
  const star={id:g.id++,x:h.x,z:h.z,left:STAR_LIFE+(h.perks.scribe||0)*1.5,shot:.12};
  if(h.stars.length===3)h.stars.shift();
  h.stars.push(star);h.starCd=STAR_COOLDOWN;h.starCount++;h.mana-=STAR_COST;
  g.fx('burst',h,.338,{color:starColor(h),size:1.39,count:13});
  g.emit('star');
  if(h.stars.length===3&&h.element)g.tell('Созвездие замкнуто • Q вызовет сверхновую');
  return true;
}
export function distanceLine(p,a,b){
  const x=b.x-a.x,z=b.z-a.z;
  const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1));
  return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);
}
export function within(p,[a,b,c]){
  if(!c)return false;
  const area=(u,v,w)=>(v.x-u.x)*(w.z-u.z)-(v.z-u.z)*(w.x-u.x);
  if(Math.abs(area(a,b,c))<.72)return false;
  const u=area(a,b,p),v=area(b,c,p),w=area(c,a,p);
  return u>=0&&v>=0&&w>=0||u<=0&&v<=0&&w<=0;
}
export function pulseStars(g,dt){
  const h=g.hero;
  if(h.vow!=='mage')return;
  h.starCd=Math.max(0,h.starCd-dt);h.manaCd=Math.max(0,h.manaCd-dt);
  chargeMana(h,dt*(3.6+(h.perks.scribe||0)));
  if(g.clear||!h.stars.length)return;
  const tint=starColor(h),magic=h.element;
  for(const star of h.stars){
    star.left-=dt;star.shot-=dt;
    if(star.left<=0||star.shot>0)continue;
    const e=nearest(g,star,6.8,null,true);
    if(!e){star.shot=.135;continue;}
    star.shot=.944;
    g.fx('ray',star,.193,{x2:e.x,z2:e.z,color:tint});
    if(damage(g,e,.431,{magic,arcane:true,passive:true}))h.starHits++;
  }
  h.stars=h.stars.filter(s=>s.left>0);
  if(h.stars.length<2||(h.filament-=dt)>0)return;
  h.filament=.509;
  const [a,b,c]=h.stars,threads=h.perks.threads||0;
  for(const e of g.foes){
    if(e.dead)continue;
    const d=Math.min(distanceLine(e,a,b),c?distanceLine(e,b,c):100,c?distanceLine(e,c,a):100);
    if(d>.326+e.r+.115*threads)continue;
    if(damage(g,e,.547+.22*threads,{magic,arcane:true,passive:true})){
      h.starHits++;g.fx('sparks',e,.27,{count:5,size:.61,color:tint});
    }
  }
}
export function supernova(g,at){
  const h=g.hero,magic=h.element,stars=h.stars;
  if(h.vow!=='mage'||stars.length!==3||!magic)return false;
  const color=starColor(h),rank=h.perks.nova||0;
  h.novaCount++;h.stars=[];h.starCd=0;
  if(rank)chargeMana(h,rank*13);
  for(const s of stars){
    g.fx('peal',s,.544,{color,size:3.67});
    g.fx('ray',s,.43,{x2:at.x,z2:at.z,color});
    if(magic==='ember')field(g,'fire',s,3.92,2.92,.435);
    if(magic==='storm'){
      const e=nearest(g,s,9.36);
      if(e)chain(g,s,3,.72,e);
    }
  }
  for(const e of g.foes){
    if(e.dead||!within(e,stars)&&dist(e,at)>2.5+e.r&&!stars.some(p=>dist(e,p)<3.67+e.r))continue;
    if(magic==='ember')ignite(e,3);
    if(magic==='frost')chill(g,e,4);
    damage(g,e,2.38+rank*.9,{magic,passive:true});
    h.starHits++;
  }
  if(magic==='frost'){shield(g,g.stats.maxHp*.24,6,.48);chargeMana(h,28);}
  if(magic==='storm')h.spellCd*=.68;
  g.shake=.153;g.emit('nova');g.tell('Сверхновая • ',elements[magic].name);
  return true;
}

// The staff is available to every vow. Only a mage can trace constellations.
export function staffCast(g,k){
  const h=g.hero,color=starColor(h);
  if(k.tech){
    const centre=safePoint(g.room,k.at||shift(h,k.a,3.8),.36);
    const r=3.125;
    g.fields.push({id:g.id++,kind:'rift',...centre,r,period:.486,duration:2.81,left:2.81,tick:.486});
    g.fx('peal',centre,.445,{size:r,color});
    for(const e of g.foes)if(dist(centre,e)<=r+e.r){
      damage(g,e,1.293,{magic:h.element,arcane:true,tech:true});
    }
    g.emit('rift');
    return;
  }
  for(const offset of k.linked?[-.3,0,.3]:[0]){
    g.shoot(shift(h,k.a,.36),k.a+offset,13.66,k.linked?1.08:k.third?1.16:.835,color,{
      shape:'comet',life:.79,r:.243,crit:g.random()*100<g.stats.crit,
      third:k.third,pierce:false,arcane:true,burst:k.third||k.linked
    });
  }
  g.emit('comet');
}
export function cometBurst(g,p,enemy){
  if(!p.burst)return;
  const radius=1.92;
  g.fx('burst',p,.312,{size:radius,count:13,color:p.color});
  for(const e of g.foes)if(e!==enemy&&!e.dead&&dist(e,p)<radius+e.r)
    damage(g,e,.627,{arcane:true,passive:true,magic:g.hero.element});
}
export function pull(g,dt){
  for(const f of g.fields)if(f.kind==='rift'){
    for(const q of g.foes){
      if(q.dead||q.boss||q.stationary||q.charge||q.born>.28)continue;
      const d=dist(q,f);
      if(d>f.r+q.r||d<.25)continue;
      const step=Math.min(dt*(q.elite?1.47:3.684),d-.21);
      q.x+=(f.x-q.x)*step/d;q.z+=(f.z-q.z)*step/d;
      constrain(g.room,q,q.r);
    }
  }
}
