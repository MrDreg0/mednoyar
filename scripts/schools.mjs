// Exercise every class against all three masters and with a mixed school.
// Use complete runs: equipment, locations and rewards come from play.
import assert from 'node:assert/strict';
import {drive} from '../tests/driver.mjs';
import {pack,unpack,emptyBook,recordProgress} from '../src/game/storage.js';
import {masks,maskKeys,rank} from '../src/game/masks.js';
import {vows} from '../src/game/catalog.js';
const seeds=process.argv.includes('--extended')?[848131773,137591,29085]:[848131773];
let snapshots=0,bouts=0,won=0,guards=0,seconds=0,finished=0,attempts=0;
const medals={},seen=new Set();
for(const seed of seeds)for(const [heroClass,{gear}] of Object.entries(vows)){
  for(const [n,duels] of [...maskKeys.map(key=>[key,key,key]),maskKeys].entries()){
    let next=0,at=0;
    const profile=emptyBook(),element=['frost','storm','ember'][(n+seed)%3];
    const {game,win}=drive({seed,heroClass,gear,element,duels,
      pets:['rook','moth','newt'],forge:['storm','frost'],hardPath:true,path:2,
      river:n===3?'000':'',
      onStep(g){
        const d=g.duel;
        if(d||g.hero.glass||g.hero.brand||g.hero.plumes||['court','verdict'].includes(g.modal)){
          if(d)at=d.elapsed;
          if(g.time>=next||g.modal){
            next=g.time+.34;
            recordProgress(profile,g);
            const copy=unpack(pack(profile,g)).game;
            assert.equal(copy.random.state(),g.random.state());
            assert.deepEqual(copy.hero.duels,g.hero.duels);
            assert.deepEqual(copy.duel,g.duel);
            if(d)seen.add(d.id+'-'+d.round);
            copy.step(1/60,{attack:true});snapshots++;
          }
        }
        if(g.modal==='verdict'){
          bouts++;seconds+=at;
          const b=g.hero.duels.at(-1);
          assert.ok(masks[b.id]);
          won+=Number(b.won);guards+=Number(b.countered);
          assert.equal(b.id,duels[Math.floor(g.stage/4)]);
          if(rank(g.hero,b.id)===3)medals[b.id]=(medals[b.id]||0)+1;
        }
      }});
    assert.ok(game.over);
    attempts++;finished+=Number(win);
    console.log(heroClass,element,duels.join('/'),game.modal,game.hero.duels.map(b=>b.won?b.countered?'*':'+':'-').join(''),game.hero.rites,'activations');
  }
}
for(const id of maskKeys){
  assert.ok(medals[id]>0);
  for(let k=0;k<3;k++)assert.ok(seen.has(id+'-'+k));
}
console.log({snapshots,bouts,won,guards,secondsPerDuel:+(seconds/bouts).toFixed(2),medals,finished,attempts});
