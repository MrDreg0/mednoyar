// Replay trusted Mednoyar source archives on the command line. A driver
// is code, not a save: only use checked, local copies of a tagged release.
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {unpack,archiveTag,emptyBook} from '../src/game/storage.js';
import {VERSION} from '../src/game/run.js';

const extended=process.argv.includes('--extended');
const dirs=process.argv.slice(2).filter(v=>v!=='--extended');
if(!dirs.length)dirs.push('.');
await mkdir('output/checkpoints',{recursive:true});
for(const dir of dirs){
  const load=relative=>import(pathToFileURL(join(resolve(dir),relative)).href);
  const {VERSION:v}=await load('src/game/run.js');
  assert.ok(v>=1&&v<=VERSION);
  const {drive}=await load('tests/driver.mjs');
  let total=0,gate=null;
  const id=v===11?'2.0':'1.'+(v-1);
  const times={};
  const profiles=[{seed:848131773,path:2,river:'111',forge:['frost','storm'],hardPath:true}];
  if(extended)profiles.push(
    {seed:4294967295,path:1,danger:4,river:'010',forge:['ember','bell'],element:'storm'},
    {seed:12121,path:0,danger:10,river:'101',forge:['frost','ember'],element:'ember'},
    {seed:27708,path:3,assist:true,river:'000',element:'frost'});
  for(const profile of profiles)for(const gear of ['sword','pike','crossbow',...(v>=3?['staff']:[])]){
    const element=profile.element||{sword:'ember',pike:'frost',crossbow:'storm',staff:'frost'}[gear];
    let next=0,last='',n=0;
    const {win,game}=drive({...profile,gear,element,pets:['rook','moth','newt'],onStep(g){
        if(g.over)return;
        if(profile===profiles[0]&&g.stage===12&&g.clear&&!g.modal&&gear===(v>=3?'staff':'pike'))gate=g.snapshot();
        if(g.time<next&&g.modal===last)return;
        last=g.modal;next=g.time+.879;n++;
        const journey=JSON.parse(g.snapshot());
        assert.equal(journey.version,v);
        const {game:r}=unpack(JSON.stringify({format:archiveTag,version:v,profile:emptyBook(),journey}));
        assert.equal(r.time,g.time);assert.equal(r.stage,g.stage);
        assert.equal(r.hero.hp,g.hero.hp);assert.equal(r.hero.vow,g.hero.vow);
        assert.equal(r.random.state(),g.random.state());
        r.step(1/60,{attack:true});
        assert.ok(Number.isFinite(r.hero.x+r.hero.z+r.hero.hp));
      }});
    if(profile===profiles[0])assert.ok(win);
    else assert.ok(win||game.over,'simulation timed out with seed '+profile.seed);
    times[gear]=(times[gear]||0)+n;total+=n;
  }
  assert.ok(gate);
  const file='output/checkpoints/v'+id+'.json';
  await writeFile(file,gate);
  console.log(id,'•',profiles.length*Object.keys(times).length,'runs •',total,'validated snapshots',times,'• final gate',file);
}
