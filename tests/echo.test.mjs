import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dist,wrap} from '../src/math.js';
import {Run} from '../src/game/run.js';
import {Sound} from '../src/audio.js';
import {initialWeapon,weapons} from '../src/game/catalog.js';
import {enterCourt,challenge,judge} from '../src/game/court.js';
import {pack,emptyBook,unpack} from '../src/game/storage.js';
import {echoPose,secondsStored,hasEcho} from '../src/game/echo.js';

const dt=1/60;
const wait=(g,n=1,action={})=>{for(let i=0;i<n;i++)g.step(dt,action);};
const copy=g=>unpack(pack(emptyBook(),g)).game;
function start(memory='key',gear='sword'){
  const g=new Run({memory,seed:7421});
  g.hero.element='ember';g.hero.equip.weapon=initialWeapon(gear);g.statRefresh();
  const e=g.foes[0];
  Object.assign(e,{x:g.hero.x+1.52,z:g.hero.z,hp:12000,maxHp:12000,stun:300});
  g.begin();return g;
}
test('the Key is optional in the city, has a short warmup and a real twelve second cost',()=>{
  const regular=start(null);wait(regular,120,{echo:true});assert.ok(!hasEcho(regular)&&!regular.tape);
  const g=start();wait(g,31,{echo:true});assert.equal(g.hero.reprises,0);
  g.step(dt,{echo:true});assert.ok(!g.tape.actor);wait(g,8);g.step(dt,{echo:true});
  assert.equal(g.hero.reprises,1);assert.equal(g.tape.cool,12);
  wait(g,710,{echo:true});assert.equal(g.hero.reprises,1);assert.ok(!g.tape.actor);
  wait(g,15,{echo:true});assert.equal(g.hero.reprises,2);assert.ok(g.tape.actor);
});
test('recording trims to four seconds, smooths a turn through north and remains bounded after minutes of idling',()=>{
  const g=start();
  wait(g,188,{attack:true});wait(g,7400);
  assert.equal(secondsStored(g),4);assert.equal(g.tape.beats.length,0);
  assert.ok(g.tape.frames.length<=82);assert.ok(g.snapshot().length<34000);
  wait(g,64,{mz:-1});g.step(dt,{echo:true});const a=g.tape.actor;
  assert.ok(dist(echoPose(a),g.hero)>3);
  const f=a.frames[0].slice(),r=a.frames[1].slice();
  f[3]=Math.PI-.16;r[3]=-Math.PI+.16;
  const q=echoPose({frames:[f,r],at:(f[0]+r[0])*.5});
  assert.ok(Math.abs(wrap(q.facing-Math.PI))<.001);
  // Leave the last pose available to the plate check on the final beat.
  wait(g,242);assert.equal(g.tape.actor,null);
});
test('room clear, duels and a second chance all erase the preceding recording',()=>{
  const g=start();wait(g,72);g.step(dt,{echo:true});assert.ok(g.tape.actor);
  g.hero.hp=0;g.fall();g.revive();assert.equal(g.tape,null);assert.equal(g.hero.revives,0);
  wait(g,64);g.step(dt,{echo:true});g.foes=[];g.finishRoom();assert.equal(g.tape,null);
  g.gateway();assert.ok(enterCourt(g)&&challenge(g,'owl'));
  wait(g,44);g.step(dt,{echo:true});assert.ok(g.tape.actor);
  judge(g,43);assert.equal(g.modal,'verdict');assert.equal(g.tape,null);assert.ok(g.clear);
});
for(const gear of Object.keys(weapons)){
  test('echo repeats '+gear+' contact frames without spending a second technique or copying itself',()=>{
    const g=start('key',gear),h=g.hero;
    wait(g,34,{attack:true});g.step(dt,{tech:true});wait(g,54);
    const beats=g.tape.beats;
    assert.ok(beats.some(b=>!b.tech)&&beats.some(b=>b.tech));assert.ok(beats.every(b=>b.kind===gear));
    const original=beats.length,cool=h.techCd,initial=g.foes[0].hp;
    g.step(dt,{echo:true});
    assert.equal(g.tape.actor.beats.length,original);
    assert.ok(g.tape.actor.frames.every(f=>f.at(-1)===gear));
    wait(g,104);
    assert.ok(g.foes[0].hp<initial,gear);assert.equal(h.replayed,original);
    assert.equal(g.tape.beats.length,original);assert.ok(h.techCd<cool);
    assert.equal(g.tape.actor,null);
  });
}
test('the old weapon and the linked contact survive a mid-tape switch and an export',()=>{
  const g=start('key','sword');g.hero.reserve={...initialWeapon('crossbow'),id:109};
  wait(g,42,{tech:true});g.step(dt,{switch:true});wait(g,48,{attack:true});
  g.step(dt,{echo:true});wait(g,16);
  const r=copy(g),actor=r.tape.actor;
  assert.ok(actor.next>0&&actor.next<actor.beats.length);
  assert.ok(actor.beats.some(m=>m.kind==='sword'&&m.tech));
  assert.ok(actor.beats.some(m=>m.kind==='crossbow'&&m.linked));
  assert.equal(echoPose(actor).gear,'sword');wait(r,42);assert.equal(echoPose(actor).gear,'crossbow');
  wait(g,110);wait(r,68);
  assert.equal(g.hero.replayed,r.hero.replayed);assert.equal(r.hero.replayed,actor.beats.length);
  assert.equal(g.foes[0].hp,r.foes[0].hp);assert.equal(g.random.state(),r.random.state());
});
test('all three element casts can be echoed, but the second cast grants no player shield or extra resources',()=>{
  for(const element of ['ember','storm','frost']){
    const g=start();g.hero.element=element;
    g.step(dt,{spell:true});wait(g,56);
    assert.equal(g.tape.beats.length,1);assert.equal(g.tape.beats[0].kind,'spell');
    g.fields=[];g.marks=[];g.hero.shield=0;
    const hp=g.foes[0].hp,cd=g.hero.spellCd;
    g.step(dt,{echo:true});
    assert.equal(g.hero.replayed,1);assert.ok(g.foes[0].hp<hp);
    assert.ok(g.hero.spellCd<cd);assert.equal(g.hero.shield,0);
    assert.equal(g.hero.reprises,1);assert.equal(g.tape.beats.length,1);
  }
});
test('a recorded great bell hurts enemies but cannot ring a door, consume resonance or grant immunity',()=>{
  const g=start();g.hero.resonance=100;g.step(dt,{ring:true});wait(g,84);
  assert.equal(g.tape.beats[0].kind,'peal');
  g.hero.resonance=42;const hp=g.foes[0].hp;
  g.step(dt,{echo:true});
  assert.equal(g.hero.resonance,42);assert.equal(g.hero.invul,0);
  assert.ok(g.foes[0].hp<hp);assert.equal(g.stage,0);assert.equal(g.modal,'');
});
test('the pendulum lands once per technique, even after a three-hit spin',()=>{
  const g=start('pendulum');g.step(dt,{tech:true});wait(g,33);
  const marks=g.marks.filter(m=>m.friendly==='pendulum');assert.equal(marks.length,1);
  const r=copy(g),hp=r.foes[0].hp;wait(r,34);
  assert.ok(r.foes[0].hp<hp);assert.ok(!r.marks.length);
});
test('mirror plate fires eight piercing shards and guards its nine-second cooldown over a reload',()=>{
  let g=start('mirrorplate');g.hero.invul=0;
  assert.ok(g.hurt(1,g.foes[0]));
  assert.equal(g.projectiles.filter(q=>q.pierce).length,8);
  assert.ok(g.hero.shield>=g.stats.maxHp*.12-1);assert.equal(g.hero.shardCd,9);
  g=copy(g);g.hero.invul=0;g.hurt(1,g.foes[0]);
  assert.equal(g.projectiles.length,8);wait(g,546);
  assert.equal(g.hero.shardCd,0);g.hurt(1,g.foes[0]);assert.equal(g.projectiles.length,8);
});
test('the falling boots call three stars per dash, once even through a pack',()=>{
  const g=start('falling'),e=g.foes[0];g.foes.push({...e,id:g.id++,x:e.x+1.23});
  g.step(dt,{roll:true,mx:1});wait(g,10);
  assert.equal(g.hero.dashed.length,2);assert.equal(g.marks.filter(m=>m.friendly==='falling').length,3);
  const r=copy(g),hp=r.foes[0].hp;wait(r,45);assert.ok(!r.marks.length&&r.foes[0].hp<hp);
});
test('corrupt time, gear, aim, cursor or unbounded footage fails before restoring an actor',()=>{
  const g=start();wait(g,70,{attack:true});g.step(dt,{spell:true});g.step(dt,{echo:true});wait(g,4);
  for(const change of [
    t=>t.cool=-2,t=>t.actor.end+=1,t=>t.actor.next=902,t=>t.actor.at=-858,
    t=>t.frames[0][11]='fake',t=>t.frames[1][0]=t.frames[0][0],t=>t.frames.push(...t.frames,...t.frames,...t.frames,...t.frames),
    t=>t.actor.beats[0].kind='teleport',t=>t.actor.beats.at(-1).at=null,t=>t.beats[0].power=-5
  ]){
    const file=JSON.parse(pack(emptyBook(),g));change(file.journey.data.tape);
    assert.throws(()=>unpack(JSON.stringify(file)));
  }
  assert.equal(copy(g).hero.reprises,1);
});
test('the tower has a separate music channel and its one-shot cues schedule silently against a fake clock',()=>{
  const sound=new Sound({audio:false,fx:1,music:.45}),g={room:{goal:'boss',act:4}};
  sound.setTrack(g);assert.equal(sound.desired,'spire');assert.equal(sound.active,'');
  sound.setTrack({room:{act:3,goal:'boss'}});assert.equal(sound.desired,'warden');
  sound.setTrack({...g,modal:'win'});assert.equal(sound.desired,'gate');
  let starts=0,stops=0;
  const param={setValueAtTime(v){assert.ok(v>0);},exponentialRampToValueAtTime(v){assert.ok(v>0);}};
  const node=()=>({connect(){},frequency:param,gain:param,Q:{},start(){starts++;},stop(){stops++;}});
  sound.ctx={currentTime:1,createBufferSource:node,createOscillator:node,createBiquadFilter:node,createGain:node};
  sound.play('lock');assert.equal(starts,0);
  sound.settings.audio=true;
  for(const cue of ['rewind','ratchet','return','lock','moon','sun','unlatch']){
    const n=starts;sound.play(cue);assert.ok(starts>n);
    const once=starts;sound.play(cue);assert.equal(starts,once);
  }
  assert.equal(stops,starts);
});
