import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dist,rng,wrap,RX,RZ,DX,DZ,TILT,UP,unit} from '../src/math.js';
import {Run} from '../src/game/run.js';
import {rollItem,skyGifts,uniques} from '../src/game/catalog.js';
import {nextRoutes,spireRoutes,free,makeRoom,walls} from '../src/game/rooms.js';
import {emptyBook,mergeBooks,pack,recordProgress,unpack} from '../src/game/storage.js';
import {midnightFloor,stopClock,plateRadius,starTime} from '../src/game/spire.js';
import {brain,strike,touches} from '../src/game/ai.js';
import {damage,pulseFields} from '../src/game/combat.js';
import {spawn,encounterTick} from '../src/game/encounters.js';
import {plateFrame} from '../src/art/stage.js';

const dt=1/60,roundTrip=g=>unpack(pack(emptyBook(),g)).game;
function gate(opts={}){
  const g=new Run({seed:114,...opts});
  g.begin();g.enter(nextRoutes(rng(17),11)[0]);
  g.foes=[];g.hero.bosses=3;g.hero.element='storm';g.time=187;
  g.finishRoom();return g;
}
function at(goal,opts){
  const g=gate(opts);g.gateway();g.cross('spire');
  const stage={hands:12,comets:12,twins:13,boss:15}[goal];
  g.enter(spireRoutes(rng(157),stage).find(r=>r.goal===goal));
  return g;
}
function fell(g,e){
  e.born=0;damage(g,e,1e6,{passive:true});
  assert.ok(e.dead);g.foes=g.foes.filter(f=>!f.dead);
}
function stop(g){
  const e=g.boss;
  damage(g,e,1e6,{passive:true});assert.equal(e.hp,midnightFloor(e));
  assert.ok(stopClock(g,e));return g.sky.lock;
}
function warp(h,p){h.x=p.x;h.z=p.z;}

