import {keys as saveKeys} from '../src/game/storage.js';
// Regression for the moving camera culling the screen-space pass. Get to
// the edges by playing the room. Measure the final composite, not the HUD.
import {session} from './session.mjs';
import {adopt,checkpoints,click,sampleFrame} from './test-files.mjs';
import {Flow,walls,safePoint} from '../src/game/rooms.js';
import {nearest} from '../src/game/combat.js';
import {RX,RZ,DX,DZ,dist} from '../src/math.js';
import assert from 'node:assert/strict';

const baseline=process.argv.includes('--expect-cull');
const single=process.argv.includes('--standalone');
if(single)process.env.BUILD='release/Mednoyar.html';
const tour=process.argv.includes('--tour');
const full=process.argv.includes('--all-sizes');
const firstStage=Number(process.env.FIRST_ROOM||0),lastStage=Number(process.env.LAST_ROOM||16);
const saves=tour?checkpoints().cleared:null;
const name=tour?'camera-tour':baseline?'camera-before':'camera-after';
await session(async({page:p,shot})=>{
  const read=()=>p.evaluate(()=>inspectMednoyar());
  const key=k=>p.keyboard.press(k),pause=ms=>p.waitForTimeout(ms);
  const pressed=new Set();
  async function keys(list=[]){
    for(const k of pressed)if(!list.includes(k)){await p.keyboard.up(k);pressed.delete(k);}
    for(const k of list)if(!pressed.has(k)){await p.keyboard.down(k);pressed.add(k);}
  }
  const arrow=a=>{
    const x=Math.sin(a),z=Math.cos(a),left=x*RX+z*RZ,down=x*DX+z*DZ,k=[];
    if(Math.abs(left)>.38)k.push(left<0?'a':'d');
    if(Math.abs(down)>.38)k.push(down<0?'w':'s');
    return k;
  };
  let black=0,samples=0;
  async function check(stage){
    const prefix=tour?'room'+String(stage).padStart(2,'0')+'-':'';
    if(tour)await adopt(p,saves.get(stage));
    await click(p,'play');
    const first=(await read()).run,flow=new Flow(first.room);
    if(tour)assert.equal(first.stage,stage);
    for(let i=0;i<490;i++){
      const g=(await read()).run;
      if(g.clear)break;
      const h=g.hero,e=nearest(g,h,33,null,true)||nearest(g,h);
      if(e){
        const d=dist(e,h),cmd=d>1.7?arrow(flow.towards(h,e)):[];
        if(d<3.1)cmd.push('j');
        await keys(cmd);
        if(!h.techCd&&d<2.73)await key('k');
        if(h.hp<55)await key('r');
      }
      await pause(51);
    }
    await keys();assert.ok((await read()).run.clear);
    const b=walls(first.room,first.hero.r);
    const corners=[[b.right,b.front],[b.right,b.back],[b.left,b.back],[b.left,b.front]];
    const measure=async label=>{
      await pause(336);await key('h');await pause(145);
      const brightness=await sampleFrame(p);
      const view=await read(),h=view.run.hero;
      const dark=brightness.avg<8||brightness.percent<8;
      if(dark)black++;
      samples++;
      console.log(prefix+label,Math.round(h.x*10)/10,Math.round(h.z*10)/10,'mean luminance',brightness.avg,'visible%',brightness.percent,'calls',view.draws);
      if(dark||(!tour||stage===16)&&['corner0','corner2','return'].includes(label))await shot(prefix+label);
      await key('h');await pause(130);
    };
    const goto=async(x,z)=>{
      const point={x,z};
      for(let t=0;t<180;t++){
        const g=(await read()).run;
        if(dist(g.hero,point)<.37)break;
        await keys(arrow(flow.towards(g.hero,point)));await pause(63);
      }
      await keys();
      const g=(await read()).run;
      assert.ok(dist(g.hero,point)<.65,'corner missed '+JSON.stringify([x,z,g.hero.x,g.hero.z]));
    };
    await p.mouse.move(552,372);
    for(let i=0;i<8;i++)await p.mouse.wheel(0,-100);
    if(!baseline){
      const keyName=saveKeys().prefs;
      await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.zoom===1.42,keyName,{timeout:5000});
    }
    for(const [i,pt] of corners.entries()){
      await goto(...pt);
      await measure('corner'+i);
      if(full||i===0){
        await p.setViewportSize({width:1024,height:768});await measure('compact'+(full?i:''));
        await p.setViewportSize({width:1920,height:810});await measure('wide'+(full?i:''));
        await p.setViewportSize({width:1440,height:900});
      }
    }
    const home=safePoint(first.room,{x:0,z:3.65},first.hero.r+.3);
    await goto(home.x,home.z);await measure('return');
    if(tour){
      await key('Escape');await click(p,'savequit');
      await p.locator('#play').waitFor({state:'visible'});
      console.log('Finished camera route for',stage,first.room.title);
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
