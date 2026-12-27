// End-to-end simulation. Every input comes through the ordinary Run API.
// The extended sweep takes all eight branches with each of the five vows.
import assert from 'node:assert/strict';
import {drive} from '../tests/driver.mjs';
import {vows,skyGifts} from '../src/game/catalog.js';
import {emptyBook,pack,recordProgress,unpack} from '../src/game/storage.js';

const extended=process.argv.includes('--extended');
const profiles=Object.entries(vows);
let snapshots=0,total=0,wins=0,minutes=0,cast=0,beats=0,solo=0,returns=0,keys=0;
const paths=new Set(),schools=new Set(),phases=new Set(),found=new Set();
for(let i=0;i<8;i++){
  const spire=i.toString(2).padStart(3,'0');
  for(const [j,[heroClass,{gear}]] of profiles.entries()){
    if(!extended&&j!==(i*2)%5)continue;
    const n=i+j,echo=n%5!==1,book=emptyBook();
    const seed=[848131773,32711,7836][n%3],element=['frost','ember','storm'][(2*i+j)%3];
    const memory=n%5===0?null:Object.values(skyGifts)[n%5-1];
    let next=0,first=true,revivals=0;
    const result=drive({seed,heroClass,gear,element,spire,path:2,echo,memory,
      danger:Math.floor(n/6),duels:['boar','owl','kite'],forge:['frost','storm'],pets:['rook','moth','newt'],hardPath:true,
      onStep(g){
        if(g.stage>=12)recordProgress(book,g);
        if(g.over||!g.sky&&!g.tape?.actor&&g.modal!=='crossing')return;
        const lock=g.sky?.lock;
        if(g.boss&&g.sky)phases.add(g.boss.phase);
        if(!g.modal&&g.time<next)return;
        next=g.time+(g.sky?.lock?.imprinted ? .094 : g.sky?.twin ? .214 : .438);
        const file=pack(book,g),copy=unpack(file).game;
        assert.equal(copy.random.state(),g.random.state());
        assert.equal(copy.stage,g.stage);
        if(g.sky){
          assert.deepEqual(copy.sky,g.sky);
          revivals=Math.max(revivals,g.sky.rebirths);
          if(first){assert.equal(copy.hero.vow,heroClass);first=false;}
        }
        if(g.tape)assert.deepEqual(JSON.stringify(copy.tape),JSON.stringify(g.tape));
        assert.ok(file.length<165000);
        if(lock)assert.ok(copy.boss);
        copy.step(1/60,{attack:true});snapshots++;
      }});
    const {game:g}=result;
    total++;assert.ok(g.over,heroClass+' stuck in '+g.room.title);
    if(result.win){
      wins++;minutes+=g.sky.saved;returns+=revivals;
      assert.equal(book.wins,1);assert.equal(book.summits,1);assert.equal(book.returns,0);
      assert.equal(book.medals[heroClass].spire,g.danger);assert.equal(book.saved,g.sky.saved);
      assert.ok(book.found.includes('key'));
      if(echo)assert.ok(g.hero.reprises&&g.hero.replayed);
      else {solo++;assert.equal(g.hero.reprises,0);assert.equal(g.sky.saved,0);}
      paths.add(spire);schools.add(heroClass);
      if(memory==='key')keys++;
      for(const k of g.discoveries)found.add(k);
      cast+=g.hero.reprises;beats+=g.hero.replayed;
    }
    console.log(heroClass,element,spire,memory||'none','danger',g.danger,g.modal,'echoes',g.hero.reprises,
      'minutes',g.sky?.saved,'revivals',revivals,'seconds',result.summary.slice(13).map(r=>r[2]));
  }
}
assert.equal(paths.size,8);assert.equal(schools.size,5);assert.equal(phases.size,3);
assert.ok(solo>0&&keys>0&&Object.values(skyGifts).every(k=>found.has(k)));
console.log({snapshots,total,wins,solo,minutes,cast,beats,returns,keys});
