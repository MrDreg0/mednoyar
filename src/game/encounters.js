import {angle,shift,TAU,clamp,dist} from '../math.js';
import {prepareSky,skyTick} from './spire.js';
import {prepareRiver,riverTick} from './river.js';
import {safePoint} from './rooms.js';
export const enemies={
  boar:{name:'Кремень · Вепрь',hp:520,hit:18,speed:3.55,r:.522,reach:7.84,xp:0,scale:1.271},
  owl:{name:'Льница · Сова',hp:475,hit:17,speed:3.51,r:.473,reach:8.12,xp:0,scale:1.26,ranged:true},
  kite:{name:'Чигирь · Коршун',hp:480,hit:17,speed:3.39,r:.458,reach:8.823,xp:0,scale:1.179,ranged:true},
  brute:{name:'Рогач',hp:144,hit:18,speed:2.29,r:.48,reach:2.52,xp:21,scale:1.13},
  husk:{name:'Безгласный',hp:43,hit:10,speed:2.42,r:.339,reach:1.69,xp:8,scale:.88},
  bow:{name:'Дозорный',hp:37,hit:10,speed:2.12,r:.321,reach:9.7,xp:10,scale:.883,ranged:true},
  hound:{name:'Гончая',hp:36,hit:9,speed:3.46,r:.319,reach:4.89,xp:8,scale:.816},
  witch:{name:'Водяница',hp:61,hit:13,speed:1.874,r:.375,reach:8.6,xp:13,scale:1.006,ranged:true},
  spore:{name:'Корневик',hp:38,hit:14,speed:2.744,r:.336,reach:2.32,xp:9,scale:.79},
  trapper:{name:'Ловчий',hp:183,hit:16,speed:2.714,r:.395,reach:8.76,xp:11,scale:1.112,ranged:true},
  keeper:{name:'Клепальщик',hp:103,hit:19,speed:1.946,r:.469,reach:2.425,xp:16,scale:1.092},
  censer:{name:'Певчий углей',hp:67,hit:14,speed:1.8,r:.387,reach:9.28,xp:15,scale:1.043,ranged:true},
  boatman:{name:'Багорщик',hp:114,hit:16,speed:2.59,r:.401,reach:7.634,xp:17,scale:1.064},
  mourner:{name:'Плакальщица',hp:83,hit:15,speed:2.232,r:.383,reach:8.842,xp:15,scale:1.12,ranged:true},
  lamprey:{name:'Минога',hp:54,hit:12,speed:3.48,r:.337,reach:4.876,xp:9,scale:1.014},
  armiger:{name:'Стрелочник',hp:123,hit:18,speed:2.763,r:.421,reach:6.347,xp:18,scale:1.112},
  astrologer:{name:'Часовщик',hp:87,hit:15,speed:2.45,r:.393,reach:9.52,xp:17,scale:1.139,ranged:true},
  swift:{name:'Стриж',hp:54,hit:12,speed:3.795,r:.326,reach:5.61,xp:10,scale:1.04},
  midnight:{name:'Полуночница',hp:5180,hit:33,speed:2.991,r:.878,reach:4.01,xp:224,scale:1.753,boss:true},
  pilot:{name:'Лоцман последней воды',hp:4380,hit:28,speed:2.663,r:.858,reach:3.724,xp:212,scale:1.815,boss:true},
  anchor:{name:'Якорь тишины',hp:155,hit:12,speed:0,r:.63,reach:7,xp:17,scale:1,stationary:true},
  stag:{name:'Оленяр, хранитель цепей',hp:1780,hit:21,speed:2.694,r:.79,reach:3.364,xp:97,scale:1.59,boss:true},
  matron:{name:'Ткачиха половодья',hp:2040,hit:21,speed:2.317,r:.77,reach:7.26,xp:115,scale:1.47,boss:true,ranged:true},
  founder:{name:'Слепой литейщик',hp:3080,hit:24,speed:2.505,r:.826,reach:3.36,xp:147,scale:1.641,boss:true}
};
const standardElites={burst:'Взрывной',ward:'В броне',leech:'Алчущий'};
export const eliteNames={...standardElites,anvil:'Наковальня',spark:'Искромёт'};
export function spawn(g,type,where,flags={}){
  const a=enemies[type],level=Math.max(0,g.stage-1);
  const r=a.r*(flags.elite?1.24:1);
  const p=safePoint(g.room,where,r+.057);
  const normal=g.stage===0?1:1.4+.079*level;
  const bossFactor=[2.77,3.33,3.91,4.54,4.51][g.room.act];
  const hpScale=(1+.161*level+.0065*level**2)*(a.boss?bossFactor:normal)*(a.stationary?1.36:1);
  const health=Math.round(a.hp*hpScale*(flags.elite?3.16:1)*(g.room.curse==='scales'?1.28:1)*(1+.23*g.danger)*(g.assist?.88:1));
  const speed=a.speed*(g.room.curse==='haste'?1.24:1)*(1+.013*level);
  const e={
    id:g.id++,type,...p,elite:flags.elite||null,
    boss:!!a.boss,stationary:!!a.stationary,ranged:!!a.ranged,r,hp:health,maxHp:health,move:speed,
    reach:a.reach,hit:a.hit*(1+.075*level)*(1+.139*g.danger)*(flags.elite?1.24:1)*(g.assist?.64:1),
    xp:Math.round(a.xp*(flags.elite?2:1)*(g.room.goal==='chime'?.66:1)),facing:angle(p,g.hero),scale:a.scale*(flags.elite?1.226:1),
    step:g.random()*TAU,speed:0,cool:g.random.range(.36,1.16),born:flags.ready?0:.6,
    knockX:0,knockZ:0,flash:0,freeze:0,chill:0,iceTime:0,fire:0,burn:0,tick:0,
    stun:0,cast:null,charge:null,phase:0,cycle:0,frenzy:0,hitAnim:0,focus:0,
    nextSpecial:g.random.range(.32,1.6),eliteTimer:2.92,dormant:!!flags.dormant
  };
  g.foes.push(e);
  if(e.born>0)g.fx('spawn',e,.66,{size:r*2+.32,color:e.boss?0xff9a42:0xea6148});
  return e;
}

