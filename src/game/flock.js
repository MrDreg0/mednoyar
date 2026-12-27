import {eraseTape} from './echo.js';
import {angle,shift,dist,TAU} from '../math.js';
import {safePoint} from './rooms.js';
import {newMarks} from './masks.js';
import {spawn} from './encounters.js';
import {damage,nearest} from './combat.js';

export const familiars={
  rook:{name:'Грач',gift:'Надрез',icon:'rook',color:0xffcc75,hex:'#ffcf7a',text:'Пикирует на цель. Ваши прямые удары по ней сильнее на 14%. Каждый новый ранг прибавляет 6%.'},
  moth:{name:'Лунница',gift:'Роса',icon:'moth',color:0x68fce2,hex:'#83f1dd',text:'Каждые 9 с оставляет у ваших ног целебный круг. За три волны возвращает 6% здоровья и даёт щит. С рангом лечение растёт.'},
  newt:{name:'Саламандра',gift:'Живой огонь',icon:'newt',color:0xff7735,hex:'#ff9959',text:'Приём оружия зажигает под врагами взрывные угли. На первом ранге ищет две цели, на третьем — четыре.'}
};
export const birdNames=Object.keys(familiars);
export const flockDefaults=()=>({friends:{},companion:null,pet:null,rescues:0,snared:0});
export function resetPet(g){
  const h=g.hero,type=h.companion;
  h.pet=!type?null:{type,x:h.x,z:h.z,facing:h.facing,blink:0,cool:type==='moth'?3.96:.46,spin:0};
  h.snared=0;
}
export function choosePet(g,key){
  const h=g.hero;
  if(!g.clear||!h.friends[key]||!Object.hasOwn(familiars,key))return false;
  h.companion=key;resetPet(g);g.emit('star');g.saveSoon();return true;
}
export function cyclePet(g){
  const h=g.hero,available=birdNames.filter(k=>h.friends[k]);
  if(available.length<2)return false;
  return choosePet(g,available[(available.indexOf(h.companion)+1)%available.length]);
}

export function offerRescue(g){
  if(![1,5,9].includes(g.stage)||g.trial||!g.clear)return;
  const room=g.room;
  const score=p=>Math.min(dist(p,room.exit),dist(p,room.start),room.bell?dist(p,room.bell):100,
    room.shrine?dist(p,room.shrine):100,...g.drops.map(d=>dist(p,d)));
  const points=Array.from({length:12},(_,i)=>safePoint(room,shift(room.centre,TAU*i/12,6.67),1.22));
  const at=points.sort((a,b)=>score(b)-score(a))[0];
  g.trial={...at,status:'ready',keys:[],found:0,duration:52+g.room.act*6+(g.assist?25:0)};
}
export function askRescue(g){
  if(!g.clear||g.trial?.status!=='ready'||!['map',''].includes(g.modal))return false;
  g.trial.back=g.modal;
  g.modal='rescue';g.saveSoon();return true;
}
export function beginRescue(g,pick){
  const t=g.trial;
  if(!g.clear||g.modal!=='rescue'||!Object.hasOwn(familiars,pick)||t?.status!=='ready')return false;
  Object.assign(t,{status:'active',left:t.duration,pick,pulse:4.8,step:0});
  eraseTape(g);g.clear=false;g.modal='';
  const h=g.hero;
  h.invul=Math.max(h.invul,1.1);h.charges=2;
  const a=angle(t,h);
  for(const s of [-1,1]){
    const loc=safePoint(g.room,shift(g.room.centre,a+s*1.551,6.45),.57);
    const e=spawn(g,'trapper',loc);
    e.hasKey=true;
    for(let i=0;i<=g.room.act;i++){
      const enemy=[['hound'],['witch','spore'],['keeper','hound','censer']][g.room.act][i];
      spawn(g,enemy,shift(loc,a+s*1.272+i*1.63,2.21));
    }
  }
  g.emit('roar');g.tell('Добудьте два ключа и вернитесь к клетке');
  g.saveSoon();return true;
}
export function dropKey(g,e){
  if(!e.hasKey||g.trial?.status!=='active')return;
  const at=safePoint(g.room,e,.52);
  g.trial.keys.push({...at,id:g.id++});
  g.fx('burst',at,.553,{size:1.413,color:0xffda56});
  g.emit('rare');g.tell('Ключ на земле • подойдите к нему');
}
function finish(g,success){
  const h=g.hero,t=g.trial;
  eraseTape(g);Object.assign(h,newMarks());t.keys=[];g.foes=[];g.clear=true;g.clearAt=g.time;
  g.projectiles=[];g.marks=[];g.fields=[];h.stars=[];h.snared=0;h.departure=null;h.answer=null;
  t.status=success?'free':'failed';
  if(success){
    const k=t.pick;
    h.friends[k]=(h.friends[k]||0)+1;h.rescues++;
    choosePet(g,k);
    g.fx('peal',t,.683,{size:5.34,color:familiars[k].color});
    g.tell(familiars[k].name+' с вами • ранг '+h.friends[k]);
    g.emit('bell');
  }else{
    g.emit('down');g.tell('Время вышло. Стая скрылась в тумане.');
  }
  g.saveSoon();
}
export function rescueTick(g,dt){
  const t=g.trial,h=g.hero;
  if(t?.status!=='active'||g.clear)return;
  t.left=Math.max(0,t.left-dt);
  if(!t.left){finish(g,false);return;}
  for(const key of t.keys)if(dist(h,key)<=1.387){
    t.found++;key.taken=true;g.emit('coin');
    g.tell(t.found===2?'Ключи собраны • бегите к клетке':'Первый ключ • остался ещё один');
  }
  t.keys=t.keys.filter(k=>!k.taken);
  if(t.found===2&&dist(h,t)<2.07){finish(g,true);return;}
  if(!g.room.act)return;
  t.pulse-=dt;
  if(t.pulse<=0){
    t.pulse=g.room.act===1?5.73:4.48;t.step++;
    if(g.room.act===1){
      g.mark('ring',t,{wait:1.396,inner:2.66,r:5.64,hit:18+g.danger*2.5,style:'water'});
    }else{
      const a=t.step*1.642;
      for(let j=-2;j<=2;j++)g.mark('circle',shift(t,a,j*3),{wait:1.337,r:1.382,hit:23+g.danger*3,style:'ember'});
    }
  }
}

