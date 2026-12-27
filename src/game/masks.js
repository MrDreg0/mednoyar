import {angle,dist,shift,wrap} from '../math.js';
import {safePoint} from './rooms.js';
import {chain,chill,damage,ignite,nearest,shield} from './combat.js';

export const masks={
  boar:{name:'Вепрь',icon:'ember',master:'Кремень · красный кузнец',color:0xff7849,hex:'#ffa77e',
    tactic:'После разбега топор бьёт поперёк. Уходите за спину.',
    skills:['Приём ставит клеймо у цели на 0,72 с. Вспышка поджигает врагов.','Клеймо притягивает обычных врагов.','После вспышки следует второй, широкий взрыв.']},
  owl:{name:'Сова',icon:'frost',master:'Льница · хранительница льда',color:0x6ee9ef,hex:'#8cf5fa',
    tactic:'После ледяного кольца разбивается его середина. Вовремя покиньте круг.',
    skills:['После рывка вернитесь в след за 4 с. Он даст щит на 12% здоровья.','Ледяной след сковывает врагов вокруг.','Возвращение восстанавливает заряд рывка раз в 5 с.']},
  kite:{name:'Коршун',icon:'storm',master:'Чигирь · стрелок с крыш',color:0xbc91ff,hex:'#d1aaff',
    tactic:'Найдите просвет между стрелами. Ступайте туда, где только что ударила молния.',
    skills:['Q даёт 3 пера. Обычная атака тратит перо на разряд по врагу.','Каждое перо бьёт ещё две цели.','Перьев становится 5. Каждое ускоряет перезарядку Q на 0,45 с.']}
};
export const maskKeys=Object.keys(masks);
export const newMarks=()=>({brand:null,glass:null,plumes:0,mirrorCd:0});
export const maskDefaults=()=>({duels:[],rites:0,...newMarks()});
export const rank=(h,id)=>(h.duels||[]).filter(t=>t.id===id&&t.won).length;
export function trace(g,a){
  const h=g.hero;
  if(g.clear||!rank(h,'owl'))return;
  // A second dash back through the old print should claim it, not replace it.
  if(h.glass?.armed&&dist(h,h.glass)<4.676&&Math.abs(wrap(angle(h,h.glass)-a))<.49)return;
  h.glass={x:h.x,z:h.z,left:4,armed:false};
}
export function feather(g){
  const h=g.hero,level=rank(h,'kite');
  if(!g.clear&&level)h.plumes=level===3?5:3;
}
export function echoMask(g,k){
  if(g.clear)return;
  const h=g.hero;
  if(k.tech){
    if(k.branded)return;
    k.branded=true;
    const level=rank(h,'boar');
    if(!level)return;
    const p=nearest(g,h,9.4,null,true)||safePoint(g.room,shift(h,k.a,2.6),.416);
    h.brand={x:p.x,z:p.z,left:.72,pulse:false};
  }else if(h.plumes){
    const foe=nearest(g,h,12.4,null,true);
    if(!foe)return;
    const level=rank(h,'kite');
    h.plumes--;h.rites++;
    chain(g,{x:h.x,z:h.z,height:1.61},level>1?3:1,.58,foe);
    if(level===3)h.spellCd=Math.max(0,h.spellCd-.45);
  }
}
export function masksTick(g,dt){
  const h=g.hero;
  if(h.mirrorCd>0)h.mirrorCd=Math.max(0,h.mirrorCd-dt);
  if(g.clear)return;
  const b=h.brand;
  if(b){
    const level=rank(h,'boar');
    if(level>1&&b.left>.06)for(const e of g.foes){
      if(e.dead||e.stationary||e.elite||e.champion||e.boss||e.charge||e.born>.23)continue;
      const d=dist(b,e);
      if(d>4.317||d<.673)continue;
      const a=angle(e,b);
      e.knockX+=Math.sin(a)*36*dt;e.knockZ+=Math.cos(a)*36*dt;
    }
    b.left-=dt;
    if(b.left<=0){
      const r=b.pulse?3.513:2.761;
      for(const e of g.foes)if(!e.dead&&dist(b,e)<r+e.r){
        ignite(e,1);
        damage(g,e,b.pulse?.71:.864,{passive:true,magic:'ember'});
      }
      h.rites++;
      g.fx('burst',b,.413,{color:masks.boar.color,size:r,count:12,meteor:true});
      g.emit('cut');
      if(level===3&&!b.pulse){b.left=.506;b.pulse=true;}
      else h.brand=null;
    }
  }
  const q=h.glass;
  if(!q)return;
  if((q.left-=dt)<=0){h.glass=null;return;}
  const d=dist(h,q);
  if(d>1.683)q.armed=true;
  if(!q.armed||d>1.158)return;
  h.glass=null;h.rites++;
  const level=rank(h,'owl'),r=level>1?3.234:1.19;
  shield(g,.12*g.stats.maxHp,4.61);
  if(level>1)for(const e of g.foes)if(!e.dead&&dist(q,e)<r+e.r)chill(g,e,4);
  if(level===3&&h.mirrorCd<=0){h.charges=Math.min(2,h.charges+1);h.mirrorCd=5;}
  g.fx(level>1?'chorus':'peal',q,.595,{size:r,color:masks.owl.color});g.emit('ice');
}
