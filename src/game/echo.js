import {angle,clamp,dist,mix,shift,wrap} from '../math.js';
import {weapons} from './catalog.js';
import {clearSight,safePoint} from './rooms.js';
import {damage,chill,ignite,nearest,chain} from './combat.js';

export const echoLife=4,echoCooldown=12,echoTint=0x78edea;
export const echoDefaults=()=>({reprises:0,replayed:0,shardCd:0});
export const hasEcho=g=>g.room.act===4||!!g.stats.traits.key;
export const secondsStored=g=>g.tape?.frames.length?Math.min(echoLife,g.time-g.tape.frames[0][0]):0;
export function eraseTape(g){
  g.tape=null;g.hero.shardCd=0;
}
// A tape contains only motion and the actual instants of contact. Its actor
// cannot take loot, touch doors, trigger a duel, spend charges or record itself.
function frame(g){
  const h=g.hero,k=h.attack;
  return [g.time,h.x,h.z,h.facing,h.step,h.speed,h.travel,h.dash,h.chant,
    k?clamp(k.elapsed/k.length):-1,k?(k.tech?1:0)+(k.third?2:0)+(k.side<0?4:0):0,g.weapon];
}
export function echoPose(a){
  const f=a.frames;
  let i=0;
  while(i<f.length-1&&f[i+1][0]<=a.at)i++;
  const l=f[i],r=f[i+1]||l,t=clamp((a.at-l[0])/(r[0]-l[0]||1));
  const v=k=>mix(l[k],r[k],t),dir=k=>l[k]+wrap(r[k]-l[k])*t;
  const k=t<.5?l:r,b=k[10];
  const u=l[9]>=0&&r[9]>=l[9]&&l[10]===r[10]?v(9):k[9];
  return {x:v(1),z:v(2),facing:dir(3),step:v(4),speed:v(5),travel:dir(6),dash:v(7),chant:v(8),
    gear:k[11],attack:u<0?null:{elapsed:u,length:1,tech:!!(b&1),third:!!(b&2),side:b&4?-1:1}};
}
export function recordBeat(g,kind,k={}){
  if(!g.tape||g.clear)return;
  const h=g.hero;
  g.tape.beats.push({time:g.time,x:h.x,z:h.z,kind,a:k.a??h.facing,side:k.side||1,at:k.at||null,
    tech:!!k.tech,third:!!k.third,linked:!!k.linked,power:g.stats.damage});
}
export function spool(g,dt,key){
  if(g.clear||!hasEcho(g)){if(g.tape)g.tape=null;return;}
  const t=g.tape??={cool:0,frames:[],beats:[],actor:null};
  t.cool=Math.max(0,t.cool-dt);
  if(!t.frames.length||g.time-t.frames.at(-1)[0]>=.049)t.frames.push(frame(g));
  const start=g.time-echoLife;
  while(t.frames.length>1&&t.frames[1][0]<=start)t.frames.shift();
  while(t.beats.length&&t.beats[0].time<start)t.beats.shift();
  if(!key||t.cool>0)return;
  if(secondsStored(g)<.6){g.tell('Эхо ещё запоминает путь');return;}
  const frames=t.frames.slice();
  if(frames.at(-1)[0]<g.time)frames.push(frame(g));
  t.actor={at:Math.max(start,frames[0][0]),end:g.time,frames,beats:t.beats.slice(),next:0};
  g.hero.reprises++;t.cool=echoCooldown;
  const a=echoPose(t.actor);
  g.fx('peal',a,.56,{color:echoTint,size:2.16});
  g.emit('rewind');g.saveSoon();
}
export function playback(g,dt){
  const a=g.tape?.actor;
  if(!a)return;
  if(a.at>=a.end){
    g.fx('sparks',echoPose(a),.45,{color:echoTint,size:1.17,count:15});
    g.tape.actor=null;return;
  }
  a.at=Math.min(a.end,a.at+dt);
  while(a.next<a.beats.length&&a.beats[a.next].time<=a.at){
    reprise(g,a.beats[a.next++]);
    g.hero.replayed++;
  }
}
function reprise(g,m){
  const color=echoTint,magic=g.hero.element;
  const scale=(g.room.act===4&&g.stats.traits.key ? .72 : .54)*m.power/g.stats.damage;
  const hit=(q,mult,element=null)=>damage(g,q,mult*scale,{passive:true,magic:element,origin:m});
  const {a,kind,tech,third,linked}=m;
  if(kind==='spell'||kind==='peal'){
    const peal=kind==='peal',ice=!peal&&magic==='frost',storm=!peal&&magic==='storm';
    const at=peal||ice?m:m.at,r=peal?7.763:ice?5.76:storm?5.74:3.71;
    if(storm){
      const b=nearest(g,at,r);
      if(b)chain(g,at,4,1.118*scale,b);
    }else for(const q of g.foes)if(!q.dead&&dist(at,q)<r+q.r){
      if(ice)chill(g,q,4);
      else if(!peal)ignite(q,2);
      hit(q,peal?3.93:ice?1.94:2.816,magic);
    }
    g.fx('peal',at,.626,{size:r,color});
    return;
  }
  if(kind==='staff'&&tech){
    const at=m.at||m;
    g.fx('burst',at,.576,{color,count:17,size:3.125});
    for(const q of g.foes)if(!q.dead&&dist(q,at)<3.125+q.r)hit(q,2.916,magic);
  }else if(kind==='staff'||kind==='crossbow'){
    const staff=kind==='staff',count=staff?linked?3:1:tech||linked?5:1;
    const power=staff?third?1.16:.835:tech?.704:linked?.832:third?1.01:.65;
    for(let j=0;j<count;j++){
      const aim=a+(j-(count-1)/2)*(staff?.3:tech?.162:.124);
      g.shoot(m,aim,staff?13.66:15.73,power*scale,color,{shape:staff?'comet':'arrow',life:.79,
        r:staff?.243:.147,pierce:!staff&&(third||tech||linked),answer:true,magic:tech||staff||linked?magic:null});
    }
  }else{
    const pike=kind==='pike',w=weapons[kind];
    const reach=linked?(pike?6.75:3.86):tech?(pike?3.313:3.034):w.reach+(third?pike?.953:.418:0);
    const arc=linked||tech?pike?.746:Math.PI:third&&!pike?2.943:w.arc;
    for(const q of g.foes){
      const d=dist(q,m);
      if(q.dead||d>reach+q.r||d>1.05&&Math.abs(wrap(angle(m,q)-a))>arc+Math.atan2(q.r+.08,d))continue;
      if(clearSight(g.room,m,q,.012))hit(q,tech?pike?1.971:.991:w.base*(linked?2.396:third?1.557:1),tech||linked?magic:null);
    }
    g.fx(pike?'thrust':'slash',m,.249,{a,side:m.side,arc,size:reach,color});
  }
}
export function pendulum(g,k){
  if(g.clear||!g.stats.traits.pendulum)return;
  const h=g.hero,p=k.at||nearest(g,h,9.2,null,true)||shift(h,k.a,2.3);
  g.mark('circle',safePoint(g.room,p,.2),{friendly:'pendulum',wait:1,r:3.09,style:'steel'});
}
export function fallingStars(g,e){
  for(const [j,a] of [0,-1,1].entries()){
    const at=shift(e,g.hero.dashAngle+Math.PI*.5,a*1.264);
    g.mark('circle',at,{friendly:'falling',wait:.263+j*.222,r:1.974,style:'frost'});
  }
}
