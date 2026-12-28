import {session,expected,testLanguage} from './session.mjs';
import {receive} from './test-files.mjs';
import {keys} from '../src/game/storage.js';
import {VERSION} from '../src/game/run.js';
import {copyFile,mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

let exported,older,reference;
const target=process.argv.includes('--standalone')?'release/Mednoyar.html':'dist/index.html';
const previous=process.argv[process.argv.indexOf('--from')+1];
const migrate=process.argv.includes('--from');
const spire=process.argv.includes('--spire');
// Optional fixture exported by a historical project's own combat driver.
// This loads a run only in the disposable offline browser, before migration.
const gate=process.argv.includes('--at-gate')?JSON.parse(await readFile(process.argv[process.argv.indexOf('--at-gate')+1],'utf8')):null;
if(gate)assert.ok(migrate&&gate.version<VERSION&&gate.data.stage===12&&gate.data.clear&&!gate.data.modal);
const testSeed=gate?.data.seed??403097;
await mkdir('output/playwright',{recursive:true});
process.env.BUILD=migrate?'output/playwright/transferred-game.html':target;
if(migrate)await copyFile(previous,process.env.BUILD);
await session(async({page:p,shot})=>{
  const click=act=>p.locator('[data-act="'+act+'"]:visible').last().click({timeout:45000});
  const key=k=>p.keyboard.press(k);
  const read=name=>p.evaluate(k=>localStorage.getItem(k),name);
  const readActive=async()=>JSON.parse(await read(keys().journey));
  const wait=ms=>p.waitForTimeout(ms);
  const play=()=>p.locator('#play').waitFor({state:'visible'});
  const archive=async()=>{
    const raw=await receive(p),content=JSON.parse(raw);
    assert.equal(content.journey.data.seed,testSeed);
    return raw;
  };
  const load=async file=>{
    const chooser=p.waitForEvent('filechooser');
    await click('import');await (await chooser).setFiles(file);
    await wait(200);
  };
  if(gate){
    await p.evaluate(([k,s])=>localStorage.setItem(k,s),[keys(gate.version).journey,JSON.stringify(gate)]);
    await p.reload();await play();
    await click('play');await wait(359);await key('Escape');await click('savequit');await play();
    const data=JSON.parse(await read(keys(gate.version).journey)).data;
    assert.equal(data.seed,testSeed);assert.ok(data.clear&&data.stage===12&&data.time>gate.data.time);
    console.log('Historical build loaded and saved its own third-gate snapshot.');
  }else{
    await click('character');await p.locator('#worldNumber').fill(String(testSeed));
    await click('play');await wait(360);
    await p.keyboard.down('d');await wait(466);await p.keyboard.up('d');
    await key('Escape');await click('savequit');await play();
  }
  if(migrate){
    const version=await p.evaluate(()=>Math.max(...Object.keys(localStorage).filter(k=>k.startsWith('mednoyar.journey.')).map(k=>Number(k.split('.').at(-1)))));
    assert.ok(version>=1&&version<VERSION);
    const old=await read(keys(version).journey),g=JSON.parse(old);
    if(version>=2&&process.argv.includes('--fresh')){
      await click('chronicle');older=await archive();await key('Escape');
      assert.deepEqual(JSON.parse(older).journey.data.hero,g.data.hero);
    }
    await copyFile(target,process.env.BUILD);
    await p.reload();await play();
    assert.equal(await read(keys(version).journey),old);
    const current=await readActive();
    assert.equal(current.version,VERSION);
    assert.equal(current.data.seed,g.data.seed);assert.equal(current.data.hero.x,g.data.hero.x);
    assert.equal(current.data.time,g.data.time);
    console.log('Old file preserved, migrated v'+version+' to v'+VERSION+' at same URL.');
  }
  const initial=await readActive();
  await click('chronicle');
  const raw=await archive();
  exported=raw;reference=initial;
  const content=JSON.parse(raw);
  assert.equal(content.version,VERSION);
  assert.deepEqual(content.journey.data.hero,initial.data.hero);
  assert.equal(content.journey.state,initial.state);
  assert.equal(content.journey.data.time,initial.data.time);
  assert.deepEqual(content.journey.data.room,initial.data.room);
  await key('Escape');await click('restart');await click('abandon');
  await p.locator('#worldNumber').fill('272727');await click('play');await wait(567);
  await key('Escape');await click('savequit');await click('chronicle');
  const copy={name:'Saved.json',mimeType:'application/json',buffer:Buffer.from(raw)};
  await load({...copy,buffer:Buffer.from('{"format":"broken"}')});
  assert.match(await p.locator('.panel h1').innerText(),expected(/Invalid Save/,/не подходит/));
  assert.equal((await readActive()).data.seed,272727);
  await key('Escape');await load(copy);await shot('confirm');
  await key('Escape');
  assert.equal((await readActive()).data.seed,272727);
  await load(copy);await click('adopt');await p.reload();await play();
  const restored=await readActive();
  assert.equal(restored.data.seed,initial.data.seed);
  assert.deepEqual(restored.data.hero,initial.data.hero);
  await click('play');await wait(332);await key('Escape');
  assert.ok((await readActive()).data.time>initial.data.time);
  console.log('Export, reject malformed input, cancel, confirm, reload and continue passed.');
},{name:'transfer',width:1280,height:720,limit:300});

if(process.argv.includes('--fresh')){
  process.env.BUILD=target;
  await session(async({page:p,shot})=>{
    const click=act=>p.locator('[data-act="'+act+'"]:visible').last().click({timeout:45000});
    const journey=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),keys().journey);
    assert.equal(await journey(),null);
    const destination=process.argv.includes('--switch-language')?expected('ru','en'):testLanguage;
    if(destination!==testLanguage)await click('language:'+destination);
    await click('chronicle');
    const chooser=p.waitForEvent('filechooser');await click('import');
    await (await chooser).setFiles({name:'Earlier.json',mimeType:'application/json',buffer:Buffer.from(older||exported)});
    await click('adopt');await p.reload();
    const imported=await journey();
    assert.equal(await p.locator('html').getAttribute('lang'),destination);
    assert.equal(await p.locator('#play').innerText(),destination==='ru'?'Продолжить':'Continue');
    assert.equal(imported.version,VERSION);
    assert.equal(imported.data.seed,testSeed);
    assert.deepEqual(imported.data.hero,reference.data.hero);
    assert.equal(imported.state,reference.state);
    await click('play');await p.waitForTimeout(437);await p.keyboard.press('Escape');
    assert.ok((await journey()).data.time>imported.data.time);
    await shot('resumed');
    if(gate){
      await p.keyboard.press('Escape');await p.keyboard.press('g');
      await p.locator('[data-act="descend"]:visible').waitFor({timeout:20000});
      await p.keyboard.press(spire?'3':'2');
      await p.locator('[data-act="route:0"]:visible').waitFor({timeout:20000});
      await p.keyboard.press('1');await p.waitForTimeout(866);await p.keyboard.press('Escape');
      const final=await journey();
      assert.equal(final.data.stage,13);assert.equal(final.data.room.goal,spire?'hands':'lights');
      assert.ok(final.data.recorded&&(spire?final.data.sky&&final.data.tape.frames.length>2:final.data.tide.lanterns.length===3));
      const profile=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),keys().book);
      assert.equal(profile.wins,1);assert.equal(profile.returns,0);
      console.log('The migrated final gate opened the',spire?'tower.':'river.','City win recorded once.');
      await shot(spire?'tower':'waterfront');
    }
    console.log('Fresh isolated profile imported v'+JSON.parse(older||exported).version+' and resumed in v'+VERSION);
  },{name:'transfer-new',width:1280,height:720,limit:200});
}
