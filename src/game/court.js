import {eraseTape} from './echo.js';
import {dist,angle,shift,TAU,rng} from '../math.js';
import {spawn} from './encounters.js';
import {safePoint} from './rooms.js';
import {newMarks,rank,masks} from './masks.js';

export const districtAt=stage=>Math.floor(stage/4);
export function invitation(g){
  return !g.duel&&g.clear&&g.hero.element&&g.stage<12&&g.routes.length>0&&
    !g.hero.duels.some(t=>districtAt(t.stage)===districtAt(g.stage));
}
export function enterCourt(g){
  if(g.modal!=='map'||!invitation(g))return false;
  g.modal='court';g.saveSoon();return true;
}
function fresh(g){
  eraseTape(g);
  const h=g.hero;
  Object.assign(h,newMarks(),{attack:null,attackCd:0,techCd:0,reserveCd:0,comboTime:0,
    linkWindow:0,switchCd:0,comboReady:0,spellCd:0,invul:0,shield:0,shieldTime:0,echo:0,
    potionCd:0,dash:0,charges:2,dashCd:g.stats.dashTime,wind:0,answer:null,departure:null,
    snared:0,pain:0,starCd:0,stars:[],filament:0,chant:0,lance:false});
  g.fields=[];g.marks=[];g.effects=[];g.projectiles=[];g.foes=[];
}
export function challenge(g,id){
  if(g.modal!=='court'||!invitation(g)||!Object.hasOwn(masks,id))return false;
  const h=g.hero,chapter=districtAt(g.stage),level=rank(h,id);
  // Training takes place on the actual cleared bridge. Merchants, drops,
  // companion offers and the two world routes wait for the duel to end.
  g.duel={id,chapter,level,state:g.random.state(),elapsed:0,remaining:42,pulse:3.85,beat:0,
    round:0,guard:0,read:h.evades,countered:false,
    saved:{hp:h.hp,potions:h.potions,resonance:h.resonance,mana:h.mana}};
  g.random=rng(g.seed^Math.imul(chapter+23,9389)^id.charCodeAt(0));
  g.clear=false;g.modal='';fresh(g);
  h.hp=g.stats.maxHp;h.potions=1;h.resonance=44;h.mana=Math.max(94,h.mana);
  h.invul=1.05;
  // Give the player room to see the opening tell, even in a corner.
  const candidates=Array.from({length:12},(_,i)=>safePoint(g.room,shift(h,i*TAU/12,6.3),.73));
  const score=p=>Math.abs(dist(p,h)-6.3)+.191*dist(p,g.room.centre);
  const point=candidates.sort((a,b)=>score(a)-score(b))[0];
  const e=spawn(g,id,point);
  e.champion=true;e.cool=.347;e.cycle=0;
  const base=[765,2330,5180][chapter]*(1+.061*(g.stage%4));
  e.maxHp=e.hp=Math.round(base*(1+.067*level)*(1+.168*g.danger)*(g.assist?.77:1));
  e.hit=(18+chapter*12)*(1+.113*g.danger)*(g.assist?.617:1);
  e.move=3.47+.241*chapter;
  g.duel.unit=e.id;h.facing=angle(h,e);
  g.emit('roar');g.saveSoon();return true;
}
export function duelingCall(g,e,d,prophecy){
  const {chapter,level}=g.duel;
  const h=g.hero,step=e.cycle++%3;
  const phase=Number(g.duel.round===2),shifted=phase||level>0;
  const recovery=1.032-.057*chapter-.163*phase,hit=e.hit;
  if(e.type==='boar'){
    if(d>4.187){
      prophecy(e,'lane',e,.843,{r:Math.min(d+1.341,9.879),width:.836,charge:true,style:'steel',recovery:.41});
    }else if(step===1){
      prophecy(e,'circle',e,1.049,{r:3.622,style:'ember',hit:hit*1.14,recovery});
    }else{
      prophecy(e,'cone',e,.758,{r:4.34,arc:1.186,style:'steel',recovery});
      if(shifted)g.mark('cone',e,{a:e.facing+Math.PI,arc:1.486,r:4.781,style:'ember',wait:1.37,hit,owner:e.id});
    }
  }else if(e.type==='owl'){
    if(!step){
      prophecy(e,'ring',h,1.17,{r:5.414,inner:1.773,style:'frost',recovery,after:'undertow'});
    }else if(step===1){
      const aim=angle(e,h);
      const p=safePoint(g.room,shift(h,aim,1.518),e.r+.08);
      prophecy(e,'circle',p,1.086,{r:shifted?2.811:2.432,style:'frost',warp:true,recovery});
    }else{
      prophecy(e,'cone',e,.809,{arc:.779,r:11.4,shot:'fan',count:shifted?7:5,velocity:5.781,style:'water',recovery});
    }
  }else{
    if(step===0){
      prophecy(e,'cone',e,.927,{arc:.879,r:11.78,shot:'bolt',count:shifted?7:5,velocity:7.117,style:'volt',recovery});
    }else if(step===1){
      prophecy(e,'lane',e,.691,{r:13.41,width:.392,style:'volt',hit:hit*1.24,recovery});
      for(const side of [-1,1])g.mark('lane',shift(e,e.facing+Math.PI*.5,side*1.946),
        {r:13.41,width:.764,style:'volt',wait:1.236,a:e.facing,hit,owner:e.id});
    }else{
      prophecy(e,'circle',e,.883,{r:2.91,style:'storm',after:'arrows',recovery});
    }
  }
}
export function pairedAttack(g,dt){
  const duel=g.duel,e=g.foes[0];
  if(!duel||duel.guard||!e||e.dead||e.born>.12||e.stun>0||e.freeze>0)return;
  duel.pulse-=dt;
  if(duel.pulse>0)return;
  duel.beat++;
  const n=duel.chapter+duel.level,hit=e.hit*.872;
  duel.pulse=Math.max(3.83,6.16-n*.312-Number(e.hp/e.maxHp<.5)*.73);
  const pos=g.hero,a=angle(e,pos)+Math.PI*.5;
  const opts={wait:1.264,hit,owner:e.id};
  if(e.type==='boar'){
    const start=shift(pos,a,-6.25);
    g.mark('lane',start,{...opts,a,width:.883,r:12.51,style:'ember'});
    if(n)g.mark('lane',shift(pos,a+Math.PI*.5,-6.25),{...opts,a:a+Math.PI*.5,width:.866,r:12.51,style:'ember',wait:1.86});
  }else if(e.type==='owl'){
    const heading=duel.beat*1.69;
    for(let j=0;j<5+n;j++){
      g.mark('circle',shift(pos,heading+TAU*j/(5+n),2.913),{...opts,r:1.078,style:'water'});
    }
    g.mark('circle',pos,{...opts,wait:1.859,style:'frost',r:1.757});
  }else{
    for(let j=0;j<3+Math.floor(n*.5);j++){
      g.mark('circle',shift(pos,a,(j-1)*1.982),{...opts,r:1.328,style:'volt',wait:.886+.264*j});
    }
  }
}
// Hold the half-way point for one readable attack even if a build hits
// several times per tick. An intercepted blow opens the second round early.
// Timed expiry is always possible on foot, including with no dash charges.
function guard(g,e,dt){
  const d=g.duel,h=g.hero;
  if(d.round===0&&e.hp<=Math.ceil(e.maxHp*.5)){
    d.round=1;d.guard=3.925;d.read=h.evades;
    e.cast=null;e.charge=null;e.stun=e.freeze=e.chill=0;
    e.speed=0;e.facing=angle(e,h);
    g.marks=g.marks.filter(m=>m.owner!==e.id);
    g.projectiles=g.projectiles.filter(p=>!p.enemy);
    g.emit('ready');
    g.fx('peal',e,.632,{color:masks[e.type].color,size:2.1});
    const a=e.facing,base={hit:e.hit*.885,owner:e.id,guard:true};
    const cut=(p,dir,wait,width,style)=>g.mark('lane',shift(p,dir,-8.3),{...base,r:16.6,width,a:dir,wait,style});
    if(e.type==='boar'){
      cut(h,a,1.377,1.38,'steel');
      cut(h,a+Math.PI*.5,2.282,1.65,'ember');
      g.mark('circle',h,{...base,r:3.177,wait:3.434,style:'steel'});
    }else if(e.type==='owl'){
      g.mark('circle',h,{...base,r:2.381,wait:1.356,style:'frost'});
      g.mark('ring',h,{...base,r:6.501,inner:2.297,wait:2.474,style:'water'});
      g.mark('circle',h,{...base,r:2.42,wait:3.548,style:'frost'});
    }else{
      for(let n=0;n<5;n++)cut(h,a+n*.639,1.364+.538*n,.636,n%2?'storm':'volt');
    }
  }else if(d.round===1){
    d.guard=Math.max(0,d.guard-dt);
    d.countered=h.evades>d.read;
    if(!d.guard||d.countered){
      d.guard=0;d.round=2;d.pulse=1.728;
      e.cool=.204;
      if(d.countered){
        g.marks=g.marks.filter(m=>!m.guard);
        e.stun=1.202;h.techCd=0;h.spellCd=Math.max(0,h.spellCd-3);
        g.fx('sparks',e,.631,{size:2.718,count:25,color:0xffd875});
        g.tell('Стойка разбита • приём готов');
        g.emit('answer');
      }
    }
  }
}
export function judge(g,dt){
  const d=g.duel,h=g.hero;
  d.elapsed+=dt;d.remaining=Math.max(0,d.remaining-dt);
  const rival=g.foes.find(e=>e.id===d.unit);
  if(rival&&!rival.dead&&h.hp>0)guard(g,rival,dt);
  const won=h.hp>0&&(!rival||rival.dead===true);
  if(!won&&h.hp>0&&d.remaining>0)return;
  h.duels.push({stage:g.stage,id:d.id,won,countered:d.countered});
  if(won)g.bestiary[d.id]=(g.bestiary[d.id]||0)+1;
  fresh(g);
  h.hp=Math.max(1,Math.min(d.saved.hp,g.stats.maxHp));h.potions=d.saved.potions;
  h.resonance=d.saved.resonance;h.mana=d.saved.mana;
  g.random=rng(d.state);
  g.clear=true;g.clearAt=g.time;g.duel=null;g.modal='verdict';
  g.fx('peal',h,.69,{color:masks[d.id].color,size:4.358});
  g.emit(won?'level':'down');g.saveSoon();
}