test('the tower is available from legacy gates and can be previewed without changing the waterfront roll',()=>{
  for(const version of [5,6,10,11]){
    const file=JSON.parse(pack(emptyBook(),gate())),data=file.journey.data;
    file.version=file.journey.version=version;
    if(version===5){data.routes=[];delete data.baseTime;delete data.tide;}
    if(version<11){delete data.tape;delete data.sky;delete data.hero.reprises;}
    let {game:g,profile:p}=unpack(JSON.stringify(file));
    const state=g.random.state();
    assert.equal(g.hero.reprises,0);assert.equal(g.cross('spire'),false);
    const seen=new Map();
    for(const choice of [true,'spire',true,'spire']){
      g.gateway();assert.ok(g.cross(choice));recordProgress(p,g);
      const act=choice===true?3:4;
      assert.ok(g.routes.every(r=>r.act===act));
      if(seen.has(act))assert.deepEqual(g.routes,seen.get(act));
      else seen.set(act,g.routes);
      assert.equal(g.random.state(),state);
      g=roundTrip(g);assert.equal(g.modal,'map');g.modal='';
    }
    assert.equal(p.wins,1);assert.equal(p.best,187);assert.equal(p.returns,0);
    g.gateway();g.cross(false);recordProgress(p,g);
    assert.equal(g.modal,'win');assert.equal(p.wins,1);assert.deepEqual(p.medals,{pilgrim:{city:0}});
  }
});
test('all eight branches keep both doorways free, name their actual drop and reserve the last map for Midnight',()=>{
  const paths=new Set();
  for(let i=0;i<8;i++){
    const g=gate();g.gateway();g.cross('spire');const trail=[];
    for(let j=0;j<4;j++){
      const right=j<3?(i>>j)&1:0;
      assert.equal(g.routes.length,j===3?1:2);
      g.travel(right);const r=g.room;
      assert.equal(r.act,4);assert.equal(g.stage,13+j);assert.equal(r.goal==='boss',j===3);
      assert.equal(r.rewards.length,1+right);assert.equal(r.curse!=='none',!!right);
      assert.ok(free(r,g.hero,g.hero.r)&&free(r,r.exit,g.hero.r));
      assert.ok(!g.duel&&!g.tide&&!g.trial&&!g.pledged);
      if(g.sky.star)assert.ok(free(r,g.sky.star,g.hero.r));
      trail.push(r.goal);
      g.foes=[];g.finishRoom();
      const reward=skyGifts[r.goal],item=g.drops.find(d=>d.item.unique===reward)?.item;
      assert.equal(item.slot,uniques[reward].slot);assert.equal(item.tier,3);
      if(item.slot==='weapon')assert.equal(item.gear,g.weapon);
      assert.ok(g.discoveries.includes(reward));g.gateway();
    }
    assert.equal(g.modal,'win');paths.add(trail.join('/'));
  }
  assert.equal(paths.size,8);
  const random=rng(319);
  for(let n=0;n<450;n++)assert.ok(!Object.values(skyGifts).includes(rollItem(random,n,14,{tier:3}).unique));
});
test('tower, city and river medals survive a failed ascent and repeated profile merges',()=>{
  const p=emptyBook();
  for(const [vow,danger,saved] of [['pilgrim',0,2],['pilgrim',3,0],['mage',2,1]]){
    const g=at('boss',{vow,danger});recordProgress(p,g);
    g.sky.saved=saved;g.time=308+danger;g.hero.bosses=4;g.foes=[];g.finishRoom();g.gateway();
    recordProgress(p,g);recordProgress(p,g);
  }
  const failed=at('hands',{vow:'mage',danger:5});
  failed.hero.revives=0;failed.fall();recordProgress(p,failed);
  const other={...emptyBook(),wins:2,best:160,returns:1,bestReturn:385,boats:2,medals:{mage:{river:4}}};
  const result=mergeBooks(other,unpack(pack(p,null)).profile);
  assert.deepEqual(result.medals,{pilgrim:{city:3,spire:3},mage:{city:5,river:4,spire:2}});
  assert.equal(result.wins,4);assert.equal(result.summits,3);assert.equal(result.returns,1);
  assert.equal(result.saved,2);assert.equal(result.bestSummit,308);assert.equal(result.bestReturn,385);
  assert.equal(result.best,160);assert.deepEqual(mergeBooks(result,p),result);
});
test('the moving clock hand meets the lane at the end of the warning on both mirrored faces',()=>{
  for(const sign of [-1,1]){
    const g=at('hands');g.room.reflection=sign;g.sky.pulse=dt;
    encounterTick(g,dt);
    const m=g.marks.find(t=>t.hand);
    assert.ok(m.wait>1&&Math.abs(wrap(g.sky.turn-m.a))>.6);
    encounterTick(g,m.wait);
    assert.ok(Math.abs(wrap(g.sky.turn-m.a))<1e-6);
    assert.ok(touches({x:4*Math.sin(g.sky.turn),z:4*Math.cos(g.sky.turn),r:.3},m));
    const copy=roundTrip(g);assert.deepEqual(copy.sky,g.sky);
    copy.wave=2;copy.sky.pulse=0;copy.marks=[];encounterTick(copy,dt);
    assert.equal(copy.marks.filter(t=>t.hand).length,2);
  }
});
test('either death snaps a telegraphed tether and the 9 second timer cannot be reset by reloading',()=>{
  for(const side of [-1,1]){
    let g=at('twins');g.sky.pulse=0;encounterTick(g,dt);
    assert.equal(g.marks.filter(m=>m.tether).length,1);
    fell(g,g.foes.find(q=>q.twin===side));assert.ok(!g.marks.some(m=>m.tether));
    encounterTick(g,6);g=roundTrip(g);assert.equal(g.sky.twin.left,3);
    fell(g,g.foes.find(q=>q.twin));assert.equal(g.sky.twin,null);
    encounterTick(g,8);assert.equal(g.sky.next,2);assert.ok(!g.foes.some(q=>q.twin));
    assert.equal(g.hero.xp,0);assert.equal(g.drops.length,0);
  }
});
test('a meteor killing a twin during the warning cancels just the tether in that tick',()=>{
  for(const tail of [false,true])for(const order of ['first','middle','last']){
    const g=at('twins'),victim=g.foes.find(q=>q.twin===1);
    victim.born=0;victim.hp=1;
    const link=()=>{g.sky.pulse=0;encounterTick(g,dt);};
    const pending=()=>{
      g.mark('circle',g.hero,{r:1,wait:1,hit:7});
      return g.marks.at(-1);
    };
    if(order==='first')link();
    const a=pending();
    if(order==='middle')link();
    const b=pending();
    if(order==='last')link();
    assert.equal(g.marks.filter(m=>m.tether).length,1);
    g.mark('circle',victim,{r:1,wait:dt,friendly:'ember'});
    const c=tail&&pending();
    pulseFields(g,dt);
    assert.ok(victim.dead);
    assert.deepEqual(g.marks,tail?[a,b,c]:[a,b]);
    for(const m of g.marks)assert.equal(m.left,1-dt);
    assert.equal(g.fields.filter(f=>f.kind==='fire').length,1);
  }
});
test('the same twin may rise twice with less health and never becomes an infinite source of loot',()=>{
  let g=at('twins');
  for(const fraction of [1,.367,.228]){
    const e=g.foes.find(q=>q.twin===1);
    assert.equal(e.hp,Math.round(e.maxHp*fraction));fell(g,e);
    g=roundTrip(g);encounterTick(g,9.01);
    assert.equal(g.drops.length+g.hero.xp+g.orbs.length,0);
  }
  assert.ok(!g.sky.twin&&!g.foes.some(q=>q.twin===1));assert.equal(g.sky.rebirths,2);
  fell(g,g.foes.find(q=>q.twin));assert.equal(g.sky.next,2);
});
test('missed stars stay reachable after three returns, with no cumulative waves on a miss',()=>{
  const g=at('comets'),count=g.foes.length;
  for(let i=0;i<5;i++)encounterTick(g,starTime+3.31);
  assert.equal(g.sky.missed,3);assert.equal(g.sky.next,0);assert.equal(g.foes.length,count);
  assert.equal(g.marks.filter(t=>t.kind==='ring').length,3);
  const r=roundTrip(g);
  for(let i=0;i<3;i++){
    warp(r.hero,r.sky.star);encounterTick(r,starTime+.01);assert.equal(r.sky.next,i+1);
  }
  assert.equal(r.sky.star,null);assert.equal(r.wave,2);
  r.foes=[];encounterTick(r,dt);assert.ok(r.clear);assert.ok(r.discoveries.includes('falling'));
});
test('a recorded path can catch a falling star while its owner fights elsewhere',()=>{
  const g=at('comets');g.foes=[];g.room.curse='none';
  warp(g.hero,g.sky.star);
  for(let i=0;i<79;i++)g.step(dt);
  const star=g.sky.star;
  for(let i=0;i<79;i++)g.step(dt,{mx:1});
  assert.ok(dist(g.hero,star)>4.5);g.step(dt,{echo:true});
  for(let i=0;i<41;i++)g.step(dt);
  assert.ok(g.tape.actor);assert.equal(g.sky.next,1);assert.ok(dist(g.hero,star)>4.5);
});

