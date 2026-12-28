import {keys as saveKeys} from '../src/game/storage.js';
// Exercise pointer targeting and pickup through visible controls, with a
// real world number entered through the hero screen.
import {session,expected} from './session.mjs';
import {RX,RZ,DX,DZ,TILT,UP,dist} from '../src/math.js';
import assert from 'node:assert/strict';
import {Flow} from '../src/game/rooms.js';
const single=process.argv.includes('--standalone');
if(single)process.env.BUILD='release/Mednoyar.html';
const project=(t,p,y=0)=>{
  const x=p.x-t.focus[0],z=p.z-t.focus[2];
  return [t.screen[0]*.5+(x*RX+z*RZ)*t.scale,t.screen[1]*.5+((x*DX+z*DZ)*TILT-(y-t.focus[1])*UP)*t.scale];
};
await session(async({page:p,shot,silentEngine})=>{
  const read=()=>p.evaluate(()=>inspectMednoyar());
  const key=k=>p.keyboard.press(k);
  const click=a=>p.locator('[data-act="'+a+'"]:visible').last().click({timeout:11000});
  const pause=ms=>p.waitForTimeout(ms);
  const wait=async modal=>p.waitForFunction(name=>inspectMednoyar().run.modal===name,modal,{timeout:9600});
  const onScreen=(x,y)=>x>2&&x<p.viewportSize().width-1&&y>2&&y<p.viewportSize().height-2;
  await click('character');
  await p.locator('#worldNumber').fill('848131773');
  await shot('character');await key('Enter');await pause(380);
  const first=await read();
  await p.keyboard.down('Tab');await pause(160);await shot('fight-map');await p.keyboard.up('Tab');
  assert.equal(first.run.seed,848131773);
  if(silentEngine){
    assert.equal(first.activeMusic,'');
    assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).audio,saveKeys().prefs),false);
  }else{
    await key('m');assert.equal((await read()).activeMusic,'');
    await key('m');await pause(470);
    assert.ok((await read()).player>0);
  }
  await p.mouse.move(435,285);await p.mouse.wheel(0,-100);
  await pause(178);
  const r=await read();assert.ok(r.scale>first.scale);
  await p.mouse.wheel(0,100);
  await p.keyboard.down('d');await pause(592);await p.keyboard.up('d');
  const flow=new Flow(first.run.room),moving=new Set();
  const move=async keys=>{
    for(const k of moving)if(!keys.includes(k)){await p.keyboard.up(k);moving.delete(k);}
    for(const k of keys)if(!moving.has(k)){await p.keyboard.down(k);moving.add(k);}
  };
  let cleared=false,rightClicked=false;
  for(let i=0;i<220;i++){
    const v=await read(),g=v.run,h=g.hero;
    if(g.clear){cleared=true;break;}
    const target=g.foes.sort((a,b)=>dist(a,h)-dist(b,h))[0];
    if(!target){await pause(76);continue;}
    const d=dist(h,target);
    const a=flow.towards(h,target),u=Math.sin(a),w=Math.cos(a);
    const dx=u*RX+w*RZ,dy=u*DX+w*DZ,keys=[];
    if(d>1.88&&Math.abs(dx)>.382)keys.push(dx>0?'d':'a');
    if(d>1.88&&Math.abs(dy)>.382)keys.push(dy>0?'s':'w');
    await move(keys);
    const [x,y]=project(v,target,target.scale*1.321);
    if(onScreen(x,y)){
      await p.mouse.move(x,y);
      if(d<3.11&&!h.techCd){
        await p.mouse.click(x,y,{button:'right'});
        rightClicked=true;
      }
      if(!h.attackCd&&d<3.625)await p.mouse.click(x,y);
    }
    await pause(83);
  }
  await move([]);
  if(!cleared){await shot('aim-error');throw Error('Did not finish by mouse');}
  assert.ok(rightClicked);await pause(766);
  await p.keyboard.down('Tab');await pause(178);await shot('chart');await p.keyboard.up('Tab');
  await shot('drops');
  const t=await read(),h=t.run.hero;
  const drop=t.run.drops.sort((a,b)=>dist(b,h)-dist(a,h)).find(d=>onScreen(...project(t,d,.405)));
  assert.ok(drop);
  await p.mouse.click(...project(t,drop,.405));
  await wait('loot');await shot('pickup');
  assert.match(await p.locator('[data-act="take:bag"] span').first().innerText(),expected(/^Store\b/,/^В сумку/));
  const found=await read();
  assert.equal(found.run.inspect,drop.id);assert.ok(dist(found.run.hero,drop)<1.822);
  await click('take:equip');await key('i');await wait('bag');await shot('wear');
  assert.equal((await read()).run.hero.equip[drop.item.slot].id,drop.id);
  await key('i');await key('g');await wait('element');await click('element:ember');
  await wait('map');await key('i');await wait('bag');
  await key('Escape');await wait('map');
  await key('1');await pause(741);await key('Escape');
  const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKeys().journey);
  assert.equal(saved.data.stage,1);assert.equal(saved.data.hero.element,'ember');
  await click('savequit');await p.reload();await p.locator('#play').click();
  await pause(244);
  assert.equal((await read()).run.stage,1);
  await key('Escape');await click('restart');await click('abandon');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),saveKeys().journey),null);
  await key('Escape');
  console.log('Passed pointer attacks, aimed technique, camera wheel, mute, world choice, map, loot walk, equip, pause, save, load and abandon');
},{name:single?'pointer-one':'pointer',width:+process.env.W||1280,height:+process.env.H||720,watch:true,limit:180});
