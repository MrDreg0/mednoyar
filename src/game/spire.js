import {angle,dist,shift,TAU,screenVector,RX,RZ} from '../math.js';
import {safePoint} from './rooms.js';
import {gain,shield} from './combat.js';
import {echoPose,echoTint} from './echo.js';

export const plateRadius=2.05,catchRadius=2.21,starTime=3.17;
export const isTwilight=e=>e.type==='midnight'&&e.phase<2;
export const midnightFloor=e=>isTwilight(e)?Math.floor(e.maxHp*(e.phase===0?.689:.346)):0;
export function prepareSky(g){
  const r=g.room;
  if(r.act!==4){g.sky=null;return;}
  const s=g.sky={turn:-.892,pulse:2.08,next:0,missed:0,rebirths:0,twin:null,star:null,lock:null,saved:0};
  if(r.goal==='comets')s.star=landing(g);
}
function landing(g){
  const s=g.sky;
  const [x,z]=[[-5.06,1.48],[4.734,-.97],[.14,-5.42]][s.next];
  return {...safePoint(g.room,{x,z:z*g.room.reflection},1.37),left:starTime};
}
export function skyTarget(g){
  const s=g.sky;
  if(!s||g.clear)return null;
  const p=s.lock;
  if(p)return !p.lunar&&!p.imprinted?p.moon:p.sun;
  if(s.star)return s.star;
  if(s.twin)return g.foes.find(e=>e.twin&&!e.dead)||null;
  return null;
}
// Damage stops on the two minute marks. Clear old dangers before asking
// the player to read two plates. The ordinary city ending is already safe.
export function stopClock(g,e){
  if(!g.sky||g.sky.lock||!isTwilight(e)||e.hp>midnightFloor(e))return false;
  e.phase++;e.cool=1.777;e.stun=0;e.frenzy=0;e.cast=null;e.charge=null;
  e.speed=0;e.x=0;e.z=0;e.facing=angle(e,g.hero);
  // Halt the court as well. A half-finished charge must not strike on
  // the first frame after the plates release.
  for(const q of g.foes){
    q.speed=0;q.cast=null;q.charge=null;q.knockX=q.knockZ=0;
    q.cool=Math.max(1.074,q.cool||0);
  }
  // The camera has a fixed bearing. Keep the plates on opposite sides
  // of the screen, regardless of which side the player approached from.
  const u=(g.hero.x*RX+g.hero.z*RZ<0?-1:1)*5.929,v=e.phase===1?1.416:-1.746;
  const duration=(g.assist?11.8:9.65)-(e.phase-1)*.74;
  g.sky.lock={left:duration,duration,moon:screenVector(u,v),sun:screenVector(-u,-v),lunar:false,solar:false,imprinted:false};
  g.marks=g.marks.filter(m=>m.friendly);
  g.projectiles=g.projectiles.filter(p=>!p.enemy);
  if(g.tape){g.tape.cool=0;g.tape.actor=null;}
  g.hero.charges=2;
  g.emit('lock');g.tell('Две печати • войдите в луну и нажмите U');
  g.fx('peal',e,.68,{size:8,color:0xfdc46e});
  g.saveSoon();
  return true;
}
function unlock(g,dt,wave){
  const s=g.sky,p=s.lock,h=g.hero,e=g.boss;
  if(!p||!e)return;
  const ghost=g.tape?.actor,body=dist(h,p.moon)<plateRadius;
  p.left-=dt;
  if(!p.lunar&&ghost&&dist(echoPose(ghost),p.moon)<plateRadius){
    p.lunar=true;g.emit('moon');gain(g,14);
    g.fx('peal',p.moon,.54,{color:echoTint,size:3.66});
  }
  if(!p.solar&&dist(h,p.sun)<plateRadius){
    p.solar=true;g.emit('sun');shield(g,.158*g.stats.maxHp,6);
    g.fx('peal',p.sun,.54,{color:0xffc663,size:3.66});
  }
  if(!p.lunar){
    // A late cast is still valid when its path crossed the blue plate
    // before the player pressed U. A missed cast recharges during the lock.
    p.imprinted=!!ghost&&ghost.frames.some(f=>f[0]>=ghost.at&&Math.hypot(f[1]-p.moon.x,f[2]-p.moon.z)<plateRadius);
    if(!p.imprinted&&g.tape&&g.tape.cool>0)g.tape.cool=Math.min(g.tape.cool,.62);
    if(body&&g.tape?.cool===0&&!p.imprinted)g.hero.snared=0;
  }
  const both=p.solar&&p.lunar;
  if(!both&&p.left>0)return;
  s.lock=null;s.pulse=2.317;e.cycle=0;
  if(both){
    s.saved++;e.stun=1.836;h.spellCd=h.techCd=0;
    g.fx('lightning',p.moon,.73,{x2:p.sun.x,z2:p.sun.z,up:1.5,color:0x8ef5ff});
    g.fx('burst',e,.81,{size:4.038,color:0xffcc73,count:30});
    g.emit('unlatch');
    g.tell('Минута возвращена • '+s.saved+' из 2 • Q и приём готовы');
  }else{
    // Lighting just the sun is a fully valid, low-input way through.
    g.fx('peal',e,.73,{size:13.84,color:p.solar?0xffc770:0xe17d95});
    g.emit('roar');e.frenzy=1.154;
    if(!p.solar)g.hurt(e.hit*1.521,e,e);
    g.tell(p.solar?'Солнце укрыло вас • отбейте налёт':'Бьёт полночь • стрелки снова идут');
  }
  wave(g,e.phase);g.saveSoon();
}
function sweep(g,dt){
  const s=g.sky,boss=g.boss;
  const sign=g.room.reflection,phase=boss?.phase||0;
  const cadence=boss?2.68-phase*.235:2.16-.137*g.wave;
  const speed=sign*(boss?.624+phase*.095:.752);
  s.turn+=dt*speed;
  if((s.pulse-=dt)>0)return;
  s.pulse=cadence;g.emit('ratchet');
  const wait=1.073,a=s.turn+wait*speed;
  const hit=(boss?boss.hit*.817:38*(1+.136*g.danger)*(g.assist?.64:1));
  g.mark('lane',g.room.centre,{r:10.172,width:.664,hit,a,wait,style:'steel',hand:true});
  if(phase===2||!boss&&g.wave===2)
    g.mark('lane',g.room.centre,{r:6.789,width:.569,hit,a:a+Math.PI,wait,style:'steel',hand:true});
}
export function fellTwin(g,e){
  const s=g.sky;
  g.fx('death',e,.54,{size:e.scale,color:echoTint,count:20,unit:e.id});
  g.emit('kill');
  g.marks=g.marks.filter(m=>!m.tether);
  g.hero.kills++;g.counts.kills++;g.bestiary[e.type]=(g.bestiary[e.type]||0)+1;
  if(!g.foes.some(q=>q.twin&&!q.dead)){
    s.twin=null;s.next=2;
    g.fx('peal',e,.69,{color:0xffd883,size:6});
    g.tell('Оба близнеца повержены');g.emit('bell');
    return;
  }
  s.next=1;
  if(s.rebirths<2){
    s.twin={x:e.x,z:e.z,side:e.twin,left:9};
    g.tell('Разорвите связь • 9 с на второго близнеца');
  }
}
function catchStar(g,dt,wave){
  const s=g.sky,p=s.star;
  if(!p)return false;
  p.left-=dt;
  if(p.left>0)return true;
  const ghost=g.tape?.actor;
  const held=dist(g.hero,p)<catchRadius;
  if(held||ghost&&dist(echoPose(ghost),p)<catchRadius){
    s.next++;gain(g,13);shield(g,g.stats.maxHp*.091,5);
    g.fx('peal',p,.652,{size:4.74,color:echoTint});
    g.emit('star');g.tell((held?'Звезда поймана':'Эхо поймало звезду')+' • '+s.next+' из 3');
    s.star=s.next<3?landing(g):null;
    if(s.star)wave(g,++g.wave);
    g.saveSoon();return !!s.star;
  }
  if(p.left<-3.3&&s.missed<3){
    s.missed++;p.left=starTime;
    g.mark('ring',p,{inner:catchRadius,r:5.58,hit:44,style:'volt',wait:1.37});
    g.tell('Звезда вернётся • встаньте в голубой круг');
  }
  p.left=Math.max(-3.31,p.left);
  return true;
}
export function skyTick(g,dt,wave,spawnTwin){
  const s=g.sky;
  if(!s)return false;
  const goal=g.room.goal;
  if(goal==='hands'||goal==='boss'){
    if(s.lock){unlock(g,dt,wave);return true;}
    if(goal==='hands'||g.boss)sweep(g,dt);
  }
  if(goal==='twins'&&!s.next&&(s.pulse-=dt)<=0){
    s.pulse=3.076;
    const [l,r]=g.foes.filter(e=>e.twin&&!e.dead);
    if(l&&r){
      const a=angle(l,r),span=dist(l,r);
      // Snapshot the cord, then give the player a full beat to leave it.
      // Defeating either twin cuts the line, even during the wind-up.
      g.mark('lane',shift(l,a,-2.389),{a,width:.868,r:span+4.778,hit:l.hit*1.157,style:'volt',wait:1.279,tether:true});
      g.emit('rift');
    }
  }
  if(goal==='twins'&&s.twin){
    if((s.twin.left-=dt)<=0){
      const p=s.twin;
      s.rebirths++;s.twin=null;s.next=0;
      spawnTwin(g,p.side,p);
      g.tell(s.rebirths===2?'Последнее отражение • связь иссякла':'Близнец вернулся ослабленным');
    }
    return true;
  }
  if(goal==='comets')return catchStar(g,dt,wave);
  return false;
}
// The Spire's warden folds her wings to strike and opens them to send
// returning blades. The sweep keeps running independently between actions.
export function midnightCall(g,e,d,n,prophecy){
  const phase=e.phase,hero=g.hero;
  const action=['wings','claw','sickle','orbit','claw','flight'][n%6];
  if(action==='wings'){
    prophecy(e,'cone',e,1.11-phase*.065,{style:'volt',r:9.4,arc:.849,shot:'fan',count:5+phase*2,
      velocity:7.66,recovery:.87,reverse:true,hit:e.hit*.765});
  }else if(action==='claw'){
    const p=d>4.2?safePoint(g.room,shift(hero,e.facing,1.694),e.r+.1):e;
    prophecy(e,'circle',p,1.04,{r:3.417,style:'steel',warp:true,after:phase?'ring':null,recovery:.67});
  }else if(action==='sickle'){
    const a=e.facing;
    for(const side of [-1,1]){
      const p=shift(e,a+Math.PI*.5,3.797*side);
      g.mark('lane',p,{a,r:15,width:1.423,hit:e.hit,wait:1.597,owner:e.id,style:'volt'});
    }
    prophecy(e,'lane',e,1.056,{r:14.288,width:1.143,style:'steel',recovery:1.086});
  }else if(action==='orbit'){
    for(let i=0;i<6+phase;i++){
      const p=shift(hero,i*TAU/(6+phase),4.07);
      g.mark('circle',p,{r:1.789,hit:e.hit*.868,wait:1.4+i*.115,style:'volt',owner:e.id});
    }
    prophecy(e,'circle',hero,1.244,{r:2.449,style:'steel',recovery:1.116});
  }else{
    prophecy(e,'lane',e,.93,{r:Math.min(12.3,d+3.38),charge:true,width:.966,style:'volt',trail:true,recovery:.733});
  }
}
export function spireCall(g,e,d,prophecy){
  const n=e.cycle++;
  if(e.type==='armiger'){
    if(n%2===0&&d>2.126)prophecy(e,'lane',e,.884,{r:Math.min(d+1.89,8.747),width:.578,charge:true,recovery:.922,style:'steel'});
    else{
      prophecy(e,'lane',e,.741,{r:6.833,width:.678,style:'steel',recovery:1.356});
      if(e.elite)for(const s of [-1,1])g.mark('lane',e,{a:e.facing+s*.624,r:7.043,width:.579,hit:e.hit*.809,owner:e.id,style:'volt',wait:1.289});
    }
  }else if(e.type==='astrologer'){
    if(n%3===2){
      const q=safePoint(g.room,shift(g.hero,e.facing+1.644,4.31),e.r+.1);
      prophecy(e,'circle',q,1.147,{r:2.291,warp:true,style:'volt',recovery:.816});
    }else{
      prophecy(e,'cone',e,1.036,{r:10.7,arc:.523,style:'volt',shot:'fan',count:3,velocity:6.619,reverse:true,recovery:1.828});
    }
  }else{
    prophecy(e,'lane',e,.673,{r:Math.min(7.72,d+2.236),width:.417,charge:true,recovery:1.291,style:'steel'});
    if(n%2===0)g.mark('lane',shift(e,e.facing,Math.min(7.72,d+2.236)),{r:6.981,a:e.facing+Math.PI,width:.398,wait:1.684,style:'volt',owner:e.id,hit:e.hit*.701});
  }
}
