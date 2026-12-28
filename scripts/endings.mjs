// Play out the same saved second flood in three separate browser profiles.
// Navigation uses read-only snapshots. All actions go through the game UI.
import assert from 'node:assert/strict';
import {session,expected} from './session.mjs';
import {keys} from '../src/game/storage.js';
import {dist,DX,DZ,RX,RZ} from '../src/math.js';
import {adopt,checkpoints,click,visible} from './test-files.mjs';

process.env.BUILD='release/Mednoyar.html';
const raw=checkpoints().milestones.get('boss');
const initial=JSON.parse(raw),flood=initial.journey.data.foes.find(f=>f.type==='pilot').cast;
assert.equal(flood.skiff,2);
assert.equal(initial.journey.data.tide.convoy.length,1);
assert.equal(initial.profile.wins,1);
for(const plan of ['shelter','miss','fall']){
  const win=plan!=='fall',boats=plan==='shelter'?2:1;
  await session(async({page:p,shot})=>{
    const state=()=>p.evaluate(()=>inspectMednoyar().run);
    const book=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),keys().book);
    const wait=ms=>p.waitForTimeout(ms);
    const press=k=>p.keyboard.press(k);
    await adopt(p,raw);await click(p,'play');
    if(plan==='shelter'){
      // Enemy hooks can drag the hero away after reaching the boat.
      const down=new Set();
      for(let i=0;i<210;i++){
        const g=await state(),h=g.hero;
        if(!g.foes.some(f=>f.cast?.skiff===2))break;
        const x=flood.x-h.x,z=flood.z-h.z;
        const dx=x*RX+z*RZ,dy=x*DX+z*DZ;
        const held=dist(h,flood)>1.1?[dx>.6?'d':dx<-.6?'a':'',dy>.6?'s':dy<-.6?'w':'']:[];
        for(const k of down)if(!held.includes(k)){await p.keyboard.up(k);down.delete(k);}
        for(const k of held)if(k&&!down.has(k)){await p.keyboard.down(k);down.add(k);}
        await wait(45);
      }
      for(const k of down)await p.keyboard.up(k);
    }
    await p.waitForFunction(()=>!inspectMednoyar().run.foes.some(f=>f.cast?.skiff===2),null,{timeout:28000});
    const reached=await state();
    console.log(plan,'wave resolved at distance',dist(reached.hero,flood).toFixed(2));
    assert.equal(reached.tide.convoy.length,boats);
    if(win){
      await p.keyboard.down('j');
      for(let i=0;i<330;i++){
        const g=await state();
        if(g.clear||g.modal)break;
        if(g.hero.techCd<=0)await press('k');
        if(g.hero.potionCd<=0&&g.hero.hp<210)await press('r');
        if(g.hero.resonance>=99.99)await press('e');
        await wait(123);
      }
      await p.keyboard.up('j');
      for(let i=0;i<22;i++){
        const g=await state();
        if(g.modal==='win')break;
        if(g.modal==='talent')await press('1');
        else if(g.modal==='loot')await press('3');
        else if(g.clear)await press('g');
        else throw Error('Unexpected ending state '+g.modal);
        await wait(160);
      }
    }else{
      await visible(p,'yield').waitFor({timeout:100000});
      await click(p,'yield');
    }
    await visible(p,'home').waitFor({timeout:15000});
    const text=await p.locator('.end-panel').innerText();
    assert.ok(text.includes(win?expected('Boats saved • '+boats+' of 2','Спасено лодок • '+boats+' из 2'):expected('Your bridge victory stands.','Победа на мосту сохранена.')));
    await wait(420);await shot('outcome');
    const stats=await book();
    assert.equal(stats.wins,1);assert.equal(stats.returns,win?1:0);
    assert.equal(stats.boats,win?boats:0);assert.equal(stats.best,initial.profile.best);
    await click(p,'home');await p.reload();await p.locator('#play').waitFor();
    assert.deepEqual(await book(),stats);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),keys().journey),null);
    console.log(plan,'city wins',stats.wins,'returns',stats.returns,'boats',stats.boats,'confirmed after reload');
  },{name:'outcome-'+plan,watch:true,width:1280,height:720,limit:180});
}
