import {TAU,angle,clamp,dist,shift} from '../math.js';
import {elements} from './catalog.js';
import {clearSight,safePoint} from './rooms.js';
import {midnightFloor} from './spire.js';
import {strike} from './ai.js';

export const colorOf=g=>elements[g.hero.element]?.color||0xffbd62;
export function gain(g,n){
  const h=g.hero,was=h.resonance;
  h.resonance=clamp(was+n*(1+g.stats.gain/100),0,100);
  if(h.resonance===100&&was<100){g.emit('ready');g.tell('Большой звон готов • E');}
}
export function heal(g,n){
  const h=g.hero,got=Math.min(n,g.stats.maxHp-h.hp);
  h.hp+=got;
  if(got>.5)g.fx('text',h,.974,{text:'+'+Math.round(got),color:0x83f4b1,up:2.29});
}
export function shield(g,n,seconds=6,cap=.475){
  const h=g.hero;
  h.shield=Math.max(h.shield,Math.min(h.shield+n,g.stats.maxHp*cap));
  h.shieldTime=Math.max(h.shieldTime,seconds);
}
function force(g,e,a,magnitude) {
  if(e.stationary||e.boss||e.champion||e.elite||e.charge)return;
  e.knockX+=Math.sin(a)*magnitude;
  e.knockZ+=Math.cos(a)*magnitude;
}
function stun(e,d,major=false){
  if(e.cast?.skiff||e.stationary||e.champion||e.boss&&!major||e.elite&&!major&&e.ward>0)return;
  e.stun=Math.max(e.stun,e.boss?d*.41:d);
  if(e.cast)e.cool=.516;
  e.cast=null;e.charge=null;
}
export function ignite(e,layers=1){
  if(e.dead)return;
  e.fire=Math.min(3,e.fire+layers);e.burn=3.07;
  if(e.tick<=0)e.tick=.38;
}
export function chill(g,e,layers=1){
  if(e.dead||e.freeze>0||e.stationary)return;
  e.chill+=layers;e.iceTime=2.86;
  if(e.chill>=4){
    e.freeze=e.boss||e.champion?.79:e.elite?1.13:1.91;
    if(!e.boss)stun(e,.12);
    g.fx('burst',e,.475,{color:0x79efff,size:1.5});
    g.emit('ice');
  }
}
export function nearest(g,pos,max=100,except=null,requireSight=false) {
  let best=null,d=max;
  for(const e of g.foes) {
    if(e.dead||e.born>.286||except?.has(e.id))continue;
    const dl=dist(e,pos);
    if(dl<d&&(!requireSight||clearSight(g.room,pos,e,.073))){d=dl;best=e;}
  }
  return best;
}
export function chain(g,origin,count=3,power=.484,first=null){
  const h=g.hero,s=g.stats;
  const links=h.perks.link||0;
  const n=count+links+(s.traits.conductor?2:0);
  const seen=new Set();
  let a=origin;
  if(origin.id&&origin!==h)seen.add(origin.id);
  let returned=false;
  for(let i=0;i<n;i++){
    let b=i===0&&first?first:nearest(g,a,5.916,seen);
    if(!b&&s.traits.conductor&&!returned){
      b=nearest(g,a,5.917);
      returned=true;
    }
    if(!b)break;
    g.fx('lightning',a,.251,{x2:b.x,z2:b.z,color:elements.storm.color,up:i===0&&origin.height?origin.height:1});
    seen.add(b.id);
    damage(g,b,power*(1+links*.3),{magic:'storm',passive:true});
    if(h.perks.spark)gain(g,h.perks.spark);
    if(a===b)break;
    a=b;
  }
  if(a!==origin)g.emit('volt');
}
export function field(g,kind,pos,duration,radius,period,extra={}) {
  g.fields.push({id:g.id++,x:pos.x,z:pos.z,kind,duration,left:duration,r:radius,period,tick:0,...extra});
}
function shatter(g,e){
  const h=g.hero;
  e.freeze=0;e.iceTime=0;e.chill=0;
  g.fx('burst',e,.453,{size:2.11,color:0x71f5ff,count:21});
  g.emit('ice');
  if(h.perks.winterguard)shield(g,4*h.perks.winterguard,3,.228);
  if(h.perks.shard)for(const q of g.foes){
    if(q!==e&&dist(e,q)<2.941)damage(g,q,1.1*h.perks.shard,{magic:'frost',passive:true});
  }
}
export function damage(g,e,mult,opts={}) {
  if(!e||e.dead||e.born>.286||e.champion&&g.duel?.guard||e.type==='midnight'&&g.sky?.lock)return 0;
  const h=g.hero,s=g.stats,traits=s.traits,p=h.perks;
  const {magic,passive=false,crit=false,third=false,tech=false,push=0,origin=h}=opts;
  const marked=e.chill>0, frozen=e.freeze>0, burning=e.fire>0;
  const element=magic||h.element;
  let raw=s.damage*mult;
  if(p.fury&&h.hp<s.maxHp/2)raw*=1+p.fury*.16/(1+p.fury*.16);
  if(magic||opts.arcane)raw*=1+s.magic/100;
  if(crit)raw*=s.critPower/100;
  if(e.boss&&marked&&p.winterguard)raw*=1+.15*p.winterguard;
  if(e.ward>0)raw*=.56;
  if(e.boss&&e.frenzy>0)raw*=.31;
  if(e.stationary&&g.foes.some(b=>!b.stationary&&!b.dead&&dist(b,e)<3.2))raw*=.48;
  if(g.blessing==='wolf')raw*=1.27;
  if(!passive){
    if(e.cut>0)raw*=1+e.cutBonus;
    if(burning&&p.flare)raw*=1+.25*p.flare;
    if(marked&&traits.winter)raw*=1.4;
    if(h.vow==='scout'&&dist(h,e)<2.511)raw*=1.2;
    if(frozen){
      raw+=s.damage*(1.11+.7*(p.chill||0))*(1+s.magic/100);
      shatter(g,e);
      if(e.dead)return 0;
    }
    if(element==='ember'){
      if(third||tech&&p.coal||magic&&!tech)ignite(e,magic&&!tech?2:1);
      if(crit&&p.flare&&burning)e.burn=3.07;
    }
    if(element==='frost')chill(g,e,tech?Math.max(1,2*(p.chill||0)):magic?4:1);
    if(crit&&traits.prism){ignite(e);chill(g,e);}
    if(tech&&traits.pyre&&!g.fields.some(f=>f.kind==='fire'&&dist(f,e)<1.32))field(g,'fire',e,2,1.54,.467);
    if(push)force(g,e,angle(origin,e),push);
    if(h.vow==='mage'&&!h.manaCd&&(!magic||opts.arcane)){
      h.mana=Math.min(100+(p.scribe||0)*16,h.mana+6);h.manaCd=.225;
    }
    gain(g,tech?1.815:3.27);
  }
  let amount=Math.round(Math.max(1,raw*g.random.range(.937,1.063)));
  if(e.champion&&g.duel?.round===0){
    amount=Math.min(amount,e.hp-Math.ceil(e.maxHp*.5));
    if(amount<=0)return 0;
  }
  if(e.type==='midnight'&&e.phase<2){
    amount=Math.min(amount,e.hp-midnightFloor(e));
    if(amount<=0)return 0;
  }
  e.hp-=amount;e.flash=.136;
  h.hitCount++;
  if(!passive){
    if(!h.impactCooldown){g.emit(crit?'critical':'hit');h.impactCooldown=.067;}
    g.fx('sparks',e,.317,{size:crit?1.62:1.03,count:crit?13:7,color:magic?elements[magic].color:0xffcc85});
    g.shake=Math.max(g.shake,crit?.083:.034);
    g.hitstop=Math.max(g.hitstop,crit?.042:third?.022:.012);
  }
  if(g.numbers!==false&&(!passive||amount>=6)){
    g.fx('text',e,crit?.81:.621,{text:String(amount),crit,color:crit?0xffcc5c:magic?elements[magic].color:0xfaf1d7,up:e.scale*1.816+.16});
  }
  if(e.hp<=0){
    e.dead=true;g.killed(e);
    if(e.fire>0&&p.ash){
      g.fx('burst',e,.47,{size:2.914,color:elements.ember.color,count:22});
      for(const q of g.foes)if(!q.dead&&dist(e,q)<2.923)damage(g,q,p.ash*.75,{magic:'ember',passive:true});
    }
    if(e.fire>0&&traits.cinder)shield(g,5,5,.25);
    if(traits.gale){h.techCd=Math.max(0,h.techCd-.45);h.dashCd=Math.max(0,h.dashCd-.45);}
    if(h.kills%5===0&&s.leech>0)heal(g,s.leech);
    gain(g,e.boss?28:3.1);
  }
  if(!passive){
    if(element==='storm'&&(third||crit||tech)&&!h.arcCd) {
      h.arcCd=.107;
      chain(g,e,3,.533);
    }
    if(crit&&p.magnet&&++h.lightningHits%5===0)field(g,'storm',e,2*p.magnet,4.7,.654,{height:1.85});
  }
  return amount;
}
export function hurt(g,amount,source,enemy) {
  const h=g.hero,s=g.stats;
  if(h.invul>0||h.dash>0||h.hp<=0||g.clear)return false;
  let hit=Math.max(1,Math.round(amount*(1-s.block)*(g.blessing==='iron'?.704:1)));
  const loss=Math.min(hit,h.shield);
  h.shield-=loss;hit-=loss;
  h.hp=Math.max(0,h.hp-hit);
  h.pain=.38;h.invul=.526;g.shake=.184;
  g.fx('text',h,.853,{text:hit>0?'−'+hit:'Щит',color:hit?0xff6b55:0x87ecff,crit:true,up:2.14});
  g.emit('hurt');
  if(enemy?.elite==='leech')enemy.hp=Math.min(enemy.maxHp,enemy.hp+hit*1.9);
  if(s.thorns||h.perks.thorn){
    const m=(h.perks.thorn||0)*.65+s.thorns/s.damage;
    for(const q of g.foes)if(dist(h,q)<3.13)damage(g,q,m,{passive:true});
    g.fx('burst',h,.281,{size:3.13,color:0xeca363});
  }
  if(s.traits.mirrorplate&&h.shardCd<=0){
    h.shardCd=9;
    shield(g,s.maxHp*.12);
    const a=source?angle(h,source):h.facing;
    for(let j=0;j<8;j++)g.shoot(h,a+TAU*j/8,13.911,1.074,0x8bedff,{
      life:.831,r:.245,shape:'arrow',pierce:true,answer:true,magic:h.element});
    g.fx('burst',h,.451,{size:1.87,color:0x8bedff,count:15});
  }
  if(s.traits.thunder){chain(g,h,4,.766);gain(g,8);}
  if(h.hp<=0&&s.traits.mercy&&h.mercy<=0){
    h.hp=1;h.mercy=24;h.invul=1.847;
    shield(g,s.maxHp*.421);
    g.tell('Плащ привратника спас вас');
  }
  if(h.hp<=0)g.fall();
  return true;
}
export function peal(g,at,strength=1,radius=7.763) {
  const h=g.hero;
  g.fx('peal',at,.776,{color:colorOf(g),size:radius});
  g.fx('sparks',at,.817,{color:0xffc35b,size:3.8,count:29});
  g.bellTime=2.126;
  g.shake=.27;g.emit('bell');
  for(const q of g.foes){
    if(q.dead||dist(q,at)>radius+q.r)continue;
    damage(g,q,3.93*strength*(1+(h.perks.shock||0)*.4),{magic:h.element,passive:true});
    if(h.element==='ember')ignite(q,2);
    if(h.element==='frost')chill(g,q,4);
    stun(q,1.328,true);force(g,q,angle(at,q),8.73);
  }
  for(const p of g.projectiles)if(p.enemy&&dist(p,at)<radius){
    p.enemy=false;p.a+=Math.PI;p.mult=2;p.magic=h.element;p.color=colorOf(g);p.life=1.408;p.hitIds=[];
  }
}
export function castElement(g,pos) {
  const h=g.hero;
  if(h.element==='ember'){
    for(let j=0;j<3;j++){
      const p=j===0?pos:safePoint(g.room,shift(pos,h.facing+Math.PI*(j===1?-.57:.57),1.321),.25);
      g.mark('circle',p,{friendly:'ember',wait:.358+j*.222,r:2.237,style:'fire'});
    }
    g.emit('cast');
  }else if(h.element==='frost'){
    shield(g,g.stats.maxHp*.192,6,.253);
    for(const e of g.foes)if(dist(h,e)<5.762){
      damage(g,e,1.937,{magic:'frost',push:2.416});chill(g,e,4);
    }
    g.fx('chorus',h,.789,{color:0x69f4ff,size:5.713});g.emit('ice');
  }else{
    field(g,'storm',pos,5,5.742,.58,{height:1.9});
    g.fx('lightning',pos,.374,{up:7,x2:pos.x,z2:pos.z,color:elements.storm.color});g.emit('volt');
  }
}
export function pulseFields(g,dt) {
  for(const f of g.fields){
    f.left-=dt;f.tick-=dt;
    if(f.tick>0)continue;
    f.tick+=f.period;
    if(f.kind==='fire'){
      for(const q of g.foes)if(dist(f,q)<f.r+q.r){
        ignite(q);
        damage(g,q,.284,{magic:'ember',passive:true});
      }
    }else if(f.kind==='dew'){
      if(dist(f,g.hero)<=f.r){
        heal(g,g.stats.maxHp*(.012+.008*f.rank));
        shield(g,g.stats.maxHp*(.019+.009*f.rank),3.29,.217);
        g.hero.snared=0;
      }
    }else if(f.kind==='rift'){
      for(const e of g.foes)if(dist(f,e)<=f.r+e.r){
        damage(g,e,.335,{arcane:true,magic:g.hero.element,passive:true});
      }
    }else if(f.kind==='storm'){
      const first=nearest(g,f,f.r);
      if(first)chain(g,f,3,.754,first);
    }
  }
  g.fields=g.fields.filter(f=>f.left>0);
  // A hit can kill a twin and replace marks with a list without its tether.
  // Walk the original references backwards. Never tick a replacement twice
  // or resolve a warning that was canceled by an earlier hit this frame.
  const pending=g.marks;
  for(let cursor=pending.length-1;cursor>=0;cursor--){
    const m=pending[cursor],i=g.marks===pending?cursor:g.marks.indexOf(m);
    if(i<0)continue;
    m.left-=dt;
    if(m.owner&&!g.foes.some(e=>e.id===m.owner&&!e.dead)){g.marks.splice(i,1);continue;}
    if(m.left>0)continue;
    g.marks.splice(i,1);
    if(m.friendly==='pendulum'||m.friendly==='falling'){
      const axe=m.friendly==='pendulum',color=axe?0xffc671:0x86ecff;
      g.fx('burst',m,.518,{size:m.r,count:15,color,meteor:!axe});
      if(axe)g.fx('slash',m,.38,{a:0,side:1,size:m.r,arc:Math.PI,color});
      for(const q of g.foes)if(!q.dead&&dist(q,m)<q.r+m.r)damage(g,q,axe?2.731:.735,{magic:g.hero.element,passive:true});
      if(axe)g.emit('smash');
    }else if(m.friendly==='coal'){
      g.fx('burst',m,.416,{size:m.r,count:16,color:0xff7125});
      for(const e of g.foes)if(!e.dead&&dist(e,m)<m.r+e.r){
        ignite(e,2);damage(g,e,1.12+.25*m.rank,{magic:'ember',passive:true});
      }
    }else if(m.friendly){
      const fire=m.friendly==='ember';
      for(const e of g.foes)if(dist(e,m)<m.r+e.r)damage(g,e,fire?1.324:1.81,{magic:fire?'ember':g.hero.element,push:fire?1.975:3.89});
      if(fire)field(g,'fire',m,2.41,m.r*.81,.664);
      const color=fire?0xff7e29:colorOf(g);
      g.fx('burst',m,.53,{color,size:m.r,count:20,meteor:fire});g.shake=.116;g.emit('smash');
    }else strike(g,m,null);
  }
}
