// A separate engine check for desktop WebKit. Its disposable profile has
// audio disabled before any application code runs. No Safari profile is used.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {webkit} from 'playwright';
import {adopt,checkpoints,click,receive,visible} from './test-files.mjs';
import {keys} from '../src/game/storage.js';
const out='output/playwright';
await mkdir(out,{recursive:true});
const browser=await webkit.launch({headless:true,timeout:90000});
try{
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  // Keep every remote URL blocked. Some WebKit builds also disable file:
  // navigation when the protocol's global offline flag is enabled.
  await context.route(/^https?:/,route=>route.abort());
  const k=keys();
  await context.addInitScript(key=>{
    localStorage.setItem(key,JSON.stringify({audio:false,fx:0,music:0}));
  },k.prefs);
  const p=await context.newPage(),errors=[];
  const shot=id=>p.screenshot({path:out+'/webkit-'+id+'.png'});
  const press=key=>p.keyboard.press(key);
  const wait=ms=>p.waitForTimeout(ms);
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.data,k.journey);
  p.on('pageerror',e=>errors.push(e.message.slice(0,430)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected remote connection');});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,430));});
  const ready=async()=>{
    await p.locator('#play').waitFor({state:'visible',timeout:35000});
    assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.audio,k.prefs),false);
    assert.ok(await p.evaluate(()=>document.querySelector('#field')?.getContext('webgl2')));
    // Existing preferences without a language key retain the Russian UI.
    assert.equal(await p.locator('html').getAttribute('lang'),'ru');
    await click(p,'settings');
    assert.match(await visible(p,'toggle:audio').innerText(),/Выкл/);
    await press('Escape');
  };
  try{
    await p.goto(pathToFileURL(resolve('release/Mednoyar.html')).href);
    await ready();await wait(450);await shot('start');
    await click(p,'character');await click(p,'vow:mage');await click(p,'play');
    const init=await saved();
    assert.equal(init.hero.vow,'mage');
    await press('t');await p.keyboard.down('d');await p.keyboard.down('j');
    await wait(711);await p.keyboard.up('d');await p.keyboard.up('j');await press('k');
    await wait(182);await shot('star');await press('Escape');
    const archive=await receive(p);
    await click(p,'savequit');
    const before=await saved();
    assert.deepEqual(JSON.parse(archive).journey.data,before);
    assert.ok(before.time>init.time&&before.hero.x!==init.hero.x&&before.hero.starCount===1);
    await p.reload();await ready();await click(p,'play');await wait(451);
    await press('Escape');await click(p,'savequit');
    assert.ok((await saved()).time>before.time);
    console.log('WebKit',browser.version(),'offline title, mute, Stargazer, movement, combat and reload passed');
    const {milestones}=checkpoints();
    for(const goal of ['ferry','boss']){
      const raw=milestones.get(goal);
      await adopt(p,raw);await click(p,'play');await wait(488);await shot(goal);
      await press('Escape');await click(p,'savequit');
      const after=await saved();
      assert.ok(after.time>JSON.parse(raw).journey.data.time);
      assert.equal(after.room.goal,goal);
      console.log('WebKit imported and resumed',goal);
    }
    await adopt(p,archive);await p.reload();await ready();
    assert.deepEqual(await saved(),before);
    console.log('WebKit downloaded the active journey and restored it over a late checkpoint.');
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error('Browser diagnostics',errors.slice(0,3));
    await shot('check').catch(()=>{});throw e;
  }
}finally{await browser.close();}