test('overkill cannot skip either clock stop, even from a stunned or charging boss',()=>{
  const g=at('boss'),e=g.boss;
  e.stun=8;e.charge={a:1,left:4,speed:1};
  for(let i=1;i<=2;i++){
    g.hero.charges=0;
    damage(g,e,1e7,{passive:true});
    assert.equal(e.hp,Math.floor(e.maxHp*(i===1?.689:.346)));
    assert.equal(damage(g,e,1e7,{passive:true}),0);brain(g,e,dt);
    assert.equal(e.phase,i);assert.ok(g.sky.lock&&!e.charge&&!e.stun);
    assert.equal(g.hero.charges,2);
    assert.equal(damage(g,e,1e7,{passive:true}),0);
    warp(g.hero,g.sky.lock.sun);encounterTick(g,13);
    assert.equal(g.sky.lock,null);assert.ok(!e.dead);
  }
  fell(g,e);assert.equal(g.hero.bosses,4);
});
test('the stopped court cancels active threats and restarts with a visible recovery',()=>{
  const g=at('boss'),a=spawn(g,'swift',{x:-4,z:0},{ready:true});
  a.charge={left:5,speed:8,a:1};a.cool=0;
  const b=spawn(g,'astrologer',{x:3,z:2},{ready:true});
  b.cast={kind:'circle',x:1,z:1,r:3,wait:1,left:.001};
  g.mark('lane',a,{a:1,r:4,width:.4,wait:1,hit:37});
  g.shoot(b,0,4,29,0xffbb66,{life:2,r:.2,enemy:true});
  g.hero.invul=0;const hp=g.hero.hp;
  const lock=stop(g);
  assert.ok(!b.cast&&!a.charge&&!g.marks.length&&!g.projectiles.length);
  warp(g.hero,lock.sun);
  for(let i=0;i<130;i++)g.step(dt);
  assert.equal(a.x,-4);assert.equal(b.x,3);assert.ok(b.cool>=1&&a.cool>=1);
  assert.equal(g.hero.hp,hp);assert.ok(lock.solar);
  const copy=roundTrip(g);
  for(let i=0;i<540&&copy.sky.lock;i++)copy.step(dt);
  assert.equal(copy.sky.lock,null);assert.equal(copy.sky.saved,0);assert.equal(copy.hero.hp,hp);
  assert.equal(copy.foes.length,6);assert.ok(!copy.boss.cast);
});
test('ignoring both plates deals one survivable hit, aid grants more time, neither outcome locks progression',()=>{
  for(const assist of [true,false]){
    const g=at('boss',{assist}),h=g.hero,p=stop(g);
    assert.equal(p.duration,assist?11.8:9.65);
    h.invul=0;const hp=h.hp;
    encounterTick(g,13);assert.ok(h.hp<hp&&h.hp>0);
    const left=h.hp;encounterTick(g,.1);
    assert.equal(h.hp,left);assert.equal(g.sky.saved,0);assert.equal(g.sky.lock,null);
  }
});
test('a late imprint survives a real save mid-playback and rewards both seals only once',()=>{
  let g=at('boss');
  for(let i=1;i<=2;i++){
    g.foes=[g.boss];
    const p=stop(g),h=g.hero;
    for(let j=0;j<57;j++)g.step(dt);
    warp(h,p.moon);g.step(dt,{echo:true});assert.ok(p.imprinted&&!p.lunar);
    const u=unit(p.sun.x-h.x,p.sun.z-h.z);
    for(let j=0;j<188&&g.sky.lock;j++){
      g.step(dt,{mx:u.x,mz:u.z,roll:j===0||j===15});
      if(j===19){
        g=roundTrip(g);g.hero.techCd=g.hero.spellCd=9;
        assert.ok(g.sky.lock.imprinted);assert.ok(g.tape.actor);
      }
      if(!g.sky.lock)break;
    }
    assert.equal(g.sky.lock,null);assert.equal(g.sky.saved,i);
    assert.ok(g.boss.stun>1.7);assert.equal(g.hero.techCd+g.hero.spellCd,0);
    g=roundTrip(g);g.step(dt);assert.equal(g.sky.saved,i);assert.equal(g.boss.phase,i);
  }
});
test('a premature echo winds back quickly enough to try the moon again',()=>{
  const g=at('boss'),p=stop(g);
  for(let i=0;i<57;i++)g.step(dt);
  g.step(dt,{echo:true});assert.equal(p.imprinted,false);assert.ok(g.tape.cool<=.62);
  for(let i=0;i<46;i++)g.step(dt);
  warp(g.hero,p.moon);g.step(dt,{echo:true});
  assert.ok(p.imprinted||p.lunar);assert.equal(g.hero.reprises,2);
  assert.ok(g.tape.cool>11);
});
test('a returning blade reverses once, but a bell can send it home early',()=>{
  for(const ring of [true,false]){
    const g=at('boss');g.boss.stun=5;
    strike(g,{shot:'fan',a:0,arc:.3,count:3,style:'volt',x:0,z:-3,hit:7,velocity:4,reverse:true});
    assert.equal(g.projectiles.length,3);
    const q=g.projectiles[1];assert.equal(q.shape,'sickle');
    if(ring){g.peal({x:0,z:0});assert.equal(q.enemy,false);}
    for(let i=0;i<73;i++)g.step(dt);
    assert.ok(Math.abs(wrap(q.a-Math.PI))<.001);assert.equal(q.enemy,!ring);
    if(!ring)assert.ok(!('reverse' in q));
    assert.equal(roundTrip(g).projectiles.length,g.projectiles.length);
  }
});
test('at every wall the plate camera keeps the hero and both luminous circles inside the usable frame',()=>{
  const room=makeRoom(spireRoutes(rng(37),15)[0]),b=walls(room,.336);
  for(const aspect of [1,4/3,16/10,16/9,21/9]){
    for(const x of [b.left,0,b.right])for(const z of [b.back,0,b.front]){
      const g=at('boss');warp(g.hero,{x,z});const p=stop(g);
      const f=plateFrame(g.hero,aspect),height=Math.max(12.64,19.71/aspect)/f.zoom;
      for(const [pt,r] of [[g.hero,.34],[p.moon,plateRadius],[p.sun,plateRadius]]){
        const dx=pt.x-f.x,dz=pt.z-f.z,u=dx*RX+dz*RZ,v=(dx*DX+dz*DZ)*TILT+UP*1.846;
        assert.ok((Math.abs(u)+r)/(height*aspect)<.48);
        assert.ok((v+r*TILT)/height<.39&&(v-r*TILT)/height>-.4);
      }
    }
  }
});
test('damaged or crossed district data cannot open a phantom summit',()=>{
  const g=at('boss');stop(g);
  for(const mutate of [
    j=>j.sky.lock.left=42,j=>j.sky.lock.sun.x=null,j=>j.sky.lock.lunar='yes',
    j=>j.sky.saved=1,j=>j.foes[0].hp--,j=>j.foes[0].phase=0,
    j=>j.room.rewards=['river'],j=>j.room.act=3,j=>j.sky=null
  ]){
    const broken=JSON.parse(pack(emptyBook(),g));mutate(broken.journey.data);
    assert.throws(()=>unpack(JSON.stringify(broken)));
  }
  const file=JSON.parse(pack(emptyBook(),at('comets')));
  file.journey.data.sky.star=null;
  assert.throws(()=>unpack(JSON.stringify(file)));
});
