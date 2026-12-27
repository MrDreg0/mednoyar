// Full combat simulation, without a renderer or modified game state.
// The driver reacts once a tick. These statistics measure game rules, not a
// typical player's duration or probability of winning.
import {drive} from '../tests/driver.mjs';
import {rng} from '../src/math.js';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const results=[],random=rng(42321629);
const runs=Number(process.env.RUNS||9);
const seeds=Array.from({length:runs},()=>random.int(1,0x7fffffff));
const profiles=[
  ['strikes only',{skill:0}],['normal',{}],['gentle',{assist:true}],
  ['I',{danger:1}],['IV',{danger:4}],['VII',{danger:7}],['X',{danger:10}]
];
for(const [id,options] of profiles){
  const rows=[];
  for(let i=0;i<runs;i++){
    const gear=['sword','pike','crossbow'][i%3],element=['ember','frost','storm'][Math.floor(i/3)%3];
    const path=(i+Math.floor(i/3))%3,seed=seeds[i];
    let potions=0,lastPotions=0,minHP=1,damage=0,prev=0;
    const {game:g,win,stage,time,kills,revives}=drive({seed,gear,element,path,...options,onStep:r=>{
      const h=r.hero;
      if(h.potions<lastPotions)potions++;
      lastPotions=h.potions;
      if(prev>h.hp)damage+=prev-h.hp;
      prev=h.hp;
      minHP=Math.min(minHP,h.hp/r.stats.maxHp);
    }});
    const row={id,seed,gear,element,path,win,stage,level:g.hero.level,time:Math.round(time),kills,potions,revives,minHP:Math.round(minHP*100),damage:Math.round(damage),goal:g.room.goal};
    if(!g.over)console.log('Timeout',row,'hero',g.hero.x,g.hero.z,'foes',g.foes.map(e=>[e.type,e.x,e.z]),'loot',g.drops.length);
    row.timeout=!g.over;
    rows.push(row);results.push(row);
  }
  const avg=key=>Math.round(rows.reduce((a,b)=>a+b[key],0)*10/runs)/10;
  console.log(id,rows.filter(r=>r.win).length+'/'+runs,'wins • mean stage',avg('stage'),'time',avg('time'),'damage',avg('damage'),'potions',avg('potions'),'revives',avg('revives'),'minHP%',avg('minHP'));
}
await mkdir('output',{recursive:true});
await writeFile('output/balance.json',JSON.stringify(results,null,2));
assert.ok(results.every(r=>!r.timeout),'unresolved run');
assert.ok(results.some(r=>r.id==='normal'&&r.win));
assert.ok(results.some(r=>!r.win));


// Point of comparison for mana economy. Each row comes from a complete
// legal-input run. Faster reaction times make these upper-end estimates.
for(const element of ['ember','frost','storm']){
  const rows=seeds.map((seed,i)=>{
    const {game:g,win}=drive({gear:'staff',element,path:i%3,seed});
    assert.ok(g.over,'unresolved mage run');
    return {win,stars:g.hero.starCount,novas:g.hero.novaCount,hits:g.hero.starHits,time:g.time};
  });
  const avg=key=>Math.round(rows.reduce((a,b)=>a+b[key],0)*10/runs)/10;
  assert.ok(rows.some(r=>r.win&&r.novas>=3));
  console.log('mage',element,rows.filter(r=>r.win).length+'/'+runs,'wins • stars',avg('stars'),'supernovas',avg('novas'),'star hits',avg('hits'),'time',avg('time'));
}
