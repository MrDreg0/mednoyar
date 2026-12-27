import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,capacity,VERSION,reserveDefaults} from '../src/game/run.js';
import {rollItem,derive,smithCost} from '../src/game/catalog.js';
import {keys,readState,pack,unpack,cleanBook,mergeBooks} from '../src/game/storage.js';
import {walls} from '../src/game/rooms.js';

function fresh(){
  const g=new Run({seed:83101});
  g.begin();
  return g;
}
const make=(g,gear)=>rollItem(g.random,g.id++,4,{slot:gear?'weapon':'boots',tier:2,gear});
function advance(g,n,command={}){
  for(let i=0;i<n;i++)g.step(1/60,command);
}

test('a second weapon can be forged, exchanged, stowed and picked up with a full bag',()=>{
  const g=fresh(),h=g.hero;
  g.clear=true;g.modal='bag';
  const pike=make(g,'pike'),bow=make(g,'crossbow');
  h.bag=[pike,...Array.from({length:capacity-1},()=>make(g))];
  assert.equal(g.bagAction(h.bag[1].id,'reserve'),false);
  assert.equal(g.bagAction(pike.id,'reserve'),true);
  assert.equal(h.bag.length,capacity-1);
  assert.deepEqual(g.stats,derive(h));
  assert.equal(g.bagAction(pike.id,'smelt'),false);
  h.gold=smithCost(pike);
  assert.equal(g.bagAction(pike.id,'upgrade'),true);
  assert.equal(pike.boost,1);
  assert.equal(h.gold,0);
  h.bag.push(bow);
  assert.equal(g.bagAction(pike.id,'store'),false);
  assert.equal(g.bagAction(bow.id,'reserve'),true);
  assert.ok(h.bag.includes(pike));
  assert.equal(g.bagAction(bow.id,'equip'),true);
  assert.equal(h.reserve.id,'origin');
  assert.equal(h.equip.weapon,bow);
  assert.equal(h.comboReady,0);
  const drop={...h,id:g.id++,item:make(g,'sword')};
  g.drops=[drop];g.inspect=drop.id;g.modal='loot';
  assert.equal(g.take('reserve'),false);
  assert.equal(g.item,drop.item);
  assert.equal(h.reserve.id,'origin');
  h.bag.pop();
  assert.equal(g.take('reserve'),true);
  assert.equal(h.reserve,drop.item);
  assert.equal(new Set([...h.bag,h.reserve,h.equip.weapon].map(i=>i.id)).size,capacity+2);
});
for(const gear of ['sword','pike','crossbow']){
  test('technique into '+gear+' has one distinct linked strike and keeps both timers',()=>{
    const g=fresh(),h=g.hero;
    if(gear==='sword')g.swap(make(g,'pike'));
    g.setReserve(make(g,gear));
    advance(g,1,{tech:true});advance(g,7);
    assert.ok(h.linkWindow>0);
    const cd=h.techCd;
    assert.ok(g.switchArms());assert.equal(h.techCd,0);assert.equal(h.reserveCd,cd);
    assert.ok(h.comboReady>0);
    assert.equal(g.switchArms(),false);
    g.projectiles=[];
    advance(g,10,{attack:true,aim:{x:h.x,z:h.z+3}});
    assert.equal(h.linked,1);assert.equal(h.comboReady,0);
    if(gear==='sword')assert.ok(h.shield>0&&h.shieldTime>0);
    if(gear==='pike')assert.ok(g.projectiles.some(p=>p.wave));
    if(gear==='crossbow')assert.equal(g.projectiles.filter(p=>p.pierce).length,5);
    advance(g,66);
    assert.ok(g.switchArms());
    assert.ok(h.techCd<cd&&h.techCd>0);
    assert.equal(h.comboReady,0);
  });
}
test('same-family swaps and expired relays do not grant free linked attacks',()=>{
  const g=fresh(),h=g.hero;
  g.setReserve(make(g,'sword'));
  h.linkWindow=2;
  assert.ok(g.switchArms());assert.equal(h.comboReady,0);
  g.setReserve(make(g,'crossbow'));
  h.linkWindow=1;
  advance(g,73);
  assert.ok(g.switchArms());assert.equal(h.comboReady,0);
});
test('an earlier journey migrates actors and keeps old progress independent',()=>{
  const g=fresh(),snapshot=JSON.parse(g.snapshot());
  snapshot.version=1;
  const {hero,room,foes}=snapshot.data;
  for(const k in reserveDefaults())delete hero[k];
  hero.z=room.back-.82;
  foes[0].z=hero.z;
  const saved=JSON.stringify(snapshot);
  const file=new Map([[keys(1).journey,saved],[keys(1).book,JSON.stringify({wins:3,voices:3})]]);
  const db={getItem:k=>file.get(k)??null};
  const {profile,game,version}=readState(db);
  assert.equal(version,1);assert.equal(profile.wins,3);assert.equal(game.hero.reserve,null);
  for(const actor of [game.hero,game.foes[0]])assert.ok(actor.z>=walls(game.room,actor.r).back);
  file.set(keys().book,JSON.stringify(profile));
  assert.equal(readState(db).game,null);
  assert.equal(file.get(keys(1).journey),saved);
});
test('portable archive preserves the reserve and safely merges the Chronicle',()=>{
  const g=fresh();g.setReserve(make(g,'pike'));
  const book=cleanBook({wins:2,voices:3,best:120,maxKills:180});
  const raw=pack(book,g),copy=unpack(raw);
  assert.deepEqual(copy.profile,book);
  assert.deepEqual(copy.game.hero,g.hero);
  assert.equal(mergeBooks(copy.profile,cleanBook({wins:1,voices:3,best:91})).best,91);
  assert.equal(unpack(pack(book,null)).game,null);
  for(const bad of [x=>x.version=VERSION+1,x=>x.journey.data.hero.vow='other',
    x=>x.journey.data.hero.reserve.name='<b>abc</b>',x=>x.journey.data.room.right=999,
    x=>x.journey.data.hero.perks.constructor=3]){
    const item=JSON.parse(raw);bad(item);
    assert.throws(()=>unpack(JSON.stringify(item)));
  }
});