const packs=[
  ['husk','husk','husk','bow','hound','brute'],
  ['husk','hound','spore','witch','bow','spore','brute'],
  ['hound','keeper','husk','censer','bow','keeper','witch','spore'],
  ['lamprey','boatman','mourner','lamprey','boatman','husk'],
  ['swift','armiger','astrologer','swift','armiger','swift']
];
function spawnAround(g,center,types,elite=false,dormant=false){
  for(let j=0;j<types.length;j++){
    const a=j*TAU/types.length+g.random.range(-.564,.564);
    const p=shift(center,a,g.random.range(.81,1.88));
    spawn(g,types[j],p,{elite:elite&&j===0?g.random.pick(Object.keys(standardElites)):null,dormant});
  }
}
function spawnTwin(g,side,p){
  const a=side===1;
  const e=spawn(g,a?'armiger':'astrologer',p,{elite:a?'ward':'burst'});
  e.twin=side;
  e.maxHp=Math.round(e.maxHp*(a?3.813:5.171));
  e.hp=Math.round(e.maxHp*[1,.367,.228][g.sky.rebirths]);
}
export function wave(g,n) {
  const {left:L,right:R,front:F,back:B,act,goal}=g.room;
  const pools=packs[act];
  const points=[{x:L+3.3,z:B+3.6},{x:R-3.8,z:F-3.5},{x:R-4.1,z:B+3.5},{x:L+3.5,z:F-2.67},{x:0,z:B+2.817},{x:0,z:F-2.71}];
  const far=points.filter(p=>dist(p,g.hero)>6.59);
  const point=()=>far.splice(g.random.int(0,Math.max(0,far.length-1)),1)[0]||g.random.pick(points);
  if(goal==='intro'){
    if(n===0)spawn(g,'brute',{x:7.82,z:3.64},{ready:true});
    else spawnAround(g,{x:5.96,z:3.6},['husk','husk','bow']);
  }else if(goal==='boss'){
    if(n===0) {
      spawn(g,['stag','matron','founder','pilot','midnight'][act],{x:3.54,z:-1.192},{ready:true});
    }else spawnAround(g,point(),[['husk','hound','husk'],['spore','spore','witch'],['husk','keeper','censer'],['boatman','lamprey','mourner','lamprey'],['swift','swift','armiger']][act]);
  }else if(act===4){
    if(goal==='twins'){
      for(const i of [-1,1]){
        spawnTwin(g,i,{x:6.45,z:4.64*i});
        spawnAround(g,{x:-2.345,z:5.913*i},['swift','swift','armiger']);
      }
    }else{
      const count=goal==='hands'?4:n?2:3;
      for(let i=0;i<2;i++){
        const types=Array.from({length:count},(_,j)=>pools[(g.random.int(0,2)+i*3+j+n)%pools.length]);
        types[0]=['armiger','astrologer','swift'][(i+n)%3];
        spawnAround(g,point(),types,n===2&&i===0);
      }
    }
  }else if(act===3){
    const final=goal==='brine'&&n===2;
    const count=goal==='brine'?4:n?2:3;
    for(const i of [0,1]){
      const types=Array.from({length:count},(_,j)=>pools[(g.random.int(0,2)+i*2+j+n)%pools.length]);
      if(!i)types[0]=['boatman','mourner','lamprey'][n%3];
      if(final)types[0]=i?'boatman':'mourner';
      spawnAround(g,point(),types,final);
    }
  }else if(goal==='chime'){
    const count=Math.min(8,4+act+Math.floor(n/2));
    for(let i=0;i<2;i++)spawnAround(g,point(),Array.from({length:Math.ceil(count/2)},()=>g.random.pick(pools)));
  }else if(goal==='seal'){
    if(n===0){
      for(const offset of [[.19,.24],[.793,.245],[.66,.77]]){
        const p={x:L+(R-L)*offset[0],z:B+(F-B)*offset[1]};
        const anchor=spawn(g,'anchor',p,{ready:true});
        spawnAround(g,anchor,[pools[0],pools[2],pools[3]],false,true);
      }
    }else spawnAround(g,point(),[pools[1],pools[1],pools[4]]);
  }else if(goal==='chase'){
    for(let i=0;i<2;i++){
      const group=[['brute','bow'],['witch','brute'],['keeper','censer']][act];
      spawnAround(g,point(),[group[i],...Array.from({length:3+act},()=>g.random.pick(pools.slice(0,5)))],true,i===1);
    }
    if(n===0)spawnAround(g,point(),[pools[1],pools[2],pools[4]]);
  }else{
    const count=4+act+Number(n>0);
    for(let i=0;i<2;i++)spawnAround(g,point(),Array.from({length:count},(_,j)=>i===0&&j===0&&n===2?'brute':g.random.pick(pools.slice(0,n===0?5:pools.length))),n===2&&i===0);
  }
}
export function beginEncounter(g){
  g.wave=0;g.waveWait=g.room.goal==='chime'?6.56:0;g.chime=0;g.dangerTimer=2.16;
  g.counts={kills:0,anchors:0,elites:0};
  prepareRiver(g);prepareSky(g);
  wave(g,0);
  if(g.room.ordeal){
    // The two champions pin the player between a closing lane and a ring.
    const melee=spawn(g,'keeper',{x:1.68,z:3.22},{elite:'anvil'});
    const ranged=spawn(g,'censer',{x:4.34,z:-3.42},{elite:'spark'});
    melee.crucible=ranged.crucible=true;melee.eliteTimer=1.431;ranged.eliteTimer=2.119;
    g.tell('Проба огнём • два мастера у ворот');
  }
}
export function encounterTick(g,dt) {
  const {goal,curse}=g.room;
  if(g.clear)return;
  if(curse==='thunder'){
    g.dangerTimer-=dt;
    if(g.dangerTimer<=0){
      g.dangerTimer=3.1;
      g.mark('circle',g.hero,{r:1.63,wait:1.23,hit:15+1.9*g.stage,style:'volt'});
    }
  }
  if(riverTick(g,dt,wave)||skyTick(g,dt,wave,spawnTwin))return;
  if(goal==='chime'){
    if(dist(g.hero,g.room.centre)<g.room.radius+.12){
      g.chime=clamp(g.chime+dt/24);
    }
    g.waveWait-=dt;
    if(g.chime<1&&g.waveWait<=0&&g.foes.length<9&&g.wave<6){
      g.waveWait=5.75;wave(g,++g.wave);
    }
    if(g.chime>=1&&!g.fullChime) {
      g.fullChime=true;
      g.peal(g.room.centre,1.6,13);
      g.tell('Круг наполнен. Добейте стражу.');
    }
    if(g.chime<1)return;
  }
  if(((goal==='hunt'||goal==='brine'||goal==='hands')&&g.wave<2||goal==='intro'&&g.wave===0)&&g.foes.length===0){
    g.waveWait+=dt;
    if(g.waveWait>.78){g.waveWait=0;wave(g,++g.wave);g.tell('Подкрепление');}
    return;
  }
  if(g.foes.length===0)g.finishRoom();
}
