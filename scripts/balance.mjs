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

// The additional route is a commitment at the third gate. Include losses
// before the gate, and report them separately from deaths at the waterfront.
const portRuns=[];
for(const [id,options] of [
  ['normal',{}],
  ['no river rolls',{riverDodge:false}],
  ['oaths',{pets:['rook','newt','moth'],forge:['frost','storm'],hardPath:true}],
  ['V',{danger:5,forge:['bell','frost'],pets:['moth','moth','moth']}],
  ['X',{danger:10,forge:['storm','ember'],pets:['rook','rook','rook']}]
]){
  const rows=[];
  for(const [i,seed] of seeds.entries()){
    const gear=['staff','crossbow','pike','sword'][i%4];
    const element=['ember','frost','storm'][i%3];
    const river=(i%8).toString(2).padStart(3,'0');
    const phases=new Set();let first=0,damage=0,hp=0;
    const {game:g,stage,win,time,revives}=drive({seed,gear,element,river,path:i%3,...options,onStep(s){
      if(s.stage<=12)return;
      if(hp>s.hero.hp)damage+=hp-s.hero.hp;
      hp=s.hero.hp;
      if(s.stage!==16)return;
      first||=s.time;
      if(s.boss)phases.add(s.boss.phase);
    }});
    assert.ok(g.over,'unresolved journey '+[id,seed,gear,river,stage].join('/'));
    const row={id,seed,gear,element,river,win,stage,revives,damage:Math.round(damage),
      riverTime:g.baseTime?Math.round(time-g.baseTime):null,finalTime:first?Math.round(time-first):null,
      phases:[...phases],boats:g.tide?.convoy.length||0,level:g.hero.level};
    rows.push(row);portRuns.push(row);
  }
  const deep=rows.filter(r=>r.riverTime!==null),won=rows.filter(r=>r.win);
  const avg=(a,k)=>Math.round(a.reduce((s,r)=>s+r[k],0)/Math.max(1,a.length));
  console.log('river',id,'departures',deep.length+'/'+runs,'wins',won.length,'incoming damage',avg(deep,'damage'),
    'extension (s)',avg(won,'riverTime'),'last boss (s)',avg(won,'finalTime'),'three phases',won.filter(r=>r.phases.length===3).length,'both boats',won.filter(r=>r.boats===2).length);
  if(id==='normal')assert.ok(won.length);
}
await writeFile('output/river-balance.json',JSON.stringify(portRuns,null,2));

// Compare the tower at each end of the difficulty curve. Every profile
// starts from the belfry with each of the fifteen class/element pairs.
if(process.argv.includes('--extended')){
  const {vows,elements}=await import('../src/game/catalog.js');
  const ascents=[];
  const veteran={pets:['rook','moth','newt'],duels:['boar','owl','kite'],forge:['storm','frost'],hardPath:true};
  const aggregate=rows=>rows.reduce((a,r)=>a+r,0);
  const mean=rows=>Math.round(aggregate(rows)/Math.max(1,rows.length));
  for(const [label,options] of [
    ['no echo',{echo:false}],['first climb',{}],['Fracture V',{danger:5,...veteran}],
    ['Fracture X',{danger:10,...veteran}],['X with the Key',{danger:10,...veteran,memory:'key'}]
  ]){
    const rows=[];
    for(const [j,[heroClass,{gear}]] of Object.entries(vows).entries()){
      for(const [k,element] of Object.keys(elements).entries()){
        const n=3*j+k,seed=seeds[n%seeds.length],spire=(n%8).toString(2).padStart(3,'0');
        let lost=0,last=0,atGate=0,atRoof=0;
        const phases=new Set();
        const {game:g,stage,win,time,revives}=drive({heroClass,gear,element,seed,spire,path:n%3,...options,
          onStep(s){
            if(s.stage<=12)return;
            atGate||=s.time;
            lost+=Math.max(0,last-s.hero.hp);last=s.hero.hp;
            if(s.stage!==16)return;
            atRoof||=s.time;
            if(s.boss)phases.add(s.boss.phase);
          }});
        assert.ok(g.over,'unfinished tower run '+[label,heroClass,element,seed,spire,stage].join('/'));
        if(win){
          assert.equal(phases.size,3);
          if(options.echo===false)assert.equal(g.hero.reprises+g.sky.saved,0);
        }
        const row={label,heroClass,element,seed,spire,stage,win,revives,minutes:g.sky?.saved||0,
          echo:g.hero.reprises,actions:g.hero.replayed,damage:Math.round(lost),
          climb:atGate?Math.round(time-atGate):null,boss:atRoof?Math.round(time-atRoof):null};
        rows.push(row);ascents.push(row);
      }
    }
    const deep=rows.filter(r=>r.climb!==null),won=deep.filter(r=>r.win);
    console.log('spire',label,'at gate',deep.length,'wins',won.length,'of',rows.length,
      'mean HP lost',mean(deep.map(r=>r.damage)),'climb (s)',mean(won.map(r=>r.climb)),
      'last boss (s)',mean(won.map(r=>r.boss)),'minutes',aggregate(won.map(r=>r.minutes)),'of',won.length*2);
    assert.ok(won.length>0,'no tower wins for '+label);
  }
  await writeFile('output/spire-balance.json',JSON.stringify(ascents,null,2));
}
