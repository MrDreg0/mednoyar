// Black-box tests of real, uninterrupted game saves. No inspect query,
// state injection or code execution inside the game loop.
import assert from 'node:assert/strict';
import {session,expected} from './session.mjs';
import {adopt,click,receive,sampleFrame,selectFile,spireCheckpoints,visible} from './test-files.mjs';
import {keys,emptyBook,pack,unpack} from '../src/game/storage.js';
import {uniques,vows} from '../src/game/catalog.js';

process.env.BUILD='release/Mednoyar.html';
const {milestones}=spireCheckpoints(),k=keys();
const sizes=[[1024,640],[1280,720],[1440,900],[1920,810]];
const match=(raw,slot)=>{
  const j=JSON.parse(raw).journey;
  assert.equal(j.state,slot.state);
  for(const key of ['time','stage','hero','room','routes','foes','fields','marks','projectiles','tape','sky','recorded','baseTime','modal'])
    assert.deepEqual(j.data[key],slot.data[key],key);
};
await session(async({page:p,shot,url})=>{
  assert.ok(!url.includes('?'));assert.ok(!await p.evaluate(()=>window.inspectMednoyar));
  const key=code=>p.keyboard.press(code),act=id=>click(p,id);
  const wait=ms=>p.waitForTimeout(ms);
  const read=name=>p.evaluate(n=>JSON.parse(localStorage.getItem(n)),name);
  const slot=()=>read(k.journey);
  const input=async id=>{
    const raw=milestones.get(id);assert.ok(raw,id);
    await adopt(p,raw);match(raw,await slot());await act('play');
  };
  const pause=async()=>{
    await key('Escape');await visible(p,'savequit').waitFor({timeout:4500});
    return slot();
  };
  const sizesOf=async(label,selectors)=>{
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});await wait(142);
      const problems=await p.evaluate(q=>{
        const issues=[],rects=[];
        const panel=document.querySelector('#modal:not([hidden]) .panel');
        if(panel&&panel.scrollWidth>panel.clientWidth+2)issues.push('panel wider than screen');
        for(const id of q){
          const el=document.querySelector(id),r=el?.getBoundingClientRect();
          if(!r||!r.height||!r.width){issues.push('hidden '+id);continue;}
          if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)issues.push('outside '+id);
          // Two diamonds deliberately extend beyond the shortcut frame.
          // Check the clickable children themselves, including the new U key.
          if(id==='#shortcuts'){
            for(const child of el.querySelectorAll('button,kbd')){
              const b=child.getBoundingClientRect();
              if(b.left<r.left-1||b.right>r.right+1||b.bottom>innerHeight)issues.push('clipped '+child.textContent);
            }
          }else if(el.scrollWidth>el.clientWidth+2)issues.push('overflow '+id);
          for(const [name,t] of rects){
            if(t.left<r.right&&t.right>r.left&&t.top<r.bottom&&t.bottom>r.top)issues.push('overlap '+id+' '+name);
          }
          rects.push([id,r]);
        }
        return issues;
      },selectors);
      if(problems.length||width===1024||width===1440)await shot(label+'-'+width);
      assert.deepEqual(problems,[],label+' '+width);
    }
    await p.setViewportSize({width:1280,height:720});
  };
  const buttons=(...actions)=>actions.map(id=>'#modal [data-act="'+id+'"]');
  await input('crossing');
  await sizesOf('crossing',buttons('ending','descend','ascend'));
  await key('3');await visible(p,'route:1').waitFor({timeout:5500});
  await sizesOf('doors',buttons('route:0','route:1'));
  await act('route:0');await wait(330);
  const first=await pause();assert.equal(first.data.room.act,4);assert.equal(first.data.room.goal,'hands');
  await act('savequit');
  await input('dial');await wait(232);await act('skill:echo');await wait(243);
  const clicked=(await pause()).data;
  assert.ok(clicked.tape.actor);assert.equal(clicked.hero.reprises,1);
  await act('savequit');
  console.log('Crossing key 3, route selection and clickable echo passed.');
  for(const id of ['sweep','tether','twin','star','stop1','imprinted2','trace1']){
    await input(id);
    if(id==='stop1'){
      await sizesOf('seals',['#status','#journal','#boss','#shortcuts','#hudTools']);
      const shot=await sampleFrame(p);assert.ok(shot.avg>9&&shot.percent>12);
    }
    await wait(167);
    const saved=await pause(),j=saved.data;
    if(id==='trace1')assert.ok(j.sky.lock?.solar&&j.sky.lock.imprinted&&j.tape?.actor);
    const file=await receive(p);match(file,saved);assert.ok(unpack(file).game);
    await act('savequit');
    const bad=JSON.parse(file),z=bad.journey.data;
    if(z.tape?.actor)z.tape.actor.next=900;
    else if(z.sky.lock)z.sky.lock.duration=99;
    else z.sky.saved=12;
    await act('chronicle');await selectFile(p,JSON.stringify(bad));
    await p.getByText(expected('Invalid Save','Файл не подходит'),{exact:true}).waitFor({timeout:5000});
    match(file,await slot());await key('Escape');await key('Escape');
    await adopt(p,file);match(file,await slot());await p.reload();await p.waitForSelector('#play');
    match(file,await slot());await act('play');
    if(id==='trace1'){
      await p.waitForFunction(part=>document.querySelector('#mission')?.textContent.includes(part),expected('Minutes restored 1','Минут возвращено 1'),{timeout:7700});
      await shot('resolved');
    }else await wait(195);
    const after=(await pause()).data;
    assert.ok(after.time>j.time&&after.stage===j.stage);
    if(id==='trace1'){
      assert.equal(after.sky.saved,1);assert.equal(after.sky.lock,null);
      assert.equal(after.hero.reprises,j.hero.reprises);
      assert.ok(after.hero.replayed>j.hero.replayed);
    }
    await act('savequit');
    console.log(id,'exported, rejected a damaged copy, imported and resumed after reload.');
  }
  const before=await slot();
  const medals=Object.fromEntries(Object.keys(vows).map((id,i)=>[id,{city:i+3,river:i,spire:i+1}]));
  await adopt(p,pack({...emptyBook(),wins:23,voices:3,maxDanger:8,returns:12,bestReturn:319,best:249,
    boats:2,found:Object.keys(uniques),masks:{boar:3,owl:2,kite:3},medals,summits:10,saved:2,bestSummit:340},null));
  assert.deepEqual(await slot(),before);
  await act('chronicle');assert.equal(await p.locator('.legend button:enabled').count(),20);
  await sizesOf('trophies',['.medals summary',...buttons('export','import')]);
  await p.locator('.medals summary').click();
  assert.equal(await p.locator('.medals strong').count(),15);
  await shot('medals');await p.locator('.medals summary').click();
  for(const [shelf,count] of [['city',12],['river',4],['found',20],['spire',4]]){
    await act('shelf:'+shelf);assert.equal(await p.locator('.legend button').count(),count);
    assert.equal(await visible(p,'shelf:'+shelf).getAttribute('aria-pressed'),'true');
  }
  await act('memory:key');assert.equal((await read(k.book)).memory,'key');
  await sizesOf('gifts',buttons('memory:key','memory:falling','memory:pendulum','memory:mirrorplate','export','import'));
  await act('shelf:all');assert.equal(await visible(p,'memory:key').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await slot(),before);
  console.log('Synchronized all 20 memories and 15 medals without replacing the active fight.');
},{name:'midnight',width:1280,height:720,limit:380});
