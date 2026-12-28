import {keys as saveKeys} from '../src/game/storage.js';
import assert from 'node:assert/strict';
import {session,expected} from './session.mjs';
import {sampleFrame} from './test-files.mjs';

const mage=process.argv.includes('--mage');
const single=process.argv.includes('--standalone');
if(single)process.env.BUILD='release/Mednoyar.html';
await session(async({page:p,shot,url})=>{
  const sizes=[[1024,640],[1280,720],[1280,800],[1366,768],[1440,900],[1920,1080],[1920,810]];
  const key=k=>p.keyboard.press(k);
  const act=a=>p.locator('[data-act="'+a+'"]:visible').last().click({timeout:31000});
  const wait=ms=>p.waitForTimeout(ms);
  const picture=async label=>{
    await key('h');await wait(169);
    const frame=await sampleFrame(p);
    assert.ok(frame.avg>8&&frame.percent>8,label+' '+JSON.stringify(frame));
    await key('h');await wait(123);
  };
  const inspect=async(keys,label)=>{
    const errs=await p.evaluate(keys=>{
      const rects=keys.map(k=>document.querySelector(k)?.getBoundingClientRect());
      const errors=[];
      for(const [i,r] of rects.entries()){
        if(!r||!r.width||!r.height)errors.push('hidden '+keys[i]);
        else if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)errors.push('viewport '+keys[i]+' '+JSON.stringify(r));
        for(let j=0;j<i;j++){
          const q=rects[j];
          if(r&&q&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top)errors.push('overlap '+keys[j]+' '+keys[i]);
        }
      }
      const panel=document.querySelector('#modal:not([hidden]) .panel');
      if(panel){
        if(panel.scrollWidth>panel.clientWidth+2)errors.push('content overflows '+panel.className);
        if(panel.offsetWidth>innerWidth)errors.push('window overflow');
      }
      return errors;
    },keys);
    if(errs.length)await shot('failed-'+label);
    assert.deepEqual(errs,[],label);
  };
  assert.ok(url.startsWith('file:///')&&!url.includes('?'));
  assert.ok(await p.evaluate(()=>!window.inspectMednoyar));
  const fonts=await p.evaluate(async()=>{
    const requests=['700 20px Alegreya','500 20px Alegreya','600 24px Cormorant','700 24px Cormorant'];
    return Promise.all(requests.map(async font=>(await document.fonts.load(font,'Медь Bell')).map(f=>f.status)));
  });
  assert.ok(fonts.every(frags=>frags.length===2&&frags.every(s=>s==='loaded')),JSON.stringify(fonts));
  await picture('first paint');
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await wait(152);
    await picture('title '+width+'x'+height);
    const id=width+'x'+height;
    await inspect(['.wordmark','.landing-left','.landing-right','.start-area','.landing-tools'],id);
    if(width===1024||height===810)await shot('title-'+id);
    for(const panel of ['settings','help','chronicle','character']){
      await act(panel);await wait(99);
      const labels=['.panel>.tool'];
      if(['character','settings'].includes(panel))labels.push('.panel>.languages','.panel h1');
      await inspect(labels,id+'-'+panel);
      await key('Escape');
    }
    console.log(id,'title, settings, help, collection, hero');
  }
  await act('settings');
  await act('toggle:assist');await act('toggle:shake');await act('toggle:numbers');
  const slider=p.locator('input[data-setting="music"]');
  await slider.focus();await key('ArrowLeft');
  await key('Escape');await p.reload();
  await p.waitForSelector('#play');
  const preferences=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKeys().prefs);
  assert.ok(preferences.assist&&!preferences.shake&&!preferences.numbers);
  assert.equal(preferences.music,.46);
  if(mage){await act('character');await act('vow:mage');await act('play');}else await key('Enter');
  await wait(346);
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).data,saveKeys().journey);
  assert.ok((await saved()).assist);
  if(mage)assert.equal((await saved()).hero.vow,'mage');
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});await wait(137);
    await picture('game '+width+'x'+height);
    const id=width+'x'+height;
    await inspect(['#status','#journal','#shortcuts','#guide','#hudTools'],id+'-hud');
    if(mage)await inspect(['#mp','#hp','#constellation','#shortcuts','#journal'],id+'-mage');
    if(width===1024)await shot('fight-'+id);
    await key('i');await wait(96);
    await inspect(['.panel>.tool','.things','.inspect','.hero-stats'],id+'-gear');
    await key('Escape');
    console.log(id,'combat HUD and equipment');
  }
  await key('Escape');await act('savequit');
  await p.waitForSelector('#play');
  assert.match(await p.locator('#play').innerText(),expected(/Continue/,/Продолжить/));
  console.log('No diagnostic query string. Settings, fonts and saved run confirmed.');
},{name:single?'ship-layout':'layout',width:1440,height:900,limit:400});
