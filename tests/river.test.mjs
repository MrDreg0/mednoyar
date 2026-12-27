import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dist,rng} from '../src/math.js';
import {Run} from '../src/game/run.js';
import {rollItem,riverGifts,uniques} from '../src/game/catalog.js';
import {crossingStage,finalStage,nextRoutes,free,stageCount} from '../src/game/rooms.js';
import {emptyBook,mergeBooks,pack,recordProgress,unpack} from '../src/game/storage.js';
import {ferryReach,lampReach,riverTarget,riverTick,skiffAt} from '../src/game/river.js';
import {brain,strike,touches} from '../src/game/ai.js';
import {spawn} from '../src/game/encounters.js';
import {pulseFields} from '../src/game/combat.js';
import {drive} from './driver.mjs';

const step=1/60;
function gate(){
  const g=new Run({seed:114});
  g.begin();g.enter(nextRoutes(rng(17),11)[0]);
  g.foes=[];g.hero.bosses=3;g.hero.element='storm';g.time=187;
  g.finishRoom();return g;
}
function at(goal){
  const g=gate();g.gateway();g.cross(true);
  const stage={lights:12,brine:12,ferry:13,boss:15}[goal];
  g.enter(nextRoutes(rng(157),stage).find(r=>r.goal===goal));
  return g;
}
test('a closed 1.4 gate with no offers can still lead to either ending',()=>{
  const g=gate(),file=JSON.parse(pack(emptyBook(),g)),v=file.journey.data;
  file.version=file.journey.version=5;v.routes=[];
  delete v.baseTime;delete v.tide;delete v.hero.wind;
  for(const proceed of [true,false]){
    const {game:r,profile}=unpack(JSON.stringify(file));
    assert.equal(r.cross(true),false);
    r.gateway();assert.equal(r.modal,'crossing');
    assert.ok(r.cross(proceed));recordProgress(profile,r);
    assert.equal(r.cross(proceed),false);
    assert.equal(profile.wins,1);assert.equal(profile.best,187);
    assert.equal(profile.returns,0);assert.equal(profile.voices,3);
    if(!proceed){assert.equal(r.modal,'win');assert.equal(r.drops.length,0);continue;}
    assert.equal(r.modal,'map');assert.equal(r.routes.length,2);
    r.travel(1);assert.equal(r.room.goal,'brine');assert.equal(r.stage,13);
  }
});
test('returning to the gate, reloading and losing in the fourth district never retract or duplicate a win',()=>{
  const g=gate(),p=emptyBook();
  g.gateway();g.cross(true);recordProgress(p,g);g.modal='';g.time+=30;
  g.gateway();g.cross(true);recordProgress(p,g);g.travel(0);
  const {game:r,profile}=unpack(pack(p,g));
  r.hero.revives=0;r.fall();recordProgress(profile,r);
  assert.equal(r.modal,'lost');assert.equal(profile.wins,1);
  assert.equal(profile.returns,0);assert.equal(profile.best,187);assert.equal(profile.maxDanger,1);
});
test('the second record is independent of the first and can be merged repeatedly',()=>{
  const g=at('boss'),p=emptyBook();
  recordProgress(p,g);g.hero.bosses=4;g.foes=[];g.time=290;g.finishRoom();g.gateway();
  recordProgress(p,g);recordProgress(p,g);
  assert.equal(p.voices,3);assert.equal(p.wins,1);assert.equal(p.returns,1);
  assert.equal(p.best,187);assert.equal(p.bestReturn,290);assert.ok(p.found.includes('wheel'));
  const file=pack(p,g),other={...emptyBook(),wins:2,best:175};
  const merged=mergeBooks(other,unpack(file).profile);
  assert.equal(unpack(file).game,null);assert.equal(merged.bestReturn,290);assert.equal(merged.best,175);
  assert.deepEqual(mergeBooks(merged,p),merged);
});
test('all eight river paths are viable and maintain a reward for accepting danger',()=>{
  const paths=new Set();
  for(let i=0;i<8;i++){
    const g=gate();g.gateway();g.cross(true);
    const trail=[];
    for(let j=0;j<4;j++){
      const danger=j<3?(i>>j)&1:0;
      assert.equal(g.routes.length,j===3?1:2);
      g.travel(danger);
      assert.equal(g.stage,13+j);assert.equal(g.room.act,3);assert.equal(stageCount(g.stage),17);
      assert.equal(g.room.curse!=='none',!!danger);assert.equal(g.room.rewards.length,1+danger);
      assert.equal(g.room.ordeal,undefined);
      assert.ok(free(g.room,g.hero,g.hero.r));
      assert.ok(free(g.room,g.room.exit,g.hero.r));
      trail.push(g.room.goal);
      g.foes=[];g.finishRoom();
      const gift=riverGifts[g.room.goal];
      assert.ok(g.discoveries.includes(gift));
      const item=g.drops.find(d=>d.item.unique===gift).item;
      assert.equal(item.slot,uniques[gift].slot);
      if(item.slot==='weapon')assert.equal(item.gear,g.weapon);
      g.gateway();
    }
    assert.equal(g.modal,'win');assert.equal(g.stage,finalStage);
    assert.equal(g.routes.length,0);paths.add(trail.join('/'));
  }
  assert.equal(paths.size,8);assert.equal(stageCount(crossingStage),13);
});
test('no waterfront gift is a random drop in the original districts',()=>{
  const random=rng(909);
  for(let i=0;i<320;i++){
    const item=rollItem(random,i,3,{tier:3});
    assert.ok(!Object.values(riverGifts).includes(item.unique));
  }
});
test('lamp charge pauses out of range, fires its own shot and admits one wave per completed lamp',()=>{
  const g=at('lights'),lamp=g.tide.lanterns[0],waves=[];
  const tick=()=>riverTick(g,step,(_,n)=>waves.push(n));
  g.foes=[];Object.assign(g.hero,{x:lamp.x,z:lamp.z});
  for(let i=0;i<78;i++)assert.ok(tick());
  const first=lamp.charge;
  assert.ok(first>0&&first<1);g.hero.x+=lampReach+.1;
  for(let i=0;i<60;i++)tick();
  assert.equal(first,lamp.charge);assert.deepEqual(waves,[]);
  g.hero.x=lamp.x;
  const target=spawn(g,'brute',{x:lamp.x+1.3,z:lamp.z},{ready:true});
  for(let i=0;i<220;i++)tick();
  assert.equal(lamp.charge,1);assert.ok(target.hp<target.maxHp);assert.deepEqual(waves,[1]);
  for(const n of [1,2]){
    const a=riverTarget(g);assert.ok(a&&a!==lamp);
    g.hero.x=a.x;g.hero.z=a.z;
    for(let i=0;i<190;i++)tick();
    assert.equal(g.tide.next,n+1);
  }
  assert.equal(tick(),false);assert.equal(riverTarget(g),null);assert.deepEqual(waves,[1,2,3]);
});
test('a skiff waits for the escort, moves along a clear course and saves at the same position',()=>{
  let g=at('ferry');
  const waves=[],tick=()=>riverTick(g,step,(_,n)=>waves.push(n));
  const a=riverTarget(g);
  g.hero.x=a.x+ferryReach+.1;g.hero.z=a.z;
  for(let i=0;i<130;i++)assert.ok(tick());
  assert.equal(a.progress,0);
  for(let i=0;i<1420;i++){
    const b=g.tide.boat;
    assert.ok(free(g.room,b,g.hero.r));assert.ok(dist(skiffAt(g.room,b.progress),b)<1e-8);
    g.hero.x=b.x;g.hero.z=b.z;tick();
    if(i===508){g=unpack(pack(emptyBook(),g)).game;assert.deepEqual(g.tide.boat,b);}
  }
  assert.equal(g.tide.boat.progress,1);assert.equal(tick(),false);assert.equal(riverTarget(g),null);
  assert.deepEqual(waves,[1,2,3,4]);
});
test('the moving rip current pulls, respects a roll and warns before the splash',()=>{
  const g=at('brine'),q=g.tide.eddies[0];
  g.hero.x=q.x+1;g.hero.z=q.z;
  const start=g.hero.x;
  riverTick(g,step);
  assert.ok(g.hero.x<start);g.hero.dash=.1;
  const after=g.hero.x;
  g.tide.pulse=0;riverTick(g,step);
  assert.equal(g.hero.x,after);assert.equal(g.marks.length,2);
  assert.ok(g.marks.every(m=>m.style==='water'&&m.wait>1));
  const p=g.marks[0].z;
  riverTick(g,step);assert.notEqual(q.z,p);assert.equal(g.marks[0].z,p);
});


