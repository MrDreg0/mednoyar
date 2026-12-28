// Black-box transfer and layout checks on the real offline entry point.
// Import simulation saves through the Chronicle. Only the game writes to storage.
import assert from 'node:assert/strict';
import {session,expected} from './session.mjs';
import {uniques} from '../src/game/catalog.js';
import {adopt,checkpoints,click,receive,selectFile,visible} from './test-files.mjs';
import {keys,emptyBook,pack} from '../src/game/storage.js';

const {milestones}=checkpoints(),k=keys();
const sizes=[[1024,640],[1280,720],[1440,900],[1920,810]];
process.env.BUILD='release/Mednoyar.html';
const compare=(file,data)=>{
  const j=JSON.parse(file).journey;
  assert.equal(data.state,j.state);
  assert.equal(data.data.stage,j.data.stage);
  assert.equal(data.data.time,j.data.time);
  for(const key of ['hero','room','routes','foes','fields','marks','projectiles','tide','baseTime','recorded','modal'])
    assert.deepEqual(data.data[key],j.data[key],key);
};
await session(async({page:p,shot,url})=>{
  assert.ok(url.startsWith('file:')&&!url.includes('?'));
  assert.ok(await p.evaluate(()=>!window.inspectMednoyar));
  const press=key=>p.keyboard.press(key);
  const wait=ms=>p.waitForTimeout(ms);
  const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const scope=async(name,controls=[])=>{
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});await wait(147);
      const label=name+'-'+width;
      const errors=await p.evaluate(controls=>{
        const errs=[];
        const panel=document.querySelector('#modal:not([hidden]) .panel');
        if(!panel||!panel.clientWidth||panel.scrollWidth>panel.clientWidth+2)errs.push('panel');
        for(const id of controls){
          const button=panel?.querySelector('[data-act="'+id+'"]');
          const r=button?.getBoundingClientRect();
          if(!r||!r.width||!r.height||r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)errs.push(id);
          if(button&&button.scrollWidth>button.clientWidth+2)errs.push('text '+id);
        }
        return errs;
      },controls);
      if(errors.length||width===1024||width===1440)await shot(label);
      assert.deepEqual(errors,[],label);
    }
    await p.setViewportSize({width:1280,height:720});
  };
  for(const [name,raw] of milestones){
    await adopt(p,raw);
    await p.reload();await p.locator('#play').waitFor({state:'visible'});
    const from=await read(k.journey);compare(raw,from);
    await click(p,'play');await wait(244);
    if(name==='crossing'||name==='map'){
      const controls=name==='crossing'?['ending','descend']:['route:0','route:1'];
      await scope(name,controls);
      await press('Escape');
    }
    await wait(92);await press('Escape');await visible(p,'savequit').waitFor({timeout:8000});
    const paused=await read(k.journey);
    assert.ok(paused.data.time>from.data.time);
    const exported=await receive(p);compare(exported,paused);
    await click(p,'savequit');
    const bad=JSON.parse(exported);
    if(bad.journey.data.tide)bad.journey.data.tide.crest=90;
    else bad.journey.data.routes[0].layout=99;
    await click(p,'chronicle');await selectFile(p,JSON.stringify(bad));
    await p.getByText(expected('Invalid Save','Файл не подходит'),{exact:true}).waitFor({timeout:4500});
    compare(exported,await read(k.journey));
    await press('Escape');await press('Escape');
    await adopt(p,exported);
    compare(exported,await read(k.journey));
    await p.reload();await p.locator('#play').waitFor({state:'visible'});
    await click(p,'play');await wait(213);await press('Escape');await click(p,'savequit');
    const after=await read(k.journey);
    assert.ok(after.data.time>paused.data.time);
    const b=await read(k.book);
    assert.equal(b.wins,name==='crossing'?0:1);
    assert.equal(b.returns,0);
    console.log(name,'imported, played, exported, rejected a corrupt copy, resumed after reload');
  }
  const retained=await read(k.journey);
  await adopt(p,pack({...emptyBook(),wins:4,voices:3,returns:2,bestReturn:319,best:249,boats:2,found:Object.keys(uniques)},null));
  assert.deepEqual(await read(k.journey),retained);
  const book=await read(k.book);
  assert.equal(book.wins,4);assert.equal(book.boats,2);assert.ok(book.found.includes('wheel'));
  await click(p,'chronicle');await scope('book',['export','import','memory:wheel']);
  console.log('Book-only merge retained the run. All three panel layouts checked at four sizes.');
},{name:'tide',width:1280,height:720,limit:480});
