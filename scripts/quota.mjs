// Simulate browser storage failure only in this disposable document.
// After a reload the browser's Storage implementation is unchanged.
import assert from 'node:assert/strict';
import {session} from './session.mjs';
import {keys,unpack} from '../src/game/storage.js';
import {adopt,checkpoints,click,receive,visible} from './test-files.mjs';

process.env.BUILD='release/Mednoyar.html';
const {cleared,milestones}=checkpoints();
await session(async({page:p,url})=>{
  assert.ok(url.startsWith('file:')&&!url.includes('?'));
  const entries=()=>p.evaluate(({book,journey})=>[localStorage.getItem(book),localStorage.getItem(journey)],keys());
  const play=async()=>{
    await click(p,'play');await p.waitForTimeout(382);
    await p.keyboard.press('Escape');await visible(p,'export').waitFor();
  };
  const limit=key=>p.evaluate(key=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===key)throw new DOMException('Test quota','QuotaExceededError');
      return write.call(this,name,value);
    };
  },key);
  await adopt(p,cleared.get(1));
  const before=await entries();
  assert.equal(JSON.parse(before[1]).data.stage,1);
  for(const key of [keys().journey,keys().book]){
    await limit(key);
    await adopt(p,milestones.get('ferry'));
    assert.deepEqual(await entries(),before);
    await play();
    assert.ok(await visible(p,'savequit').isDisabled());
    const copy=await receive(p);
    const {game}=unpack(copy);
    assert.ok(game.room.goal==='ferry'&&game.time>JSON.parse(milestones.get('ferry')).journey.data.time);
    assert.deepEqual(await entries(),before);
    await p.reload();await p.locator('#play').waitFor();
    assert.deepEqual(await entries(),before);
    console.log('Rejected write to',key,'kept both originals and exported the session.');
  }

  // A damaged local record should remain intact for manual recovery.
  const broken=before[1].slice(0,-30);
  await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[keys().journey,broken]);
  await p.reload();await p.locator('#play').waitFor();
  await adopt(p,cleared.get(7));await play();
  assert.ok(await visible(p,'savequit').isDisabled());
  const saved=await receive(p);
  assert.equal(unpack(saved).game.stage,7);
  assert.deepEqual(await entries(),[before[0],broken]);

  // Recreate an intact slot in this test profile, then adopt the file
  // through the normal confirmation screen and continue after a reload.
  await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[keys().journey,before[1]]);
  await p.reload();await p.locator('#play').waitFor();
  await adopt(p,saved);await p.reload();await p.locator('#play').waitFor();await play();
  assert.ok(await visible(p,'savequit').isEnabled());
  const current=JSON.parse((await entries())[1]).data;
  assert.equal(current.stage,7);
  assert.ok(current.time>unpack(saved).game.time);
  console.log('A damaged slot was preserved, a separate exported copy resumed after storage returned.');
},{name:'quota',width:1280,height:720,limit:210});