import {drive} from './driver.mjs';
test('all campaign rooms and gear popups can be saved and resumed mid-journey',()=>{
  const seen=new Set();
  const {win}=drive({seed:848131773,element:'storm',path:2,onStep:g=>{
    const k=g.stage+' '+(g.modal||(g.clear?'clear':'action'));
    if(g.over||seen.has(k)||!g.modal&&!g.clear&&g.roomTime<1.5)return;
    seen.add(k);
    const archive=pack({},g);
    const {game:loaded}=unpack(archive);
    assert.equal(loaded.stage,g.stage);
    assert.equal(loaded.hero.hp,g.hero.hp);
    assert.equal(loaded.modal,g.modal);
    assert.equal(loaded.hero.equip.weapon.id,g.hero.equip.weapon.id);
    assert.equal(loaded.item?.name,g.item?.name);
    assert.equal(loaded.random.state(),g.random.state());
    loaded.step(1/60,{attack:true});
    assert.ok(Number.isFinite(loaded.hero.hp));
  }});
  assert.ok(win);
  for(let stage=0;stage<=12;stage++)assert.ok(seen.has(stage+' action'));
  assert.ok(seen.size>40);
});

test('a technique or dodge in the wind-up does not spend a linked strike before it lands',()=>{
  for(const interrupt of ['tech','roll']){
    const g=fresh(),h=g.hero;
    g.setReserve(make(g,'pike'));
    h.linkWindow=2;
    g.switchArms();
    advance(g,3,{attack:true});
    assert.ok(h.attack.linked&&h.attack.hits.length);
    advance(g,1,{[interrupt]:true});
    advance(g,43,{attack:true});
    assert.equal(h.linked,1,interrupt);
    assert.equal(h.comboReady,0);
  }
});
