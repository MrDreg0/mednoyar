// Use live browser input for the last-moment dodge. The game clock, camera,
// random stream, save data and character stats are never written from the page.
import {strict as assert} from 'node:assert';
import {session,expected} from './session.mjs';
import {adopt,checkpoints,click,visible} from './test-files.mjs';
import {answerNames} from '../src/game/answer.js';
import {vows,elements} from '../src/game/catalog.js';
import {pack,unpack,emptyBook,recordProgress} from '../src/game/storage.js';
import {drive} from '../tests/driver.mjs';

const minimal=process.argv.includes('--spells');
const {profile}=unpack(checkpoints().cleared.get(15));
const seed=848131773;
function spellSave(element){
  let raw;
  const book=emptyBook();
  drive({seed,gear:'staff',element,max:75,onStep(g){
    if(!raw&&g.stage===1&&!g.modal&&g.roomTime<.3){
      recordProgress(book,g);raw=pack(book,g);
    }
  }});
  assert.ok(raw);return raw;
}
const campaigns=Object.fromEntries(Object.keys(elements).map(id=>[id,spellSave(id)]));
process.env.BUILD='release/Mednoyar.html';
await session(async({page:p,shot})=>{
  const act=a=>click(p,a),read=()=>p.evaluate(()=>inspectMednoyar().run);
  const key=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms);
  await adopt(p,pack(profile,null));
  if(!minimal)await act('character');
  for(const [vow,{gear}] of Object.entries(vows)){
    if(minimal)break;
    await act('vow:'+vow);await p.locator('#worldNumber').fill(String(seed));
    await act('play');await wait(611);
    await p.waitForFunction(()=>{
      const g=inspectMednoyar().run,t=g.foes[0]?.cast;
      return t?.kind==='cone'&&t.left<.138&&!g.hero.invul;
    },null,{timeout:12000});
    await key('Space');
    await p.waitForFunction(()=>!!inspectMednoyar().run.hero.answer,null,{timeout:1780});
    await wait(181);await shot(vow+'-seal');
    const departure=await read(),h=departure.hero;
    assert.equal(h.vow,vow);assert.equal(h.evades,1);
    assert.equal(h.answers,0);assert.ok(h.answer);
    assert.ok((await p.locator('#link-tip').innerText()).includes(expected({sword:'Aegis',pike:'Spine',crossbow:'Triple Chime',staff:'Sunburst'}[gear],answerNames[gear])));
    if(vow==='pilgrim'){
      await key('Escape');await act('savequit');await p.reload();await visible(p,'play').waitFor();
      await act('play');assert.ok((await read()).hero.answer.left>0);
    }
    await key('j');
    await p.waitForFunction(()=>inspectMednoyar().run.hero.answers===1,null,{timeout:1650});
    await wait(50);await shot(vow+'-answer');
    const reply=await read();
    assert.equal(reply.hero.answer,null);assert.equal(reply.hero.answers,1);
    assert.ok(reply.foes[0]?.hp<departure.foes[0].hp||gear==='crossbow');
    await wait(391);await key('k');await wait(117);await shot(vow+'-technique');
    console.log(vow,'dodged, answered with',gear,'and cast a technique at',reply.time.toFixed(2));
    await key('Escape');await act('restart');await act('abandon');
  }
  if(!minimal)await key('Escape');
  for(const [id,raw] of Object.entries(campaigns)){
    await adopt(p,raw);await act('play');
    await wait(4376);
    const g=await read();
    assert.equal(g.hero.element,id);assert.ok(!g.modal);
    await key('q');
    await p.waitForFunction(()=>inspectMednoyar().run.hero.spellCd>0,null,{timeout:1560});
    await wait(id==='ember'?201:id==='storm'?61:349);
    await shot(id+'-cast');await shot(id+'-wave');
    await key('h');await shot(id+'-after');await key('h');
    const result=await read();
    assert.equal(result.stage,1);assert.ok(result.hero.spellCd>0);
    if(id==='frost')assert.ok(result.hero.shield>0);
    if(id==='storm')assert.ok(result.fields.some(x=>x.kind==='storm'));
    if(id==='ember')assert.ok(result.fields.some(x=>x.kind==='fire')||result.marks.some(x=>x.friendly==='ember'));
    console.log(id,'cast at',result.time.toFixed(2),result.hero.vow,result.hero.hp,'hp');
    await key('Escape');await act('savequit');
  }
},{name:'answer',watch:true,width:1440,height:900,limit:210});
