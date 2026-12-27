import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/game/run.js';
import {rng,shift,dist,angle} from '../src/math.js';
import {nextRoutes} from '../src/game/rooms.js';
import {derive,uniques,rollItem} from '../src/game/catalog.js';
import {brain,touches} from '../src/game/ai.js';
import {damage,hurt,chill,peal,castElement,pulseFields} from '../src/game/combat.js';
import {spawn} from '../src/game/encounters.js';
function ready(memory,element='ember'){
  const g=new Run({seed:2031,memory});g.begin();
  g.hero.element=element;g.statRefresh();
  const h=g.hero;
  h.invul=0;
  h.x=1.6;h.z=4.25;
  const foe=g.foes[0];
  foe.x=h.x+1.55;foe.z=h.z;
  return g;
}
test('a chosen heirloom survives reloading a journey, and duplicate traits do not stack',()=>{
  for(const [id,u] of Object.entries(uniques)){
    const g=ready(id);
    assert.deepEqual(Object.keys(g.stats.traits),[id]);
    g.hero.equip[u.slot]=rollItem(g.random,g.id++,5,{unique:id,slot:u.slot,tier:3});
    assert.deepEqual(Object.keys(derive(g.hero).traits),[id]);
    const saved=Run.restore(g.snapshot());
    assert.equal(saved.hero.memory,id);
    assert.deepEqual(saved.stats.traits,{[id]:true});
  }
});
test('the smith charges increasingly more to offer different items, only after clearing',()=>{
  const g=ready();
  g.hero.gold=148;
  g.modal='bag';assert.equal(g.buy('refresh'),false);
  g.finishRoom();
  const first=g.shop.offer;
  assert.equal(g.refreshCost,24);
  assert.ok(g.buy('refresh'));assert.equal(g.hero.gold,124);
  const second=g.shop.offer;
  assert.notEqual(first.id,second.id);
  assert.equal(g.refreshCost,38);
  assert.ok(g.buy('gear'));assert.equal(g.shop.offer,null);
  assert.equal(g.hero.bag[0].id,second.id);assert.equal(g.hero.gold,92);
  assert.ok(g.buy('refresh'));assert.equal(g.hero.gold,54);
  assert.ok(g.buy('refresh'));assert.equal(g.hero.gold,2);
  const last=g.shop.offer;
  assert.equal(g.buy('refresh'),false);assert.equal(g.shop.offer,last);
});
test('named weapons trigger fire, amplify ice or bring lightning back to a lone target',()=>{
  const pyre=ready('pyre','storm');damage(pyre,pyre.foes[0],.5,{tech:true});
  assert.equal(pyre.fields[0].kind,'fire');
  pulseFields(pyre,.1);assert.ok(pyre.foes[0].burn>0);
  const ice=ready('winter','frost'),plain=ready(null,'frost');
  for(const x of [ice,plain])chill(x,x.foes[0]);
  assert.ok(damage(ice,ice.foes[0],1)>damage(plain,plain.foes[0],1)*1.29);
  const arc=ready('conductor','storm'),e=arc.foes[0];
  const initial=e.hp,hit=damage(arc,e,1,{third:true});
  assert.ok(initial-e.hp>hit);
});
test('each enchanted boot changes evasion or its recovery',()=>{
  const g=ready('wake');g.step(1/60,{roll:true,mx:1});
  assert.equal(g.marks[0].friendly,'shadow');const hp=g.foes[0].hp;
  pulseFields(g,.57);assert.ok(g.foes[0].hp<hp);
  const f=ready('glass');
  for(let i=0;i<9;i++)f.step(1/60,{roll:i===0,mx:1});
  assert.ok(f.foes[0].freeze>0);
  const wind=ready('gale');
  wind.hero.techCd=3;wind.hero.dashCd=1;
  damage(wind,wind.foes[0],100);
  assert.equal(wind.hero.techCd,2.55);assert.equal(wind.hero.dashCd,.55);
});
test('chest armour responds to specific conditions rather than granting all effects',()=>{
  const g=ready('thunder'),e=g.foes[0];
  const hp=e.hp,s=g.hero.resonance;
  hurt(g,11,e,e);
  assert.ok(e.hp<hp);assert.equal(g.hero.resonance,s+8);
  assert.equal(g.hero.shield,0);
  const ash=ready('cinder');
  damage(ash,ash.foes[0],100,{third:true});assert.equal(ash.hero.shield,5);
  const noFire=ready('cinder');
  damage(noFire,noFire.foes[0],100);assert.equal(noFire.hero.shield,0);
});
test('charms grant a second peal, dual status or healing on spending resonance',()=>{
  const g=ready('double');g.hero.resonance=100;
  g.step(1/60,{ring:true});assert.ok(g.hero.echo>0);
  for(let i=0;i<46;i++)g.step(1/60);
  assert.equal(g.takeEvents().filter(e=>e.type==='bell').length,2);
  const prism=ready('prism','storm');damage(prism,prism.foes[0],1,{crit:true});
  assert.equal(prism.foes[0].fire,1);assert.equal(prism.foes[0].chill,1);
  const heal=ready('hunger');heal.hero.hp=10;heal.hero.resonance=100;
  heal.step(1/60,{ring:true});
  assert.equal(heal.hero.hp,10+.16*heal.stats.maxHp);
});
test('bell reflects only hostile projectiles inside its physical range',()=>{
  const g=ready(null),h=g.hero;
  g.shoot(shift(h,0,.9),0,7,5,0xffff00,{enemy:true,r:.2,life:2});
  g.shoot(shift(h,0,4.4),0,7,5,0xff0000,{enemy:true,r:.2,life:2});
  peal(g,h,.3,3);
  assert.equal(g.projectiles[0].enemy,false);
  assert.equal(g.projectiles[0].a,Math.PI);
  assert.equal(g.projectiles[1].enemy,true);
  assert.ok(g.foes[0].stun>0);
});
test('an interrupted attack does not leave a damaging telegraph',()=>{
  const g=ready(null,'frost'),e=g.foes[0];
  e.cool=0;brain(g,e,.01);
  assert.ok(e.cast&&touches(g.hero,e.cast));
  chill(g,e,4);assert.equal(e.cast,null);
  const n=g.hero.hp;
  for(let i=0;i<52;i++)g.step(1/60);
  assert.equal(g.hero.hp,n);
  g.mark('circle',g.hero,{owner:999,wait:.3,r:4,hit:80});
  pulseFields(g,.4);
  assert.equal(g.hero.hp,n);
});
test('protecting an anchor grants it resistance until the guards are gone',()=>{
  const guarded=ready(),bare=ready();
  const pos={x:4,z:4.25};
  const a=spawn(guarded,'anchor',pos,{ready:true});
  const b=spawn(bare,'anchor',pos,{ready:true});
  bare.foes[0].dead=true;
  assert.ok(damage(guarded,a,2)<.6*damage(bare,b,2));
});
test('a shrine exacts health once, carries no blessing into the next room',()=>{
  const g=ready();g.enter(nextRoutes(rng(6),0)[0]);
  Object.assign(g.hero,{x:g.room.shrine.x+.93,z:g.room.shrine.z});
  const n=g.hero.hp,q=g.shrineCost;g.interact();
  assert.equal(g.modal,'shrine');
  g.acceptShrine();assert.equal(g.hero.hp,n-q);assert.ok(g.blessing);
  g.acceptShrine();assert.equal(g.hero.hp,n-q);
  g.enter(nextRoutes(rng(5),1)[0]);assert.equal(g.blessing,null);
});
test('a targeted pickup cannot smelt a remote drop or duplicate a chosen item',()=>{
  const g=ready();g.finishRoom();
  const a=g.drop(g.hero),b=g.drop(shift(g.hero,Math.PI,.314));
  g.interact(b.id);assert.equal(g.item.id,b.id);
  g.take('smelt');g.interact(b.id);
  assert.equal(g.item.id,a.id);
  assert.equal(g.drops.filter(d=>d.id===b.id).length,0);
});
test('at higher fractures the same seed retains enemy roles and increases health and damage',()=>{
  const normal=new Run({seed:8}),hard=new Run({seed:8,danger:3}),easy=new Run({seed:8,assist:true});
  assert.equal(hard.foes[0].type,normal.foes[0].type);
  assert.ok(hard.foes[0].maxHp>normal.foes[0].maxHp);assert.ok(hard.foes[0].hit>normal.foes[0].hit);
  assert.ok(easy.foes[0].hit<normal.foes[0].hit);
});
test('a max-level fire technique ignites without the third hit and adapts its damage over time',()=>{
  const g=ready(null,'ember'),plain=ready(null,'ember');
  g.hero.perks.coal=3;
  for(const x of [g,plain])damage(x,x.foes[0],1,{tech:true,magic:'ember'});
  assert.ok(g.foes[0].burn>0);assert.equal(plain.foes[0].burn,0);
  for(let i=0;i<27;i++){g.step(1/60);plain.step(1/60);}
  assert.ok(g.foes[0].hp<plain.foes[0].hp);
});
