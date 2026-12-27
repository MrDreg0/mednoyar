// Walk a cleared room using only keyboard, wheel and viewport events.
// The same route can run inside an uninterrupted game or from a fixture.
import assert from 'node:assert/strict';
import {keys as saveKeys} from '../src/game/storage.js';
import {Flow,walls,safePoint} from '../src/game/rooms.js';
import {RX,RZ,DX,DZ,dist} from '../src/math.js';
import {sampleFrame} from './test-files.mjs';

export function arrows(a){
  const x=Math.sin(a),z=Math.cos(a),left=x*RX+z*RZ,down=x*DX+z*DZ,k=[];
  if(Math.abs(left)>.38)k.push(left<0?'a':'d');
  if(Math.abs(down)>.38)k.push(down<0?'w':'s');
  return k;
}

export async function boundaries({p,read,keys,shot,full=true,baseline=false,tour=true}){
  const key=k=>p.keyboard.press(k),pause=ms=>p.waitForTimeout(ms),original=p.viewportSize();
  const first=(await read()).run,stage=first.stage,flow=new Flow(first.room);
  const prefix=tour?'room'+String(stage).padStart(2,'0')+'-':'';
  assert.ok(first.clear&&!first.modal);
  let black=0,samples=0;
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
      await keys(arrows(flow.towards(g.hero,point)));await pause(63);
    }
    await keys();
    const g=(await read()).run;
    assert.ok(dist(g.hero,point)<.65,'corner missed '+JSON.stringify([x,z,g.hero.x,g.hero.z]));
  };
  await p.setViewportSize({width:1440,height:900});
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
  await p.setViewportSize(original);
  assert.equal(samples,full?13:7);
  return {black,samples};
}
