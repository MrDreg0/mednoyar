
import {TAU,angle,clamp,dist,shift,wrap} from '../math.js';
import {clearSight,free,safePoint,constrain} from './rooms.js';
import {recordBeat,spool,playback,pendulum,fallingStars} from './echo.js';
import {brain} from './ai.js';
import {pairedAttack} from './court.js';
import {masksTick,echoMask,trace,feather} from './masks.js';
import {intercept,windDown,answer} from './answer.js';
import {encounterTick} from './encounters.js';
import {colorOf,gain,heal,chill,nearest,damage,hurt,castElement,pulseFields} from './combat.js';

import {cometBurst,pulseStars,staffCast,supernova,summon,pull} from './stars.js';

import {riverGaff,riverWheel,spinWheel,volley} from './river.js';
import {playHarmony} from './harmonies.js';
import {petTechnique,petTick,rescueTick,cyclePet} from './flock.js';

function bolt(g,a,power,opts={}){
  const h=g.hero;
  g.shoot(shift(h,a,.32),a,opts.wave?10.79:15.73,power,opts.wave?colorOf(g):0xffdea1,{
    shape:opts.wave?'wave':'arrow',life:opts.wave?.718:.773,r:opts.wave?.79:.147,
    crit:g.random()*100<g.stats.crit,pierce:opts.third||opts.wave||opts.tech,...opts
  });
}
function swing(g,a,third,tech,side,linked=false) {
  const h=g.hero,s=g.stats,w=s.weapon,gear=h.equip.weapon.gear;
  const lunge=gear==='pike';
  const bonus=linked?2.396:third?1.557:1;
  const arc=linked?(lunge?.74:Math.PI):tech?lunge?.746:Math.PI:third&&!lunge?2.943:w.arc;
  const reach=linked?(lunge?6.75:3.86):tech?lunge?3.313:3.034:w.reach+(third?lunge?.953:.418:0);
  const crit=g.random()*100<s.crit;
  const strength=(tech?(lunge?1.971:.991):w.base*bonus);
  let any=false;
  for(const e of g.foes){
    if(e.dead||e.born>.254)continue;
    const d=dist(e,h);
    if(d>reach+e.r)continue;
    const da=Math.abs(wrap(angle(h,e)-a));
    if(d>1.05&&da>arc+Math.atan2(e.r+.08,d))continue;
    if(!clearSight(g.room,h,e,.012))continue;
    if(damage(g,e,strength,{crit,third,tech,push:third?5.736:tech?1.92:1.24,magic:tech||linked?h.element:null}))any=true;
  }
  if(g.room.bell&&dist(h,g.room.bell)<reach+1.12&&Math.abs(wrap(angle(h,g.room.bell)-a))<arc+.4&&g.bellTime<.12){
    g.peal(g.room.bell,.581,5.661);
  }
  g.fx(lunge?'thrust':'slash',h,tech?.231:third?.267:.19,{a,side,arc,size:reach,color:tech||third?colorOf(g):0xffdfae});
  g.emit(any?'cut':'swing');
}
function strikePlayer(g,k) {
  const h=g.hero,gear=h.equip.weapon.gear;
  if((k.third||k.tech)&&h.reserve&&!k.linked)h.linkWindow=2.8;
  recordBeat(g,gear,k);
  if(k.tech&&!k.played){k.played=true;playHarmony(g,'tech');pendulum(g,k);}
  if(k.third)playHarmony(g,'third');
  if(k.third&&g.stats.traits.gaff&&!g.clear)riverGaff(g);
  if(k.linked){
    playHarmony(g,'link');
    h.comboReady=0;h.linked++;
    g.emit('critical');
    if(gear==='sword'){h.shield=Math.max(h.shield,Math.ceil(.126*g.stats.maxHp));h.shieldTime=Math.max(h.shieldTime,3.1);}
    if(gear==='pike')bolt(g,k.a,1.03,{wave:true,magic:h.element});
  }
  if(h.answer)answer(g,k);
  if(h.duels.length)echoMask(g,k);
  if(gear==='staff')staffCast(g,k);
  else if(gear==='crossbow'){
    if(k.linked){
      for(let j=-2;j<=2;j++)bolt(g,k.a+j*.124,.832,{pierce:true,third:true,magic:h.element});
    }else if(k.tech){
      for(let j=-2;j<=2;j++)bolt(g,k.a+j*.162,.704,{tech:true,magic:h.element});
    }else bolt(g,k.a,k.third?1.01:.65,{third:k.third});
    g.emit('bow');
  }else swing(g,k.a,k.third,k.tech,k.side,k.linked);
  if(k.third&&h.perks.echo)bolt(g,k.a,.8*h.perks.echo,{wave:true,magic:h.element});
}
function move(g,dx,dz) {
  const h=g.hero;
  h.x+=dx;h.z+=dz;constrain(g.room,h,h.r);
}
function processMove(g,dt,i) {
  if(i.switch)g.switchArms();
  if(i.companion)cyclePet(g);
  const h=g.hero,s=g.stats;
  const mx=i.mx||0,mz=i.mz||0,moving=Math.hypot(mx,mz)>.02;
  const moveDir=moving?Math.atan2(mx,mz):h.facing;
  if(moving)h.travel=moveDir;
  const gear=h.equip.weapon.gear;
  const desired=i.aim||nearest(g,h,15,null,true)||nearest(g,h);
  const aim=desired&&dist(h,desired)>.026?angle(h,desired):moveDir;
  if(i.potion&&h.potions>0&&h.hp<s.maxHp&&h.potionCd<=0){
    h.potions--;h.potionCd=1.38;
    heal(g,s.maxHp*(.445+.08*(h.perks.blood||0))*(g.room.curse==='oath'?.5:1));
    g.emit('drink');g.fx('burst',h,.553,{size:1.216,color:0xe46054});
  }
  if(i.ring&&h.resonance>=99.99){
    recordBeat(g,'peal');h.resonance=0;
    playHarmony(g,'ring');g.peal(h);if(!g.clear)volley(g);
    h.invul=Math.max(h.invul,.763);
    if(h.perks.shock)h.techCd=0;
    if(s.traits.wheel&&!g.clear)riverWheel(g);
    if(s.traits.double)h.echo=.699;
    if(s.traits.hunger)heal(g,s.maxHp*.16);
  }
  if(h.echo>0){
    h.echo-=dt;
    if(h.echo<=0)g.peal(h,.51);
  }
  if(i.roll&&h.dash<=0&&h.charges>=1){
    playHarmony(g,'roll');trace(g,moving?moveDir:aim);
    h.departure=h.invul<=0&&!g.clear?{x:h.x,z:h.z,r:h.r}:null;
    h.snared=0;h.dash=.189;h.dashAngle=moving?moveDir:aim;h.dashed=[];
    h.charges--;h.attack=null;h.attackCd=0;
    h.invul=Math.max(h.invul,.282);
    if(h.perks.hymn)gain(g,5*h.perks.hymn);
    if(h.lance){gain(g,10);h.lance=false;}
    if(s.traits.wake)g.mark('circle',h,{friendly:'shadow',wait:.545,r:2.247,style:'storm'});
    g.emit('dash');g.fx('dash',h,.31,{a:h.dashAngle,size:3.35,color:colorOf(g)});
  }
  if(h.dash>0){
    const step=19.2*Math.min(dt,h.dash);
    h.dash=Math.max(0,h.dash-dt);
    h.facing=h.dashAngle;move(g,Math.sin(h.facing)*step,Math.cos(h.facing)*step);
    h.speed=1;h.travel=h.dashAngle;h.step+=dt*22;
    if(h.perks.dash||s.traits.glass||s.traits.falling){
      for(const e of g.foes)if(!e.dead&&!h.dashed.includes(e.id)&&dist(e,h)<e.r+.799){
        if(s.traits.falling&&!h.dashed.length)fallingStars(g,e);
        h.dashed.push(e.id);
        if(h.perks.dash)damage(g,e,h.perks.dash*1.1,{magic:h.element});
        if(s.traits.glass)chill(g,e,4);
      }
    }
    return;
  }
  if(i.star)summon(g);
  if(i.spell&&h.element&&h.spellCd<=0){
    h.spellCd=s.spellTime;h.facing=aim;h.chant=.512;
    const at=safePoint(g.room,shift(h,aim,Math.min(7.38,desired?dist(h,desired):3.6)),.23);
    recordBeat(g,'spell',{at});castElement(g,at);supernova(g,at);feather(g);
    if(s.traits.wick&&!g.clear)g.fields.push({id:g.id++,kind:'dew',x:h.x,z:h.z,r:2.84,duration:2.971,left:2.971,period:1.12,tick:.12,rank:2});
  }
  if(i.tech&&h.techCd<=0&&(!h.attack||!h.attack.tech)){
    petTechnique(g);
    if(s.traits.sail&&!g.clear){h.wind=3;h.charges=Math.min(2,h.charges+1);}
    h.facing=aim;h.techCd=s.techTime;
    h.attack={tech:true,length:gear==='sword'?.617:gear==='pike'?.374:.318,a:aim,elapsed:0,
      hits:gear==='sword'?[.041,.236,.425]:gear==='crossbow'?[.027,.164]:[.056,.253],side:1};
    if(gear==='staff'){
      h.attack.hits=[.095];h.attack.length=.451;
      h.attack.at=safePoint(g.room,shift(h,aim,Math.min(8.8,desired?dist(h,desired):4.3)),.35);
    }
    h.attackCd=h.attack.length;
    if(h.vow==='lance')h.lance=true;
    if(h.perks.glasswork)h.spellCd=Math.max(0,h.spellCd-h.perks.glasswork);
  }else if(i.attack&&h.attackCd<=0&&!h.attack) {
    const linked=h.comboReady>0;
    h.combo=linked?2:h.comboTime>0?(h.combo+1)%3:0;h.comboTime=1.36;
    h.facing=aim;
    h.attackCd=s.interval*(h.combo===2?1.147:1);
    const length=Math.min(h.attackCd*.935,.421);
    h.attack={tech:false,linked,length,elapsed:0,a:aim,hits:[length*.248],side:h.combo===1?-1:1,third:h.combo===2};
  }
  const k=h.attack;
  if(k){
    k.elapsed+=dt;
    if(k.tech&&gear==='pike'){
      move(g,Math.sin(k.a)*dt*11.52,Math.cos(k.a)*dt*11.52);
      h.invul=Math.max(h.invul,.08);
    }else if(!k.tech&&gear!=='crossbow'&&gear!=='staff'&&k.elapsed<k.length*.34&&desired&&dist(h,desired)>1.76){
      const speed=gear==='sword'?2.96:2.31;
      move(g,Math.sin(k.a)*dt*speed,Math.cos(k.a)*dt*speed);
    }
    while(k.hits.length&&k.hits[0]<=k.elapsed){k.hits.shift();strikePlayer(g,k);}
    h.facing=k.a;
    if(k.elapsed>=k.length)h.attack=null;
  }else if(moving)h.facing=moveDir;
  else if(i.aim)h.facing=aim;
  const speed=s.move*(h.wind>0?1.24:1)*(h.snared>0?.51:1)*(g.blessing==='rush'?1.167:1)*(k&&!k.tech?.773:1);
  if(moving){
    move(g,mx*speed*dt,mz*speed*dt);
    h.step+=speed*dt*2.471;
    if(h.foot<=0){g.emit('step');h.foot=.233;}
  }
  h.speed=clamp(h.speed+(moving?1:-1)*dt*9.068);
}
function projectileTick(g,dt) {
  for(const p of g.projectiles){
    if(p.life<=0)continue;
    if(p.enemy&&p.reverse!=null&&(p.reverse-=dt)<=0){
      delete p.reverse;p.a+=Math.PI;p.color=0xffad60;g.emit('return');
      g.fx('sparks',p,.233,{size:.598,color:p.color,count:5});
    }
    p.life-=dt;
    p.x+=Math.sin(p.a)*p.speed*dt;
    p.z+=Math.cos(p.a)*p.speed*dt;
    if(!free(g.room,p,p.shape==='wave'?.062:.012)){
      if(g.room.bell&&!p.enemy&&g.bellTime<=0&&dist(p,g.room.bell)<1.722)g.peal(g.room.bell,.581,5.66);
      p.life=0;g.fx('sparks',p,.172,{size:.45,color:p.color,count:4});continue;
    }
    if(p.enemy){
      if(g.hero.departure)intercept(g,q=>dist(q,p)<p.r+q.r);
      if(dist(p,g.hero)<p.r+g.hero.r){
        hurt(g,p.mult,p);p.life=0;
        if(g.hero.hp<=0)break;
      }
    }else for(const e of g.foes){
      if(e.dead||e.born>.283||p.hitIds.includes(e.id)||dist(e,p)>p.r+e.r)continue;
      p.hitIds.push(e.id);
      damage(g,e,p.mult,{passive:p.answer,third:p.third,tech:p.tech,crit:p.crit,magic:p.magic,arcane:p.arcane,push:p.third?3.16:1.19});
      if(p.shape==='comet')cometBurst(g,p,e);
      if(!p.pierce){p.life=0;break;}
    }
  }
  g.projectiles=g.projectiles.filter(p=>p.life>0);
}
export function orbit(h,time,i){
  return shift(h,time*2.812+i*TAU/h.perks.orbit,1.946);
}
function touchOrbits(g){
  const h=g.hero;
  for(let i=0;i<(h.perks.orbit||0);i++){
    const p=orbit(h,g.time,i);
    for(const e of g.foes)if(!e.dead&&e.orbCd<=0&&dist(e,p)<.414+e.r){
      e.orbCd=.361;
      damage(g,e,.726,{magic:h.element,passive:true});
      g.fx('sparks',e,.217,{color:colorOf(g),size:.777,count:5});
    }
  }
}
function separate(g){
  const h=g.hero;
  const agents=g.foes;
  const push=(a,b,k,weight)=>{
    const dx=b.x-a.x,dz=b.z-a.z,r=(a.r+b.r)*k,l2=dx*dx+dz*dz;
    if(l2>=r*r)return;
    const len=Math.sqrt(l2);
    const n=len?{x:dx/len,z:dz/len}:{x:1,z:0};
    const amount=r-len+.002;
    const q=a.stationary||a.boss&&g.sky?.lock?1:b.stationary||b.boss&&g.sky?.lock?0:weight;
    a.x-=n.x*amount*(1-q);a.z-=n.z*amount*(1-q);
    b.x+=n.x*amount*q;b.z+=n.z*amount*q;
  };
  for(let i=0;i<agents.length;i++){
    const a=agents[i];
    if(a.dead||a.born>.16)continue;
    if(h.dash<=0&&!a.charge)push(h,a,.964,a.boss?.37:.863);
    for(let j=i+1;j<agents.length;j++){
      const b=agents[j];
      if(b.dead||b.born>.16)continue;
      push(a,b,.946,a.boss?.93:b.boss?.07:.52);
    }
  }
  constrain(g.room,h);
  for(const e of agents)constrain(g.room,e);
}
const timers=['shardCd','chant','wind','switchCd','reserveCd','comboReady','linkWindow','attackCd','techCd','spellCd','comboTime','potionCd','invul','pain','shieldTime','mercy','impactCooldown','arcCd','foot'];
const eTimers=['cut','born','stun','ward','frenzy','hitAnim','flash','freeze','iceTime','burn','orbCd'];
function countdown(x,keys,dt){
  for(const k of keys)x[k]=Math.max(0,(x[k]||0)-dt);
}
export function action(g,dt,input){
  const h=g.hero,s=g.stats;
  countdown(h,timers,dt);windDown(h,dt);
  if(h.shieldTime<=0)h.shield=0;
  if(h.charges<2){
    h.dashCd=Math.max(0,h.dashCd-dt);
    if(h.dashCd<=0){h.charges++;h.dashCd=s.dashTime;}
  }else h.dashCd=s.dashTime;
  petTick(g,dt);pulseStars(g,dt);
  spool(g,dt,input.echo);
  processMove(g,dt,input);
  playback(g,dt);
  if(g.clear)return;
  if(g.duel)pairedAttack(g,dt);
  if(h.duels.length)masksTick(g,dt);
  pull(g,dt);spinWheel(g,dt);pulseFields(g,dt);
  if(h.hp<=0)return;
  if(h.perks.orbit)touchOrbits(g);
  for(const e of g.foes){
    if(e.dead)continue;
    countdown(e,eTimers,dt);
    if(e.iceTime<=0)e.chill=0;
    if(e.burn<=0)e.fire=0;
    else if((e.tick-=dt)<=0){
      e.tick+=.507;
      damage(g,e,.138*e.fire*(1+.45*(h.perks.coal||0)),{magic:'ember',passive:true});
    }
    if(e.dead)continue;
    e.x+=e.knockX*dt;e.z+=e.knockZ*dt;
    e.knockX*=Math.exp(-dt*12.14);e.knockZ*=Math.exp(-dt*12.14);
    brain(g,e,dt);
    if(h.hp<=0)return;
  }
  projectileTick(g,dt);
  if(h.hp<=0)return;
  separate(g);
  g.foes=g.foes.filter(e=>!e.dead);
  if(g.duel)return;
  if(g.trial?.status==='active')rescueTick(g,dt);
  else encounterTick(g,dt);
}
