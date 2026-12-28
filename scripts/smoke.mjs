import {keys as saveKeys} from '../src/game/storage.js';
import {session,expected} from './session.mjs';
import assert from 'node:assert/strict';

const single=process.argv.includes('--standalone'),web=process.argv.includes('--web');
if(web)process.env.URL=process.env.URL||'http://127.0.0.1:4178/';
if(single)process.env.BUILD='release/Mednoyar.html';
await session(async ({page:p,shot})=>{
  const key=k=>p.keyboard.press(k);
  const get=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).data,saveKeys().journey);
  const click=async act=>p.locator('[data-act="'+act+'"]:visible').last().click({timeout:16000});
  const sleep=ms=>p.waitForTimeout(ms);
  await sleep(664);await shot('landing');
  await key('h');await sleep(400);await shot('world');await key('h');
  await click('settings');await sleep(175);await shot('settings');
  await key('Escape');await click('help');await shot('guide');await key('Escape');
  await p.locator('#play').click();
  await sleep(341);
  const first=await get();
  assert.equal(first.stage,0);
  await p.keyboard.down('d');await sleep(550);await p.keyboard.up('d');
  await p.keyboard.down('j');
  await key('k');
  await sleep(312);await shot('attack');
  await key('Space');
  await p.waitForFunction(()=>document.querySelector('#key-roll strong')?.textContent==='1',null,{timeout:4500});
  await sleep(1241);await shot('fight');
  await p.keyboard.up('j');await key('Escape');
  await sleep(200);await shot('paused');
  const playing=await get();
  assert.notEqual(playing.hero.x,first.hero.x);
  assert.ok(playing.time>first.time);
  await click('savequit');
  assert.match(await p.locator('#play').innerText(),expected(/Continue/,/Продолжить/));
  await p.reload();
  await p.waitForSelector('#play');
  await key('Enter');await sleep(224);
  const restored=await get();
  assert.equal(restored.seed,playing.seed);assert.equal(restored.stage,playing.stage);
  assert.ok(Math.abs(restored.hero.x-playing.hero.x)<.002);
  await key('i');await sleep(200);await shot('bag');await key('i');
  await p.keyboard.down('j');
  for(let i=0;i<42;i++){
    // Archers can keep their distance. Dash towards the nearest enemy
    // between attacks instead of assuming they will enter sword range.
    if(i%6===4)await key('Space');
    if(i%9===6)await key('r');
    await key('k');await key('e');await sleep(539);
    const text=await p.locator('#objective').innerText();
    if(text.includes(expected('Ring the bell','колоколу')))break;
  }
  await p.keyboard.up('j');await sleep(333);await shot('drops');
  assert.match(await p.locator('#objective').innerText(),expected(/Ring the bell/,/колоколу/));
  await key('g');await sleep(120);await shot('powers');await key('1');await sleep(140);await shot('map');
  await key('1');await sleep(912);await key('q');await sleep(567);await shot('act1');
  await key('Escape');
  const last=await get();
  assert.equal(last.stage,1);assert.equal(last.hero.element,'ember');
  console.log('Passed • start, movement, combat, pause, save, reload, inventory, loot, power, route, spell',last.hero.kills);
},{name:web?'site':single?'release':'entry',limit:320,width:+process.env.W||1440,height:+process.env.H||900});
