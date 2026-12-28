// Optional 2.1 release check. Supply a trusted, unpacked Mednoyar 2.0
// source archive. Both drivers use the same actions at 60 simulation Hz.
// No browser, user saves or audio are involved.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {drive} from '../tests/driver.mjs';
import {selectLanguage,tr} from '../src/locale/index.js';

const folder=process.argv[2];
assert.ok(folder,'Pass the path to an unpacked Mednoyar 2.0 source archive');
const pkg=JSON.parse(await readFile(resolve(folder,'package.json'),'utf8'));
assert.equal(pkg.name,'mednoyar');
assert.equal(pkg.version,'2.0.0');
const {drive:previous}=await import(pathToFileURL(resolve(folder,'tests/driver.mjs')));
const digest=data=>createHash('sha256').update(data).digest('hex');

function sample(run,options){
  let ticks=0;
  const frames=[],notices=[];
  const result=run({...options,onStep(g){
    if(ticks++%180===0||g.modal||g.over)frames.push(digest(g.snapshot()));
    for(const {type,data} of g.events)if(type==='notice'){
      if(Array.isArray(data)){
        selectLanguage('en');
        assert.doesNotMatch(data.map(tr).join(''),/\p{Script=Cyrillic}|undefined|NaN/u);
        selectLanguage('ru');
        notices.push(data.map(tr).join(''));
      }else notices.push(data);
    }
  }});
  return {ticks,notices,frames,final:digest(result.game.snapshot()),won:result.win,stage:result.stage};
}

const starts=[['pilgrim','sword'],['mage','staff'],['lance','pike'],['scout','crossbow'],['monk','sword']];
let runs=0,frames=0,notices=0;
for(const [id,[heroClass,gear]] of starts.entries()){
  for(const [j,branch] of [{},{river:'001'},{spire:'011'}].entries()){
    const options={heroClass,gear,seed:848131773,path:2,element:['ember','storm','frost'][(id+j)%3],
      pets:['rook','moth','newt'],forge:['storm','frost'],duels:['owl','kite','boar'],...branch};
    const a=sample(previous,options),b=sample(drive,options);
    assert.deepEqual(a,b,heroClass+' differs from 2.0 in route '+j);
    assert.ok(a.won);
    runs++;frames+=a.frames.length;notices+=a.notices.length;
  }
}
console.log('Identical runs, snapshot digests and Russian notifications. Checked English notifications.',{runs,frames,notices});
