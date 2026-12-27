// No debug API. Start each oath using the same public buttons as a player.
// The only unlocks are a Chronicle exported from a simulated campaign.
import assert from 'node:assert/strict';
import {session} from './session.mjs';
import {adopt,checkpoints,click,visible,sampleFrame} from './test-files.mjs';
import {pack,keys,unpack} from '../src/game/storage.js';
import {vows} from '../src/game/catalog.js';
const {cleared}=checkpoints();
const completed=unpack(cleared.get(15));
assert.equal(completed.profile.voices,3);
process.env.BUILD='release/Mednoyar.html';
await session(async({page:p,shot,url})=>{
  assert.ok(url.startsWith('file:')&&!url.includes('?'));
  const wait=ms=>p.waitForTimeout(ms);
  const key=k=>p.keyboard.press(k);
  const act=name=>click(p,name);
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).data,keys().journey);
  const view=async name=>{
    await wait(420);
    const frame=await sampleFrame(p);
    assert.ok(frame.avg>=12&&frame.percent>=4,name+' '+JSON.stringify(frame));
    await shot(name);
  };
  const fit=async name=>{
    const issues=await p.evaluate(()=>{
      const errors=[];
      for(const el of document.querySelectorAll('.gallery .panel,.gallery .panel button,[data-portrait]')){
        const r=el.getBoundingClientRect();
        if(r.top<-.5||r.left<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+2)
          errors.push([el.className,r.x,r.y,r.right,r.bottom,el.scrollWidth-el.clientWidth]);
      }
      return errors;
    });
    if(issues.length)await shot('failure-'+name);
    assert.deepEqual(issues,[],name);
  };
  await act('character');await view('first');
  assert.equal(await p.locator('[data-portrait]').count(),5);
  assert.equal(await p.locator('.characters button:disabled').count(),3);
  await key('Escape');
  await adopt(p,pack(completed.profile,null));
  await act('character');
  assert.equal(await p.locator('.characters button:disabled').count(),0);
  for(const [width,height] of [[1024,640],[1280,720],[1920,810],[1440,900]]){
    await p.setViewportSize({width,height});await wait(295);
    await fit('roster-'+width);await shot('roster-'+width);
  }
  for(const [vow,def] of Object.entries(vows)){
    const select='vow:'+vow;
    await act(select);
    assert.equal(await visible(p,select).getAttribute('aria-pressed'),'true');
    await p.locator('#worldNumber').fill('848131773');
    await act('play');await wait(502);
    const start=await read();
    assert.equal(start.hero.vow,vow);assert.equal(start.seed,848131773);
    assert.equal(start.hero.equip.weapon.gear,def.gear);
    await p.keyboard.down('d');await p.keyboard.down('j');await wait(438);
    await p.keyboard.up('d');await p.keyboard.up('j');await key('k');
    await wait(113);await shot('play-'+vow);
    await key('i');await act('portrait');
    await view(vow);await fit(vow);
    assert.equal(await p.locator('.turntable [data-portrait]').getAttribute('data-portrait'),vow);
    await act('turn:right');await key('ArrowRight');await key('ArrowRight');await act('turn:right');
    await wait(649);await shot('back-'+vow);
    await key('Escape');await visible(p,'portrait').waitFor();
    await key('Escape');await wait(272);await key('Escape');await act('savequit');
    const after=await read();
    assert.ok(after.time>start.time&&after.hero.x!==start.hero.x);
    assert.deepEqual(after.hero.equip,start.hero.equip);
    await p.reload();await act('play');await wait(349);await key('Escape');
    assert.equal((await read()).hero.vow,vow);
    await act('restart');await act('abandon');
    console.log(vow,'selected, fought, inspected, turned, equipped as before, resumed.');
  }
  await key('Escape');await adopt(p,cleared.get(15));await act('play');
  await key('i');await act('portrait');
  for(const [width,height] of [[1024,640],[1280,720],[1440,900]]){
    await p.setViewportSize({width,height});await wait(210);
    await fit('late-'+width);
  }
  await view('late');
  const original=completed.game;
  await key('i');await key('i');await key('Escape');await act('savequit');
  const after=await read();
  assert.equal(after.hero.level,original.hero.level);assert.deepEqual(after.hero.equip,original.hero.equip);
  console.log('Full gear retained from a late river save. All portrait layouts fit.');
},{name:'oaths',width:1440,height:900,limit:350});
