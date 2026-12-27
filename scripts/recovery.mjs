// Simulate repeated context evictions in a disposable browser. There is no
// system-level GPU reset. Only this game's own WebGL canvas is affected.
import assert from 'node:assert/strict';
import {keys} from '../src/game/storage.js';
import {session} from './session.mjs';
import {adopt,checkpoints,click,sampleFrame,visible} from './test-files.mjs';

process.env.BUILD='release/Mednoyar.html';
const fresh=process.argv.includes('--fresh');
await session(async({page:p,shot})=>{
  const wait=ms=>p.waitForTimeout(ms);
  const key=k=>p.keyboard.press(k);
  const data=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).data,keys().journey);
  if(!fresh)await adopt(p,checkpoints().cleared.get(16));
  await click(p,'play');await wait(638);
  const original=await data();
  const stale=[];
  p.on('console',m=>{
    if(m.type()==='warning'&&/INVALID_OPERATION.*(delete|another context|this context)/i.test(m.text()))stale.push(m.text());
  });
  const evict=()=>p.evaluate(async()=>{
    const canvas=document.getElementById('field'),gl=canvas.getContext('webgl2');
    const ext=gl.getExtension('WEBGL_lose_context');
    if(!ext)return 'extension missing';
    const once=event=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Timed out waiting for '+event)),14000);
      canvas.addEventListener(event,()=>{clearTimeout(timer);resolve(gl.isContextLost());},{once:true});
    });
    const lost=once('webglcontextlost');ext.loseContext();
    const first=await lost;
    await new Promise(resolve=>setTimeout(resolve,440));
    const restored=once('webglcontextrestored');ext.restoreContext();
    return [first,await restored];
  });
  assert.deepEqual(await evict(),[true,false]);
  await visible(p,'savequit').waitFor({state:'visible',timeout:8000});
  const paused=await data();
  assert.equal(paused.stage,fresh?0:16);assert.equal(paused.seed,original.seed);
  assert.ok(paused.time>=original.time);
  await key('Escape');await p.keyboard.down('a');await wait(418);await p.keyboard.up('a');
  await key('h');await wait(240);
  for(const [width,height] of [[1440,900],[1024,640],[1920,810],[1280,720],[1440,900]]){
    await p.setViewportSize({width,height});await wait(329);
    const sample=await sampleFrame(p);
    assert.ok(sample.avg>8&&sample.percent>8,JSON.stringify(sample));
    console.log('Recovered',width,height,'brightness',sample.avg,'coverage',sample.percent);
  }
  await shot('restored');await key('h');
  assert.deepEqual(await evict(),[true,false]);
  await visible(p,'savequit').waitFor({state:'visible',timeout:8000});
  const second=await data();
  assert.ok(second.time>paused.time&&second.hero.x!==paused.hero.x);
  await key('Escape');await wait(320);await key('h');await wait(220);
  const frame=await sampleFrame(p);
  assert.ok(frame.avg>8&&frame.percent>8,JSON.stringify(frame));
  await key('h');await key('Escape');await click(p,'savequit');
  await p.reload();await p.locator('#play').waitFor({state:'visible'});
  await click(p,'play');await wait(387);await key('Escape');
  const next=await data();
  assert.ok(next.time>paused.time&&next.hero.x!==paused.hero.x);
  assert.equal(next.seed,original.seed);
  if(!fresh)assert.deepEqual(next.tide.convoy,original.tide.convoy);
  assert.deepEqual(stale,[]);
  console.log('Graphics context restored twice, room rendered after resize, gameplay and save resumed.');
},{name:'recovery',width:1440,height:900,limit:175});
