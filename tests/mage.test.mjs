import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/game/run.js';
import {initialWeapon,perkChoices,perks} from '../src/game/catalog.js';
import {pack,unpack} from '../src/game/storage.js';
import {damage} from '../src/game/combat.js';
import {distanceLine,summon,maxMana,within,pulseStars,pull} from '../src/game/stars.js';
import {dist} from '../src/math.js';
import {drive} from './driver.mjs';

function mage(){
  const g=new Run({seed:136721,vow:'mage'});g.begin();return g;
}
const step=(g,n,input={})=>{for(let i=0;i<n;i++)g.step(1/60,input);};
const a={x:-3.4,z:5.9},b={x:3.4,z:5.9},c={x:0,z:2.41};
function weave(g){
  const h=g.hero;
  h.mana=100;
  for(const point of [a,b,c]){
    Object.assign(h,point);h.starCd=0;
    assert.ok(summon(g));
  }
  assert.equal(h.mana,4);
}

test('constellation segments are finite and an almost flat triangle has no interior',()=>{
  assert.equal(distanceLine({x:0,z:6.9},a,b),1);
  assert.ok(distanceLine({x:10,z:5.9},a,b)>6);
  assert.equal(within({x:0,z:5},[a,b,c]),true);
  assert.equal(within({x:0,z:5},[a,c,b]),true);
  assert.equal(within({x:0,z:6},[a,b,c]),false);
  assert.equal(within(c,[a,a,b]),false);
});
test('a mage keeps the constellation with a physical weapon and recovers mana from attacks',()=>{
  const g=mage(),h=g.hero;
  assert.equal(h.equip.weapon.gear,'staff');assert.equal(g.stats.maxHp,100);
  assert.ok(summon(g));assert.equal(h.mana,40);
  h.starCd=0;assert.equal(summon(g),false);assert.equal(h.mana,40);
  g.setReserve({...initialWeapon('sword'),id:g.id++});
  assert.ok(g.switchArms());
  assert.equal(h.stars.length,1);
  const foe=g.foes[0];foe.born=0;
  damage(g,foe,.42);assert.equal(h.mana,46);
  damage(g,foe,.42);assert.equal(h.mana,46);
  step(g,20);assert.ok(h.mana>46);
  const copy=unpack(pack({},g)).game;
  assert.deepEqual(copy.hero.stars,h.stars);
  assert.equal(copy.hero.mana,h.mana);
  step(copy,20);
  assert.ok(copy.hero.stars[0].left<h.stars[0].left);
});
test('the staff rift pulls ordinary enemies and ignores guardians',()=>{
  const g=mage(),h=g.hero;
  step(g,8,{tech:true,aim:a});
  const f=g.fields.find(p=>p.kind==='rift');assert.ok(f);
  const q=g.foes[0];
  Object.assign(q,{born:0,x:f.x+2,z:f.z});
  const d=dist(q,f);pull(g,.1);
  assert.ok(dist(q,f)<d);
  const after=dist(q,f);q.boss=true;
  pull(g,.1);assert.equal(dist(q,f),after);
  assert.ok(h.techCd>0);
});
test('filaments damage a crossing target and expire independently',()=>{
  const g=mage(),h=g.hero;
  weave(g);
  const q=g.foes[0];
  Object.assign(q,{x:0,z:a.z,born:0});
  for(const s of h.stars)s.shot=1;
  const hp=q.hp;pulseStars(g,.1);
  assert.ok(hp>q.hp);
  h.stars[1].left=.01;
  pulseStars(g,.02);
  assert.equal(h.stars.length,2);
  assert.ok(h.stars.every(x=>x.id));
});
test('only mages receive the three constellation perks',()=>{
  for(const vow of ['pilgrim','lance','scout','monk','mage']){
    const g=new Run({seed:3,vow}),seen=new Set();
    for(let i=0;i<120;i++)for(const p of perkChoices(g.random,g.hero))if(perks[p].mage)seen.add(p);
    assert.equal(seen.size,vow==='mage'?3:0);
    if(vow!=='mage'){
      g.swap({...initialWeapon('staff'),id:g.id++});
      assert.equal(summon(g),false);
    }
  }
  const h=mage().hero;h.perks.scribe=3;
  assert.equal(maxMana(h),148);
});
for(const element of ['ember','frost','storm']){
  test('the '+element+' supernova closes the constellation once and alters the spell',()=>{
    const g=mage(),h=g.hero;h.element=element;g.statRefresh();
    weave(g);
    step(g,1,{spell:true,aim:b});
    assert.equal(h.stars.length,0);assert.equal(h.novaCount,1);
    if(element==='ember')assert.equal(g.fields.filter(f=>f.kind==='fire').length,3);
    if(element==='frost'){assert.ok(h.mana>31);assert.ok(h.shield>39);}
    if(element==='storm')assert.ok(h.spellCd<g.stats.spellTime*.7);
    step(g,23,{spell:true});assert.equal(h.novaCount,1);
  });
  test('campaign with the '+element+' mage includes combat, summons and supernovas',()=>{
    const {game:g,win}=drive({seed:13435,gear:'staff',element,path:2});
    assert.ok(win&&g.hero.starCount>=24&&g.hero.novaCount>3&&g.hero.starHits>30);
  });
}
