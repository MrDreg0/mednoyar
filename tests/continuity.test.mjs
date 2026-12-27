import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,VERSION} from '../src/game/run.js';
import {pack,unpack,emptyBook,readState,writeProgress,keys,mergeBooks} from '../src/game/storage.js';
import {drive} from './driver.mjs';

const journey=seed=>{const g=new Run({seed});g.begin();return g;};
function memory(){
  const items=new Map();
  return {
    blocked:'',
    getItem(k){return items.get(k)??null;},
    setItem(k,v){
      if(k===this.blocked)throw new Error('quota');
      items.set(k,v);
    },
    removeItem(k){items.delete(k);},
    contents(){return Object.fromEntries(items);}
  };
}
test('a quota failure cannot leave a newer Chronicle paired with a previous journey, or the reverse',()=>{
  const store=memory(),profile=emptyBook(),next={...profile,wins:1,voices:3};
  const g=journey(154),other=journey(156);
  writeProgress(store,profile,g);
  const before=store.contents();
  for(const key of [keys().journey,keys().book]){
    store.blocked=key;
    assert.throws(()=>writeProgress(store,next,other),/quota/);
    assert.deepEqual(store.contents(),before);
  }
  // A win removes the active journey. A failed journal write must roll
  // this back too, leaving the last playable checkpoint intact.
  assert.throws(()=>writeProgress(store,next,null),/quota/);
  assert.deepEqual(store.contents(),before);
  store.blocked='';writeProgress(store,next,null);
  assert.equal(readState(store).profile.wins,1);assert.equal(readState(store).game,null);
});
test('a failed generation upgrade has no new keys and never edits the old ones',()=>{
  const store=memory(),j=JSON.parse(journey(155).snapshot());
  j.version=VERSION-1;
  const old=keys(VERSION-1);
  store.setItem(old.journey,JSON.stringify(j));store.setItem(old.book,JSON.stringify({wins:2}));
  const {profile,game}=readState(store),before=store.contents();
  store.blocked=keys().book;assert.throws(()=>writeProgress(store,profile,game),/quota/);
  assert.deepEqual(store.contents(),before);
  store.blocked='';writeProgress(store,profile,game);
  const current=readState(store);
  assert.equal(current.version,VERSION);assert.equal(current.game.seed,155);
  for(const key of Object.keys(before))assert.equal(store.getItem(key),before[key]);
});
test('invalid calls, equipment, room data, impossible panels and truncated files are refused before adoption',()=>{
  const g=journey(775);g.hero.element='storm';g.step(1/60,{attack:true});
  const raw=pack(emptyBook(),g);
  const cases=[
    d=>d.room.title=null,d=>d.room.gates=[null],d=>d.room.blocks=[{}],
    d=>d.room.shrine={x:0,z:0,blessing:'other'},d=>d.hero.reserve={...d.hero.equip.weapon,slot:'boots'},
    d=>d.foes[0].cast={},d=>d.step=1,d=>d.hero.attack.hits=null,d=>d.hero.memory='other',
    d=>d.fields=[{}],d=>d.marks=[{kind:'banana',x:0,z:0}],d=>d.drops=[{x:0,z:0}],
    d=>d.hero.equip.weapon.gear='missing',d=>d.hero.hp=-5,d=>d.hero.vow=['mage'],
    d=>d.modal='map',d=>d.modal='rescue',d=>d.modal='shrine',d=>d.modal='crossing',d=>d.modal='loot',
    d=>d.routes=[{stage:1,goal:'hunt',act:0,title:'X',seed:22,layout:50,rewards:[],curse:'none'}]
  ];
  for(const mutate of cases){
    const file=JSON.parse(raw);mutate(file.journey.data);
    assert.throws(()=>unpack(JSON.stringify(file)),undefined,String(mutate));
  }
  assert.throws(()=>unpack(raw.slice(0,-12)));
  assert.throws(()=>unpack(' '.repeat(1600001)));
  const future=JSON.parse(raw);future.journey.version++;
  assert.throws(()=>unpack(JSON.stringify(future)));
  assert.equal(unpack(raw).game.seed,775);
});
test('book-only import keeps the current character and combines independent records without adding wins',()=>{
  const current=journey(66),store=memory();
  const a={...emptyBook(),wins:3,found:['wheel'],best:90,returns:2,bestReturn:281,boats:1,memory:'wheel'};
  const b={...emptyBook(),wins:2,best:120,found:['gaff'],returns:1,boats:2,bestReturn:250};
  writeProgress(store,a,current);const before=store.getItem(keys().journey);
  const incoming=unpack(pack(b,null));
  const merged=mergeBooks(a,incoming.profile);
  writeProgress(store,merged,incoming.game||current);
  const r=readState(store);
  assert.equal(store.getItem(keys().journey),before);assert.equal(r.game.seed,66);
  assert.equal(r.profile.bestReturn,250);assert.equal(r.profile.best,90);
  assert.equal(r.profile.returns,2);assert.equal(r.profile.boats,2);
  assert.equal(r.profile.memory,'wheel');assert.deepEqual(r.profile.found,['wheel','gaff']);
});
test('partial lamp, ferry, moving eddy and Pilot rescue states remain playable, malformed copies do not',()=>{
  const seen=new Set();
  const {win}=drive({seed:848131773,path:2,gear:'staff',element:'frost',river:'000',onStep:g=>{
    if(!g.tide||g.clear||g.modal||seen.has(g.stage))return;
    const t=g.tide;
    const broken={
      lights:[d=>d.tide.lanterns[0].charge=-1,d=>d.tide.next=4],
      ferry:[d=>d.tide.boat.progress=1.4,d=>d.tide.boat=null],
      brine:[d=>d.tide.eddies[0].z='x',d=>d.tide.pulse=null],
      boss:[d=>d.tide.convoy=[{x:0,z:0,id:1},{x:0,z:1,id:1}],d=>d.tide.crest=2]
    };
    if(!(t.lanterns.some(p=>p.charge>.4&&p.charge<1)||t.boat?.progress>.32||
      t.eddies.length&&g.roomTime>1.78||g.boss?.cast?.skiff===2))return;
    seen.add(g.stage);
    const raw=pack(emptyBook(),g),copy=unpack(raw).game;
    assert.deepEqual(copy.tide,t);copy.step(1/60,{attack:true});
    assert.ok(copy.time>g.time);
    for(const mutate of broken[g.room.goal]){
      const file=JSON.parse(raw);mutate(file.journey.data);
      assert.throws(()=>unpack(JSON.stringify(file)));
    }
  }});
  assert.ok(win);assert.deepEqual([...seen],[13,14,15,16]);
});