test('the Pilot warns before a hook and only tows a hero who stayed in its lane',()=>{
  for(const dodge of [false,true]){
    const g=at('boss'),e=g.boss,h=g.hero;
    h.x=e.x-6;h.z=e.z;h.invul=0;e.cool=0;e.cycle=0;
    brain(g,e,step);const call=e.cast;
    assert.ok(call.hook&&call.wait>1);
    if(dodge)h.z+=3;
    const start=dist(h,e),hp=h.hp;
    assert.equal(touches(h,call),!dodge);
    strike(g,call,e);
    assert.equal(h.hp<hp,!dodge);assert.equal(dist(h,e)<start,!dodge);assert.ok(free(g.room,h,h.r));
    assert.ok(g.marks.some(m=>m.kind==='circle'&&m.wait>.9));
  }
});
test('each sluice broadside leaves a safe passage on the playable floor',()=>{
  const g=at('boss'),e=g.boss,h=g.hero;
  for(const phase of [0,1,2]){
    g.marks=[];h.x=1.36;h.z=e.z+2;e.phase=phase;e.cool=0;e.cast=null;e.cycle=1;
    brain(g,e,step);const lanes=g.marks.filter(m=>m.kind==='lane');
    assert.ok(lanes.length>=8);assert.ok(lanes.every(m=>m.wait>1.8));
    const safe={x:h.x-(phase===2?2.63:0),z:0,r:h.r};
    assert.ok(free(g.room,safe,h.r));assert.ok(lanes.every(m=>!touches(safe,m)));
    assert.ok(lanes.some(m=>touches({...safe,x:safe.x+2.63},m)));
  }
});
test('a major peal cannot interrupt a rescue. Sheltered boats answer a distant peal after reload',()=>{
  let g=at('boss');const p=emptyBook();recordProgress(p,g);
  for(const phase of [1,2]){
    const boss=g.boss;boss.hp=boss.maxHp*(phase===1?.65:.32);
    brain(g,boss,step);
    const t=riverTarget(g);
    assert.ok(t.surge&&t.skiff===phase&&t.wait>=3.6);
    assert.ok(free(g.room,t,g.hero.r));
    g.peal(boss,.1);
    assert.equal(boss.cast,t);
    g=unpack(pack(p,g)).game;
    const e=g.boss,call=e.cast,h=g.hero;
    assert.equal(call.skiff,phase);h.x=call.x;h.z=call.z;h.invul=0;h.shield=0;
    assert.equal(touches(h,call),false);
    const hp=h.hp;
    strike(g,call,e);
    assert.equal(hp,h.hp);assert.ok(h.shield>0);assert.equal(g.tide.convoy.length,phase);
    assert.equal(riverTarget(g),null);
  }
  const r=unpack(pack(p,g)).game;
  r.foes=[r.boss];r.boss.frenzy=0;
  r.hero.x=-8;r.hero.z=0;r.hero.resonance=100;
  const hp=r.boss.hp;
  r.step(step,{ring:true});
  assert.ok(r.boss.hp<hp);assert.equal(r.effects.filter(f=>f.kind==='ray').length,2);
  r.foes=[];r.finishRoom();r.gateway();recordProgress(p,r);
  assert.equal(p.boats,2);assert.equal(mergeBooks(p,emptyBook()).boats,2);
});
test('missing the light costs the skiff even if a roll protects the hero',()=>{
  const g=at('boss'),e=g.boss,h=g.hero;
  e.hp=e.maxHp*.59;brain(g,e,step);const t=e.cast;
  assert.ok(t.skiff);assert.ok(touches(h,t));
  const n=g.foes.length,hp=h.hp;h.invul=0;h.dash=.08;
  strike(g,t,e);
  assert.equal(h.hp,hp);assert.equal(g.tide.convoy.length,0);assert.equal(g.foes.length,n+1);
  assert.equal(g.foes.at(-1).type,'boatman');
});
function remembered(memory){
  const g=new Run({seed:52,memory});g.begin();g.hero.element='ember';g.statRefresh();
  assert.equal(g.stats.traits[memory],true);
  return g;
}
test('the Wick heals and shields the wearer only within the pool left by Q',()=>{
  const g=remembered('wick'),h=g.hero;
  h.hp=50;g.step(step,{spell:true});
  assert.equal(g.fields.filter(f=>f.kind==='dew').length,1);
  for(let i=0;i<11;i++)pulseFields(g,step);
  assert.ok(h.hp>50&&h.shield>0);const first=h.hp;
  h.x+=3.4;
  for(let i=0;i<185;i++)pulseFields(g,step);
  assert.equal(h.hp,first);assert.ok(!g.fields.some(f=>f.kind==='dew'));
});
test('a Sail returns a single dash and the speed window expires during play',()=>{
  const g=remembered('sail'),h=g.hero;
  h.charges=0;h.dashCd=1.7;g.step(step,{tech:true});
  assert.equal(h.wind,3);assert.equal(h.charges,1);
  g.step(step,{tech:true});assert.equal(h.charges,1);
  const r=unpack(pack(emptyBook(),g)).game;
  assert.equal(r.hero.wind,h.wind);
  for(let i=0;i<181;i++)r.step(step);
  assert.equal(r.hero.wind,0);
});
test('a Gaff pulls at most three targets on the actual third strike, never on the first two',()=>{
  const g=remembered('gaff'),h=g.hero;
  g.foes=[];h.x=0;h.z=5;
  for(const z of [4,5,6,7]){
    const e=spawn(g,'brute',{x:5,z},{ready:true});
    e.stun=100;e.maxHp=e.hp=8000;
  }
  for(let i=0;i<155&&!g.foes.some(e=>e.hp<e.maxHp);i++)g.step(step,{attack:true});
  assert.equal(h.combo,2);
  assert.equal(g.foes.filter(e=>e.hp<e.maxHp).length,3);
  assert.equal(g.foes.filter(e=>e.knockX<0).length,3);
});
test('two Wheel fires orbit the player, burn a target, survive a save and disappear after seven seconds',()=>{
  const g=remembered('wheel'),h=g.hero;h.resonance=100;
  g.step(step,{ring:true});
  const fires=g.fields.filter(f=>f.kind==='wakeFire');
  assert.equal(fires.length,2);
  assert.ok(Math.abs(dist(fires[0],fires[1])-4.98)<1e-4);
  const r=unpack(pack(emptyBook(),g)).game;
  const e=spawn(r,'brute',r.fields[0],{ready:true});
  e.stun=100;e.maxHp=e.hp=100000;
  r.fields[0].tick=0;r.step(step);
  assert.ok(e.fire&&e.hp<e.maxHp);
  for(let i=0;i<425;i++)r.step(step);
  assert.ok(!r.fields.some(f=>f.kind==='wakeFire'));
});
for(const [i,gear] of ['sword','staff','pike','crossbow'].entries()){
  test(gear+' reaches all Pilot phases and both rescue windows with simulation inputs',()=>{
    const seen=new Set(),calls=new Set();const p=emptyBook(),roundTrips=new Set();
    const {game:g,win}=drive({gear,path:2,element:'frost',seed:848131773,river:['000','111','100','011'][i],onStep(r){
      if(r.stage<12||r.over)return;
      if(r.baseTime&&!r.recorded)recordProgress(p,r);
      if(r.stage===16&&r.boss){
        seen.add(r.boss.phase);
        if(r.boss.cast?.skiff)calls.add(r.boss.cast.skiff);
      }
      const key=r.stage+'/'+r.modal;
      if(roundTrips.has(key))return;
      const {game:q}=unpack(pack(p,r));
      assert.equal(q.modal,r.modal);assert.equal(q.stage,r.stage);
      assert.equal(JSON.stringify(q.tide),JSON.stringify(r.tide));assert.equal(q.hero.hp,r.hero.hp);
      roundTrips.add(key);
    }});
    recordProgress(p,g);
    assert.ok(win);assert.deepEqual([...seen],[0,1,2]);assert.deepEqual([...calls],[1,2]);
    assert.equal(g.hero.bosses,4);assert.equal(p.wins,1);assert.equal(p.returns,1);
    assert.equal(g.history.length,17);assert.ok(p.bestReturn>p.best);
    assert.ok(p.found.includes('wheel'));assert.equal(p.boats,g.tide.convoy.length);
  });
}