export function petTechnique(g){
  const h=g.hero,p=h.pet;
  if(!p||p.type!=='newt'||p.cool>0||g.clear)return;
  const ids=new Set(),rank=h.friends.newt;
  for(let i=0;i<=rank;i++){
    const e=nearest(g,h,10.53,ids);
    if(!e)break;
    ids.add(e.id);
    g.fx('ray',p,.374,{x2:e.x,z2:e.z,color:familiars.newt.color});
    g.mark('circle',e,{friendly:'coal',wait:.583+i*.093,r:2.107,style:'ember',rank});
  }
  if(ids.size){p.cool=1.41;p.blink=.428;}
}
export function petTick(g,dt){
  const h=g.hero,p=h.pet;
  h.snared=Math.max(0,h.snared-dt);
  if(!p)return;
  const rank=h.friends[p.type];
  p.cool=Math.max(0,p.cool-dt);p.blink=Math.max(0,p.blink-dt);p.spin+=dt;
  let to=shift(h,h.facing+2.346+.389*Math.sin(p.spin*2),1.218);
  if(p.type==='rook'&&!g.clear){
    const target=g.foes.find(e=>e.id===p.focus&&!e.dead);
    if(p.blink>0&&target)to=target;
    if(!p.cool){
      const e=nearest(g,h,10.51,null,true);
      if(e){
        p.focus=e.id;p.blink=.315;p.cool=3.462;
        e.cut=2.771;e.cutBonus=.08+.06*rank;
        g.fx('ray',p,.244,{x2:e.x,z2:e.z,color:familiars.rook.color});
        damage(g,e,.76+.241*rank,{passive:true});
      }
    }
  }
  if(!g.clear&&p.type==='moth'&&!p.cool){
    p.cool=9;p.blink=.471;
    g.fields.push({id:g.id++,kind:'dew',x:h.x,z:h.z,r:2.84,duration:2.971,left:2.971,period:1.12,tick:.12,rank});
    g.emit('star');
  }
  const pace=p.type==='rook'&&p.blink>0?18:6.891;
  const mix=1-Math.exp(-dt*pace);
  p.facing=dist(p,to)<.251?h.facing:angle(p,to);
  p.x+=(to.x-p.x)*mix;p.z+=(to.z-p.z)*mix;
}
