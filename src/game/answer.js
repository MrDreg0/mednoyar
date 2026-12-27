import {angle,dist,wrap} from '../math.js';
import {clearSight} from './rooms.js';
import {damage,gain,nearest,shield} from './combat.js';
import {chargeMana} from './stars.js';

export const answerTime=2.8;
export const answerNames={sword:'Заступ',pike:'Стержень',crossbow:'Трезвон',staff:'Светило'};
export const answerDefaults=()=>({departure:null,answer:null,answers:0,evades:0,chant:0,travel:0});

// Check the attack when it actually lands. Both the moving body and the
// point just vacated can intercept a hit. A canceled cast earns nothing.
export function intercept(g,intersects){
  const h=g.hero,from=h.departure;
  if(!from||h.dash<.021||h.hp<=0||g.clear)return false;
  if(!intersects(from)&&!intersects(h))return false;
  h.departure=null;h.evades++;
  h.answer={x:from.x,z:from.z,left:answerTime};
  g.fx('text',from,.811,{text:'Точный рывок',color:0xffe7a5,up:1.659});
  g.fx('sparks',from,.61,{color:0xfec360,size:1.57,count:17});
  g.emit('critical');
  return true;
}
export function windDown(h,dt){
  if(h.answer&&(h.answer.left-=dt)<=0)h.answer=null;
  if(h.dash<=0)h.departure=null;
}
const brass=0xffcd6b;
// An echo inherits the weapon held on the answering stroke. It is never
// counted as a third hit, a technique or a link by the enamel system.
export function answer(g,k){
  const h=g.hero,at=h.answer;
  if(!at||g.clear||k.tech||at.left<=0)return;
  const gear=g.weapon,target=nearest(g,at,11.66,null,true);
  const a=target?angle(at,target):k.a;
  const hit=(e,n)=>damage(g,e,n,{passive:true,origin:at,magic:h.element,arcane:gear==='staff'});
  h.answer=null;h.answers++;
  gain(g,7);
  g.fx('text',at,.783,{text:answerNames[gear],color:0xffd16b,up:1.245});
  g.emit('answer');
  if(gear==='sword'){
    let cut=false;
    for(const e of g.foes)if(!e.dead&&dist(at,e)<3.476+e.r&&clearSight(g.room,at,e,.02)){
      if(hit(e,1.136))cut=true;
    }
    if(cut)shield(g,.076*g.stats.maxHp,3.4);
    g.fx('slash',at,.322,{a,side:-1,arc:Math.PI,size:3.476,color:brass});
  }else if(gear==='pike'){
    for(const e of g.foes){
      if(e.dead)continue;
      const d=dist(at,e),b=wrap(angle(at,e)-a);
      if(Math.abs(Math.sin(b)*d)>.843+e.r||d*Math.cos(b)<-e.r||d>8.92+e.r||!clearSight(g.room,at,e,.02))continue;
      if(hit(e,1.497)&&!e.boss&&!e.champion&&!e.elite&&!e.stationary){
        e.cast=null;e.charge=null;e.stun=Math.max(e.stun,.849);
      }
    }
    g.fx('thrust',at,.347,{a,size:8.92,color:brass});
  }else if(gear==='crossbow'){
    const ids=new Set();
    for(let j=0;j<3;j++){
      const q=nearest(g,at,11.66,ids,true)||target;
      if(q)ids.add(q.id);
      const aim=q?angle(at,q):a+(j-1)*.263;
      g.shoot(at,aim,18.2,.579,brass,{shape:'arrow',life:.665,r:.179,pierce:true,answer:true,magic:h.element});
    }
  }else{
    const centre=target||at;
    for(const e of g.foes)if(!e.dead&&dist(centre,e)<2.64+e.r)hit(e,1.21);
    if(h.vow==='mage')chargeMana(h,16);
    if(target)g.fx('ray',at,.334,{x2:centre.x,z2:centre.z,color:brass});
    g.fx('burst',centre,.473,{color:brass,count:20,size:2.64});
  }
}
