import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/game/run.js';
import {pack,unpack} from '../src/game/storage.js';
import {rollItem,derive} from '../src/game/catalog.js';
import {engrave,gild,pledge,harmonies,previewPair,pair,stampList} from '../src/game/enamel.js';
import {playHarmony} from '../src/game/harmonies.js';
import {spawn} from '../src/game/encounters.js';
import {brain} from '../src/game/ai.js';
import {damage,pulseFields} from '../src/game/combat.js';
import {drive} from './driver.mjs';

function forge(){
  const g=new Run({seed:817});
  g.begin();g.foes=[];g.finishRoom();
  assert.equal(g.hero.enamel,2);
  g.modal='loot';g.inspect=g.drops.find(d=>d.item.slot==='chest').id;g.take('equip');
  g.modal='engrave';
  return g;
}
function markAndEnter(a,b){
  const g=forge();
  assert.ok(engrave(g,'weapon',a));
  assert.equal(previewPair(g.hero,'chest',b),pair(a,b));
  assert.ok(engrave(g,'chest',b));
  assert.equal(g.stats.harmony,pair(a,b));
  g.modal='';g.gateway();g.attune('storm');g.travel(0);
  g.foes=[];
  for(const z of [-.8,.8]){
    const e=spawn(g,'brute',{x:g.hero.x+1.75,z:g.hero.z+z},{ready:true});
    e.hp=e.maxHp=5000;
  }
  return g;
}
test('no overdraft, no charge on a repeated stamp and no free smelting loop',()=>{
  const g=forge(),h=g.hero,s=g.stats;
  assert.equal(engrave(g,'charm','storm'),false);
  assert.equal(engrave(g,'weapon','bogus'),false);
  assert.equal(engrave(g,'reserve','storm'),false);
  assert.ok(engrave(g,'weapon','storm'));
  assert.equal(g.stats.crit,s.crit+7);
  assert.equal(engrave(g,'weapon','storm'),false);
  assert.equal(h.enamel,1);assert.equal(gild(g,'weapon'),false);
  assert.ok(engrave(g,'chest','bell'));assert.equal(g.stats.cool,s.cool+13);
  assert.equal(engrave(g,'chest','frost'),false);assert.equal(h.enamel,0);
  const old=h.equip.chest;
  g.swap(rollItem(g.random,g.id++,2,{slot:'chest'}));
  assert.equal(g.stats.harmony,'');assert.equal(g.stats.cool,derive(h).cool);
  g.modal='bag';
  assert.ok(g.bagAction(old.id,'smelt'));assert.equal(h.enamel,1);
  assert.equal(g.bagAction(old.id,'smelt'),false);assert.equal(h.enamel,1);
});
test('two enamel fully temper an item once, preserving copper and its stamp',()=>{
  const g=forge(),h=g.hero;
  h.enamel++;engrave(g,'weapon','bell');
  assert.equal(gild(g,'reserve'),false);
  const {gold}=h;
  assert.ok(gild(g,'weapon'));assert.equal(h.equip.weapon.boost,3);
  assert.equal(h.gold,gold);assert.equal(h.enamel,0);assert.equal(h.equip.weapon.stamp,'bell');
  h.enamel=2;assert.equal(gild(g,'weapon'),false);assert.equal(h.enamel,2);
});
test('a reserve stamp changes the active pair only on weapon swap and survives a portable save',()=>{
  let g=forge();
  g.setReserve(rollItem(g.random,g.id++,4,{slot:'weapon',gear:'staff'}));
  g.hero.enamel++;
  for(const [slot,key] of [['chest','bell'],['weapon','ember'],['reserve','storm']])assert.ok(engrave(g,slot,key));
  assert.equal(g.stats.harmony,'emberbell');
  const raw=pack({},g);
  g=unpack(raw).game;
  assert.equal(g.modal,'');assert.equal(g.stats.harmony,'emberbell');
  g.switchArms();assert.equal(g.stats.harmony,'stormbell');
  g.switchArms();assert.equal(g.stats.harmony,'emberbell');
  for(const change of [h=>h.enamel=-1,h=>h.equip.chest.stamp='missing',h=>h.reserve.stamp=['frost']]){
    const a=JSON.parse(raw);change(a.journey.data.hero);assert.throws(()=>unpack(JSON.stringify(a)));
  }
});
test('older saves receive earned enamel once, including a cleared first room',()=>{
  const g=forge();g.modal='';
  const rec=JSON.parse(g.snapshot());rec.version=4;delete rec.data.hero.enamel;
  const a=Run.restore(JSON.stringify(rec));assert.equal(a.hero.enamel,2);
  a.modal='engrave';engrave(a,'weapon','frost');assert.equal(Run.restore(a.snapshot()).hero.enamel,1);
  rec.data.clear=false;assert.equal(Run.restore(JSON.stringify(rec)).hero.enamel,0);
});
for(const [i,a] of stampList.entries())for(const b of stampList.slice(i)){
  const id=pair(a,b),trigger=harmonies[id].trigger;
  test('the '+id+' pair responds to '+trigger+' and has a distinct combat effect',()=>{
    const g=markAndEnter(a,b),h=g.hero,[e,f]=g.foes;
    assert.equal(pair(b,a),id);
    assert.equal(engrave(g,'weapon','frost'),false);
    assert.equal(pledge(g),false);assert.equal(gild(g,'chest'),false);
    assert.equal(playHarmony(g,'other'),false);
    h.resonance=0;h.hp-=35;h.charges=0;
    if(id==='emberfrost'){e.fire=2;e.chill=3;}
    if(id==='emberstorm')e.fire=2;
    if(id==='froststorm')e.chill=2;
    if(id==='bellbell'){
      assert.equal(playHarmony(g,trigger),false);assert.equal(playHarmony(g,trigger),false);
      g.shoot(h,1,3,1,0xff2233,{enemy:true,life:2,r:.15});
    }
    assert.ok(playHarmony(g,trigger));
    assert.equal(h.chords,1);
    if(id==='emberember')assert.equal(g.fields[0].kind,'fire');
    if(id==='frostfrost')assert.ok(e.freeze>0&&f.freeze>0&&h.shield>0);
    if(id==='stormstorm')assert.ok(e.hp<e.maxHp&&f.hp<f.maxHp&&g.effects.filter(x=>x.kind==='lightning').length>=4);
    if(id==='bellbell')assert.ok(e.stun>0&&!g.projectiles[0].enemy);
    if(id==='emberfrost')assert.ok(!e.fire&&!e.chill&&e.hp<f.hp);
    if(id==='emberstorm')assert.ok(e.hp<e.maxHp&&f.fire>0);
    if(id==='emberbell')assert.ok(h.hp>g.stats.maxHp-35&&e.fire===2);
    if(id==='froststorm')assert.ok(e.freeze>0&&f.hp<f.maxHp);
    if(id==='frostbell')assert.ok(h.shield>0&&h.charges===2);
    if(id==='stormbell')assert.ok(h.resonance>=22&&e.hp<e.maxHp);
  });
}
test('a three-part sword spin activates its inscription only once',()=>{
  const g=markAndEnter('storm','storm');
  for(let n=0;n<41;n++)g.step(1/60,{tech:n===0});
  assert.equal(g.hero.chords,1);
});
test('a pledge applies to one fight only and defeating a master cancels its warning',()=>{
  let g=forge();
  g.modal='';g.gateway();g.attune('ember');
  assert.ok(pledge(g));g=unpack(pack({},g)).game;
  assert.ok(g.pledged);g.travel(1);
  assert.ok(g.room.ordeal);assert.equal(g.pledged,false);
  const masters=g.foes.filter(e=>e.crucible);
  assert.equal(masters.length,2);
  for(const e of masters){e.eliteTimer=0;e.born=0;brain(g,e,.05);}
  assert.ok(g.marks.some(m=>m.kind==='lane'));assert.ok(g.marks.some(m=>m.kind==='ring'));
  for(const e of masters)damage(g,e,9000);
  assert.equal(g.counts.elites,0);
  pulseFields(g,.056);
  assert.ok(!g.marks.some(m=>masters.some(e=>e.id===m.owner)));
  g.foes=[];g.finishRoom();
  assert.equal(g.hero.enamel,3);assert.equal(g.hero.ordeals,1);
  assert.ok(g.drops.at(-1).item.tier>=2);
  g.gateway();g.travel(0);assert.ok(!g.room.ordeal);
});
test('nine opt-in challenges, all three rescues and bosses can coexist',()=>{
  const {game:g,win}=drive({seed:108518,gear:'staff',element:'frost',path:2,pets:['moth','newt','rook'],forge:['frost','storm'],hardPath:true});
  assert.ok(win);assert.equal(g.hero.ordeals,9);assert.equal(g.hero.rescues,3);
  assert.ok(g.hero.inscriptions>=2&&g.hero.chords>0);
  assert.equal(g.hero.bosses,3);
  assert.equal(g.history.filter(r=>r.ordeal).length,9);
});
