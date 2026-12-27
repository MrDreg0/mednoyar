import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/game/run.js';
import {strike} from '../src/game/ai.js';
import {rollItem} from '../src/game/catalog.js';
import {emptyBook,unpack,pack} from '../src/game/storage.js';
import {answerTime} from '../src/game/answer.js';

const dt=1/120;
function drill(vow='pilgrim'){
  const g=new Run({seed:8811,vow});g.begin();
  const h=g.hero,e=g.foes[0];
  Object.assign(h,{x:2,z:2,invul:0});
  Object.assign(e,{x:3,z:2,hp:1000,maxHp:1000,born:0,cool:15,stun:1});
  return g;
}
function dash(g,n=14){
  for(let i=0;i<n;i++)g.step(dt,{mz:1,roll:i===0});
}
const blast=(g,x=2)=>strike(g,{x,z:2,r:.637,hit:30,kind:'circle',style:'red'},null);
test('a real hit at the vacated spot or on the moving body arms exactly one answer',()=>{
  const g=drill(),h=g.hero;
  dash(g);
  const life=h.hp;
  blast(g);blast(g);
  assert.equal(h.evades,1);assert.equal(h.hp,life);
  assert.deepEqual(h.answer,{x:2,z:2,left:answerTime});
  const q=drill();dash(q,7);
  q.shoot(q.hero,0,2,15,0xfba655,{enemy:true,shape:'arrow',life:.8,r:.17});
  q.step(dt);
  assert.equal(q.hero.evades,1);assert.equal(q.projectiles.length,0);
});
test('an empty dash, existing immunity, a late warning and a missed blow do not arm it',()=>{
  for(const mode of ['late','invul','miss','empty']){
    const g=drill();
    if(mode==='invul')g.hero.invul=.8;
    dash(g,mode==='late'?22:9);
    if(mode!=='empty')blast(g,mode==='miss'?-4:2);
    assert.equal(g.hero.answer,null,mode);assert.equal(g.hero.evades,0);
  }
});
test('a sealed departure and pending response round-trip, expire and reset between rooms',()=>{
  const g=drill();dash(g);
  const store=()=>pack(emptyBook(),g);
  assert.deepEqual(unpack(store()).game.hero.departure,g.hero.departure);
  blast(g);
  assert.deepEqual(unpack(store()).game.hero.answer,g.hero.answer);
  for(const change of [{x:19999},{left:9},{left:null}]){
    const bad=JSON.parse(store());Object.assign(bad.journey.data.hero.answer,change);
    assert.throws(()=>unpack(JSON.stringify(bad)));
  }
  const saved=unpack(store()).game;
  for(let j=0;j<352;j++)g.step(dt);
  assert.equal(g.hero.answer,null);assert.equal(g.hero.answers,0);
  saved.finishRoom();assert.equal(saved.hero.answer,null);
  assert.equal(saved.hero.evades,1);
});
for(const vow of ['pilgrim','lance','scout','mage'])test('one ordinary stroke answers with '+vow+' starting gear',()=>{
  const g=drill(vow),h=g.hero,e=g.foes[0];
  h.mana=41;dash(g);blast(g);
  while(h.dash>0)g.step(dt);
  e.stun=0;
  for(let i=0;i<18;i++)g.step(dt,{attack:true});
  assert.equal(h.answers,1);assert.equal(h.answer,null);
  if(vow==='pilgrim')assert.ok(h.shield>0);
  if(vow==='lance')assert.ok(e.stun>.47);
  if(vow==='scout')assert.equal(g.projectiles.filter(p=>p.answer).length,3);
  if(vow==='mage')assert.ok(h.mana>=57);
  for(let i=0;i<87;i++)g.step(dt,{attack:true});
  assert.equal(h.answers,1);
});
test('a technique preserves the seal and a mid-window swap can combine it with a link',()=>{
  const g=drill(),h=g.hero;
  g.setReserve(rollItem(g.random,g.id++,4,{slot:'weapon',tier:2,gear:'crossbow'}));
  dash(g);blast(g);
  while(h.dash>0)g.step(dt);
  for(let j=0;j<80;j++)g.step(dt,{tech:true});
  assert.ok(h.answer);assert.equal(h.answers,0);
  assert.equal(g.switchArms(),true);assert.ok(h.comboReady>0);
  for(let i=0;i<14;i++)g.step(dt,{attack:true});
  assert.equal(h.answers,1);assert.equal(h.linked,1);
  assert.equal(g.projectiles.filter(p=>p.answer).length,3);
});
