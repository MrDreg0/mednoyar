import {keys as saveKeys} from '../src/game/storage.js';
// Exercise a real defeat, both endings of the last-chance choice and a retry.
// Let the first enemy attack normally. This test uses the public page only.
import {session,expected} from './session.mjs';
import assert from 'node:assert/strict';
const single=process.argv.includes('--standalone');
if(single)process.env.BUILD='release/Mednoyar.html';
await session(async({page:p,shot})=>{
  const key=k=>p.keyboard.press(k);
  const action=name=>p.locator('[data-act="'+name+'"]:visible').last();
  const click=name=>action(name).click({timeout:9000});
  const wait=name=>action(name).waitFor({state:'visible',timeout:65000});
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.data||null,saveKeys().journey);
  await key('Enter');await p.waitForTimeout(440);
  const first=await saved();
  assert.ok(first.seed>=0&&first.hero.revives===1);
  await wait('revive');
  assert.equal((await action('revive').innerText()).trim(),expected('Revive','Возродиться'));
  assert.equal((await action('yield').innerText()).trim(),expected('End Run','Завершить поход'));
  await shot('last-life');
  assert.equal((await saved()).modal,'revive');
  await p.reload();await wait('play');await key('Enter');await wait('revive');
  await key('Enter');await p.waitForTimeout(183);
  const revived=await saved();
  assert.equal(revived.hero.revives,0);assert.equal(revived.seed,first.seed);
  assert.ok(revived.hero.hp>0);
  await wait('repeat');
  assert.match(await p.locator('.end-panel h1').innerText(),expected(/The Bell Falls Silent/,/Звон угас/));
  assert.equal(await saved(),null);
  await shot('lost');await click('repeat');await p.waitForTimeout(371);
  const retry=await saved();
  assert.equal(retry.seed,first.seed);assert.equal(retry.hero.revives,1);
  assert.ok(retry.hero.hp===first.hero.hp&&retry.time<first.time+1);
  await wait('yield');await click('yield');await wait('home');
  assert.equal(await saved(),null);
  await click('home');await wait('play');
  assert.match(await action('play').innerText(),expected(/Start Run/,/Вступить в бой/));
  console.log('Passed fall, last chance across reload, revival, permanent defeat, same seed retry, voluntary defeat and home.');
},{name:'defeat',width:1280,height:720,limit:220});
