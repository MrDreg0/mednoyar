import {arrows,boundaries} from './corners.mjs';
// Regression for the moving camera culling the screen-space pass. Get to
// the edges by playing the room. Measure the final composite, not the HUD.
import {session} from './session.mjs';
import {adopt,checkpoints,spireCheckpoints,click} from './test-files.mjs';
import {Flow} from '../src/game/rooms.js';
import {nearest} from '../src/game/combat.js';
import {dist} from '../src/math.js';
import assert from 'node:assert/strict';
import {tr} from '../src/locale/index.js';

const baseline=process.argv.includes('--expect-cull');
const single=process.argv.includes('--standalone');
if(single)process.env.BUILD='release/Mednoyar.html';
const spire=process.argv.includes('--spire');
const tour=spire||process.argv.includes('--tour');
const full=process.argv.includes('--all-sizes');
const firstStage=Number(process.env.FIRST_ROOM||(spire?13:0)),lastStage=Number(process.env.LAST_ROOM||16);
const saves=spire?spireCheckpoints().cleared:tour?checkpoints().cleared:null;
const name=spire?'camera-spire':tour?'camera-tour':baseline?'camera-before':'camera-after';
await session(async({page:p,shot})=>{
  const read=()=>p.evaluate(()=>inspectMednoyar());
  const key=k=>p.keyboard.press(k),pause=ms=>p.waitForTimeout(ms);
  const pressed=new Set();
  async function keys(list=[]){
    for(const k of pressed)if(!list.includes(k)){await p.keyboard.up(k);pressed.delete(k);}
    for(const k of list)if(!pressed.has(k)){await p.keyboard.down(k);pressed.add(k);}
  }
  let black=0,samples=0;
  async function check(stage){
    if(tour)await adopt(p,saves.get(stage));
    await click(p,'play');
    const first=(await read()).run,flow=new Flow(first.room);
    if(tour)assert.equal(first.stage,stage);
    for(let i=0;i<490;i++){
      const g=(await read()).run;
      if(g.clear)break;
      const h=g.hero,e=nearest(g,h,33,null,true)||nearest(g,h);
      if(e){
        const d=dist(e,h),cmd=d>1.7?arrows(flow.towards(h,e)):[];
        if(d<3.1)cmd.push('j');
        await keys(cmd);
        if(!h.techCd&&d<2.73)await key('k');
        if(h.hp<55)await key('r');
      }
      await pause(51);
    }
    await keys();assert.ok((await read()).run.clear);
    const result=await boundaries({p,read,keys,shot,full,baseline,tour});
    black+=result.black;samples+=result.samples;
    if(tour){
      await key('Escape');await click(p,'savequit');
      await p.locator('#play').waitFor({state:'visible'});
      console.log('Finished camera route for',stage,tr(first.room.title));
    }
  }
  if(tour){
    for(let i=firstStage;i<=lastStage;i++)await check(i);
    assert.equal(samples,(lastStage-firstStage+1)*(full?13:7));
  }else await check(0);
  if(baseline)assert.ok(black>0,'expected a known failure in v1.0');
  else assert.equal(black,0);
  console.log('Reached four corners with keyboard and returned, frames sampled:',samples,'black frames:',black);
},{name,watch:true,width:1440,height:900,limit:tour?2200:148});
