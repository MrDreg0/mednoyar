import {angle,dist,TAU,shift,wrap,clamp} from '../math.js';
import {duelingCall} from './court.js';
import {intercept} from './answer.js';
import {stopClock,midnightCall,spireCall} from './spire.js';
import {shelter} from './river.js';
import {enemies,spawn,wave} from './encounters.js';
import {clearSight,constrain,free,safePoint} from './rooms.js';

export const magicColors={red:0xff4d34,volt:0xe490ff,water:0x38dfca,ember:0xff8529,steel:0xffbd5e,frost:0x98dfff,fire:0xff7d1d,storm:0xb59bff};
export function touches(h,t,margin=.51){
  const d=dist(h,t),a=angle(t,h),delta=Math.abs(wrap(a-(t.a||0)));
  const pad=h.r*margin;
  if(t.kind==='ring')return d+pad>=t.inner&&d-pad<t.r;
  if(t.kind==='cone')return d<t.r+pad&&(delta<t.arc+pad/Math.max(.5,d)||d<.432);
  if(t.kind==='lane'){
    const x=d*Math.sin(delta),y=d*Math.cos(delta);
    return Math.abs(x)<t.width+pad&&y>-pad&&y<t.r+pad;
  }
  return d<t.r+pad;
}
function prophecy(e,kind,where,wait,options={}) {
  e.cast={kind,x:where.x,z:where.z,r:e.reach,wait,left:wait,hit:e.hit,style:'red',a:e.facing,
    recovery:1.18,...options};
  e.speed=0;
}
function startBossAction(g,e,d) {
  const phase=e.phase,h=g.hero;
  const point={x:h.x,z:h.z};
  const n=e.cycle++;
  if(e.type==='midnight')return midnightCall(g,e,d,n,prophecy);
  if(e.type==='pilot'){
    const action=['tow','locks','sweep','wheel','wake','surge','locks'][n%7];
    if(action==='tow'){
      prophecy(e,'lane',e,1.082-phase*.067,{width:1.015,r:13.46,style:'steel',hook:true,hit:e.hit*.774,recovery:.69,after:'drag'});
    }else if(action==='surge'){
      // The safe light is fixed as soon as the warning appears.
      const x=h.x>0?5.138:-5.138;
      const beacon={x,z:phase===1?-2.419:2.419};
      prophecy(e,'ring',beacon,3.218-phase*.171,{surge:true,r:29.21,inner:3.44-phase*.18,style:'water',hit:e.hit*1.583,recovery:1.274});
      g.tell('Девятый вал • укройтесь в свете маяка');g.emit('roar');
    }else if(action==='sweep'){
      prophecy(e,'cone',e,.962,{arc:1.745,r:5.41,hit:e.hit*1.14,recovery:.678,style:'steel',after:'wave'});
    }else if(action==='locks'){
      // Leave one open channel through a moving broadside.
      const side=h.z>0?-1:1,shiftX=clamp(g.hero.x,-7,7);
      const skip=e.phase===2?(g.hero.x>0?-1:1):0;
      for(let j=-6;j<=6;j++){
        if(j===skip)continue;
        const x=shiftX+j*2.63;
        if(Math.abs(x)>13.31)continue;
        g.mark('lane',{x,z:10.16*side},{r:20.41,width:1.198,a:side<0?0:Math.PI,hit:e.hit*.849,wait:1.843+.123*Math.abs(j),style:'water',owner:e.id});
      }
      prophecy(e,'circle',e,1.15,{r:2.51,style:'steel',recovery:1.173});
      g.tell('Шлюзы • встаньте между потоками');
    }else if(action==='wake'){
      const q=safePoint(g.room,shift(h,e.facing,2.263),e.r);
      prophecy(e,'circle',q,1.437,{warp:true,r:3.167,style:'water',after:'ring',hit:e.hit*1.136,recovery:.557});
    }else{
      for(let j=0;j<2+phase;j++){
        const a=e.facing+TAU*j/(2+phase);
        g.mark('lane',e,{r:13.57,width:.853,a,hit:e.hit*.882,wait:1.297,style:'steel',owner:e.id});
        g.mark('lane',e,{r:13.57,width:.853,a:a+.637,hit:e.hit*.882,wait:1.989,style:'water',owner:e.id});
      }
      prophecy(e,'circle',e,1.399,{r:2.671,style:'steel',after:'arrows',recovery:.93});
    }
  }else if(e.type==='stag'){
    const action=['charge','bash','hoof','charge','hunt','bash'][n%6];
    if(action==='charge'){
      prophecy(e,'lane',e,.976-phase*.081,{width:.903,r:Math.min(12,d+2.58),charge:true,hit:e.hit*1.16,recovery:.612,style:'steel',trail:phase===2});
    }else if(action==='bash'){
      prophecy(e,'cone',e,.76,{arc:1.493,r:3.86,hit:e.hit*1.17,recovery:.937,after:phase>=1?'wave':null});
    }else if(action==='hoof'){
      prophecy(e,'circle',e,1.076,{r:4.212,hit:e.hit*1.17,style:'steel',after:'arrows',recovery:.86});
    }else{
      prophecy(e,'circle',point,1.154,{r:2.62,style:'red',recovery:.833,after:'pursuit'});
    }
  } else if(e.type==='matron'){
    const action=['fan','bloom','tide','warp','fan','seed'][n%6];
    if(action==='fan'){
      prophecy(e,'cone',e,.92,{style:'water',shot:'fan',count:5+2*phase,r:9.1,arc:.91,velocity:6.01,recovery:.947});
    }else if(action==='bloom'){
      for(let j=-2;j<=2;j++)g.mark('circle',shift(point,e.facing+Math.PI*.5,j*2.642),{r:1.42,hit:e.hit*.83,wait:1.02+.14*Math.abs(j),style:'water',owner:e.id});
      prophecy(e,'circle',e,1.132,{r:2.84,style:'water',after:phase>0?'arrows':null,recovery:.86});
    }else if(action==='tide'){
      prophecy(e,'ring',e,1.65,{r:11.73,inner:3.205,style:'water',hit:e.hit*1.23,recovery:1.07,after:'undertow'});
      g.tell('Прилив • войдите во внутренний круг');
    }else if(action==='warp'){
      const q=safePoint(g.room,shift(point,e.facing,3.72),e.r);
      prophecy(e,'circle',q,1.108,{r:2.44,warp:true,recovery:.45,style:'water'});
    }else{
      prophecy(e,'circle',point,1.173,{r:2.088,style:'water',after:'roots',recovery:1.137});
    }
  }else{
    const action=['hammer','cross','vent','charge','wheel','hammer','rain'][n%7];
    if(action==='hammer'){
      prophecy(e,'circle',d<3.7?e:point,.978,{r:3.111,style:'ember',recovery:.79,hit:e.hit*1.15,after:phase>0?'ring':null});
    }else if(action==='cross'){
      e.facing=angle(e,h);
      const spokes=phase===2?6:4;
      for(let i=1;i<spokes;i++)g.mark('lane',e,{a:e.facing+TAU*i/spokes,width:.854,r:14,wait:1.244,hit:e.hit,style:'ember',owner:e.id});
      prophecy(e,'lane',e,1.244,{width:.854,r:14,style:'ember',recovery:.79,after:'arrows'});
    }else if(action==='charge'){
      prophecy(e,'lane',e,.921,{width:1.128,r:Math.min(12,d+3.359),charge:true,recovery:.675,style:'ember',trail:true});
    }else if(action==='wheel'){
      prophecy(e,'cone',e,1.082,{arc:2.32,r:4.64,hit:e.hit*1.315,style:'steel',recovery:.78,after:'wave'});
    }else if(action==='vent'){
      prophecy(e,'ring',e,1.317,{inner:2.537,r:8.361,style:'ember',hit:e.hit,after:'undertow',recovery:.97});
    }else {
      for(let i=0;i<7+phase*2;i++){
        const pt=safePoint(g.room,shift(point,i*2.4,1.79+.68*i));
        g.mark('circle',pt,{r:1.687,wait:.91+.126*i,hit:e.hit*.89,style:'ember',owner:e.id});
      }
      prophecy(e,'circle',point,1.035,{r:1.991,style:'ember',recovery:1.156});
    }
  }
}
function startAction(g,e,d) {
  if(e.champion)return duelingCall(g,e,d,prophecy);
  if(e.boss)return startBossAction(g,e,d);
  if(['armiger','astrologer','swift'].includes(e.type))return spireCall(g,e,d,prophecy);
  if(e.type==='boatman'){
    if(d>2.655)prophecy(e,'lane',e,1.152,{width:.685,r:8.2,style:'steel',hook:true,hit:e.hit*.784,recovery:1.476});
    else prophecy(e,'cone',e,.791,{arc:1.139,r:3.16,style:'steel',recovery:1.317});
  }else if(e.type==='mourner'){
    if(e.cycle++%3===1){
      const q=safePoint(g.room,shift(g.hero,e.facing+Math.PI*.724,4.643),e.r);
      prophecy(e,'circle',q,1.162,{r:2.032,style:'water',warp:true,recovery:.963,after:'spores'});
    }else{
      prophecy(e,'ring',g.hero,1.226,{inner:1.363,r:3.212,style:'water',after:'undertow',recovery:2.126});
    }
  }else if(e.type==='lamprey'){
    if(d>=1.39)prophecy(e,'lane',e,.732,{r:Math.min(6.691,d+1.647),charge:true,width:.472,style:'water',recovery:1.352});
    else prophecy(e,'circle',e,.642,{r:1.676,hit:e.hit*.843,style:'water',recovery:.884});
  }else if(e.type==='brute'){
    if(e.cycle++%3===1&&d>2.52)prophecy(e,'lane',e,.882,{r:Math.min(7.678,d+1.266),width:.729,charge:true,hit:e.hit*.97,recovery:1.315});
    else prophecy(e,'cone',e,.806,{arc:1.216,r:2.817,recovery:1.18});
  }else if(e.type==='trapper'){
    const action=e.cycle++%3;
    if(action===0)prophecy(e,'circle',g.hero,1.174,{r:1.84,style:'steel',net:true,recovery:1.436});
    else if(action===1)prophecy(e,'cone',e,.861,{r:9.41,arc:.58,shot:'fan',count:5,velocity:6.17,recovery:1.653});
    else prophecy(e,'lane',e,.982,{r:Math.min(8.8,d+1.526),width:.632,charge:true,recovery:1.426});
  }else if(e.type==='husk'){
    prophecy(e,'cone',e,.548,{arc:.931,r:1.847,recovery:1.32});
  }else if(e.type==='bow'){
    prophecy(e,'lane',e,.713,{r:10.5,width:.228,shot:'bolt',velocity:8.73,recovery:1.681});
  }else if(e.type==='hound'){
    prophecy(e,'lane',e,.649,{r:Math.min(5.13,d+1.093),width:.453,charge:true,recovery:1.18});
  }else if(e.type==='witch'){
    if(e.cycle++%2===0)prophecy(e,'circle',g.hero,1.218,{r:1.706,style:'water',recovery:1.766});
    else prophecy(e,'cone',e,.826,{r:9,arc:.542,style:'water',shot:'fan',count:3,velocity:5.485,recovery:1.476});
  }else if(e.type==='censer'){
    const point={x:g.hero.x,z:g.hero.z};
    for(let s of [-1,1])g.mark('circle',shift(point,e.facing+Math.PI*.5,2.461*s),{wait:1.366,hit:e.hit,r:1.192,style:'ember',owner:e.id});
    prophecy(e,'circle',point,1.166,{r:1.324,style:'ember',recovery:1.792});
  }else if(e.type==='keeper'){
    if(e.cycle++%2===0)prophecy(e,'circle',e,.915,{r:2.819,style:'ember',recovery:1.263});
    else prophecy(e,'cone',e,.824,{arc:1.46,r:3.107,style:'steel',recovery:1.679});
  }else if(e.type==='spore'){
    prophecy(e,'circle',e,.988,{r:2.64,style:'water',recovery:2.232,after:'spores'});
  }else if(e.type==='anchor'){
    prophecy(e,'circle',g.hero,1.346,{r:1.386,style:'volt',recovery:3.741});
  }
}
export function strike(g,t,e) {
  const col=magicColors[t.style]||magicColors.red;
  if(t.shot){
    const count=t.count||1;
    for(let j=0;j<count;j++){
      const angle=t.a+(count===1?0:(j/(count-1)-.5)*t.arc*2);
      g.shoot(t,angle,t.velocity,t.hit,col,{enemy:true,shape:t.shot==='bolt'?'arrow':t.reverse?'sickle':'orb',life:2.46,...(t.reverse?{reverse:1.176}:{}),r:t.shot==='bolt'?.154:.207});
    }
    g.emit('shot');
  }else if(t.charge&&e){
    e.charge={a:t.a,speed:e.boss?16.3:12.8,hit:t.hit,left:t.r,trail:t.trail,marked:0,done:false};
    g.emit('dash');
  }else {
    if(e&&t.warp){e.x=t.x;e.z=t.z;}
    if(t.surge&&!shelter(g,t)&&t.skiff){
      spawn(g,'boatman',t);
      g.tell('Лодку унесло • багорщик на пристани');
    }
    if(t.hit>0)intercept(g,q=>touches(q,t));
    if(touches(g.hero,t)&&g.hurt(t.hit,t,e)){
      if(t.net){g.hero.snared=2.37;g.tell('Сеть • рывок разорвёт её');}
      if(t.hook&&e&&g.hero.hp>0){
        const h=g.hero,a=angle(h,e),length=Math.min(4.42,dist(h,e)-e.r-.564);
        g.fx('ray',e,.426,{x2:h.x,z2:h.z,color:0xffc375});
        for(let step=0;step<length;step+=.143){
          const q=shift(h,a,Math.min(.143,length-step));
          if(!free(g.room,q,h.r))break;
          Object.assign(h,q);
        }
        g.tell('Багор • уходите с линии удара');
      }
    }
    g.fx('blast',t,.342,{size:t.r,shape:t.kind,arc:t.arc,inner:t.inner,a:t.a,width:t.width,color:col});
    if(t.kind==='circle'||t.kind==='ring'){
      g.fx('sparks',t,.536,{size:t.r,color:col,count:16});
      if(dist(g.hero,t)<t.r+4)g.shake=Math.max(g.shake,.115);
      g.emit('smash');
    }else g.emit('swing');
  }
  if(t.after==='arrows'||t.after==='spores'){
    const n=t.after==='spores'?5:10+e.phase*2;
    for(let i=0;i<n;i++)g.shoot(t,t.a+TAU*i/n,5.45,t.hit*.62,col,{enemy:true,life:2.7,r:.178,shape:'orb'});
  }else if(t.after==='drag'){
    g.mark('circle',e,{r:3.17,wait:.987,hit:t.hit*1.357,owner:e.id,style:'steel'});
  }else if(t.after==='pursuit'){
    g.mark('circle',g.hero,{wait:.926,r:2.275,hit:t.hit,owner:e.id});
  }else if(t.after==='wave'){
    g.mark('cone',e,{wait:.564,r:t.r+.76,a:t.a+Math.PI,arc:1.732,hit:t.hit*.731,style:t.style,owner:e.id});
  }else if(t.after==='roots'){
    for(let i=0;i<6;i++)g.mark('circle',shift(t,i*TAU/6,2.9),{r:1.319,wait:.758,hit:t.hit,style:'water',owner:e.id});
  }else if(t.after==='undertow'){
    g.mark('circle',t,{wait:1.244,r:t.inner+.337,hit:t.hit*.716,style:t.style,owner:e.id});
  }else if(t.after==='ring')g.mark('ring',t,{r:t.r+3.064,inner:t.r,wait:.723,hit:t.hit*.758,style:t.style,owner:e.id});
  if(e){
    e.cool=t.recovery/(1+.132*e.phase+(e.elite?.146:0));
    e.hitAnim=.283;
    e.cast=null;
  }
}
function advanceCharge(g,e,dt){
  const c=e.charge;
  const d=Math.min(c.left,c.speed*dt);
  const q=shift(e,c.a,d);
  c.left-=d;
  if(!free(g.room,q,e.r))c.left=0;
  else {e.x=q.x;e.z=q.z;}
  if(!c.done&&g.hero.departure)intercept(g,p=>dist(e,p)<e.r+p.r+.19);
  if(!c.done&&dist(e,g.hero)<e.r+g.hero.r+.19){
    c.done=true;
    g.hurt(c.hit,e,e);
  }
  c.marked-=d;
  if(c.marked<0){
    c.marked+=1.163;
    g.fx('sparks',e,.31,{color:0xff9d41,count:5,size:.66});
    if(c.trail)g.mark('circle',e,{r:.973,wait:.728,hit:e.hit*.71,style:'ember',owner:e.id});
  }
  if(c.left<=0){e.charge=null;e.stun=e.boss?.485:.291;}
}
export function brain(g,e,dt){
  const h=g.hero;
  const d=dist(e,h);
  e.speed=0;
  if(g.sky?.lock||e.type==='midnight'&&stopClock(g,e))return;
  if(e.champion&&g.duel?.guard||e.born>0||e.stun>0||e.freeze>0&&!e.boss&&!e.champion||e.dead)return;
  if(e.dormant){
    if(e.hp===e.maxHp&&d>7.763&&g.roomTime<14)return;
    e.dormant=false;
  }
  const pace=e.chill>0?e.boss||e.champion?.888:.73:1;
  dt*=pace;
  if(e.charge){advanceCharge(g,e,dt);return;}
  if(e.boss){
    if(e.type!=='midnight'&&!e.cast?.skiff&&e.phase<2&&e.hp<e.maxHp*(e.phase===0?.689:.346)){
      e.phase++;e.frenzy=1.391;e.cast=null;e.cool=1.46;
      if(e.type==='pilot'){
        // Each change of watch puts one skiff in danger. Once the flood
        // has started the peal protects the player but cannot stop the water.
        const beacon={x:h.x>=0?-4.81:4.81,z:e.phase===1?-2.22:2.22};
        const time=e.phase===1?4.06:3.74;
        e.frenzy=time+.11;
        prophecy(e,'ring',beacon,time,{surge:true,skiff:e.phase,r:31,inner:3.19,
          style:'water',hit:e.hit*1.825,recovery:1.04});
        wave(g,e.phase);
        g.tell('Девятый вал • спасите лодку в круге света');
        g.emit('roar');g.shake=.21;
        return;
      }
      wave(g,e.phase);
      g.mark('ring',e,{r:6.109,inner:1.995,hit:e.hit*.846,wait:1.461,style:['steel','water','ember','water'][g.room.act],owner:e.id});
      g.tell(e.phase===1?'Смотритель призывает свиту':'Последняя песнь • атаки ускорились');
      g.emit('roar');g.shake=.262;
      return;
    }
  }
  if(e.elite){
    e.eliteTimer-=dt;
    if(e.eliteTimer<=0){
      e.eliteTimer=e.elite==='burst'?3.866:5.19;
      if(e.elite==='anvil'){
        const a=angle(e,h);
        e.eliteTimer=4.374;
        // Step to either side of the hammer, or dodge across it.
        g.mark('lane',e,{r:15.82,width:1.163,a,hit:e.hit,wait:1.352,owner:e.id,style:'ember'});
      }
      if(e.elite==='spark'){
        e.eliteTimer=4.374;
        // The first outline snapshots the hero's old position. The second
        // covers the safe centre later. Killing the caster cancels both.
        g.mark('ring',h,{r:4.739,inner:1.77,hit:e.hit,wait:1.269,owner:e.id,style:'volt'});
        g.mark('circle',h,{r:1.767,hit:e.hit,wait:2.093,owner:e.id,style:'ember'});
      }
      if(e.elite==='burst')g.mark('circle',h,{r:1.62,hit:e.hit,wait:1.316,owner:e.id,style:'volt'});
      if(e.elite==='ward')e.ward=1.706;
      if(e.elite==='leech'&&dist(e,h)<4.957){
        g.mark('ring',e,{r:4.96,inner:1.7,hit:e.hit*.67,wait:1.12,owner:e.id,style:'water'});
      }
    }
  }
  if(e.cast){
    e.cast.left-=dt;
    if(e.cast.left<=0)strike(g,e.cast,e);
    return;
  }
  e.cool-=dt;
  const direct=angle(e,h);
  const sight=clearSight(g.room,e,h,.132);
  const reach=e.boss?Math.max(e.reach,9.8):e.type==='brute'&&e.cycle%3===1?6.131:e.reach;
  if(e.cool<=0&&d<reach&&(sight||e.type==='anchor'||e.type==='censer')){
    e.facing=direct;
    startAction(g,e,d);
    return;
  }
  if(e.stationary)return;
  let direction=g.flow.towards(e,h);
  let speed=e.move;
  if(e.ranged&&sight&&d<e.reach-.7){
    if(d<3.914)direction=direct+Math.PI;
    else {direction+=Math.PI*.5*(e.id%2===0?1:-1);speed*=.37;}
  }else if(sight&&d<Math.min(1.43,e.reach*.68))speed=0;
  else if(sight&&!e.boss)direction+=.163*Math.sin(e.id*5+g.time*.743);
  if(e.boss&&e.type!=='matron'&&d>2.99)speed*=1.19;
  if(e.hitAnim>0)speed*=.28;
  e.facing=direct;
  e.speed=Math.min(1,speed*.44);
  e.step+=dt*speed*3.24;
  e.x+=Math.sin(direction)*speed*dt;e.z+=Math.cos(direction)*speed*dt;
  constrain(g.room,e,e.r);
}
