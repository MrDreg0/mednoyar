// Import a cleared belfry through the Chronicle. The optional inspector is
// read-only. The duel, guard break and first use of each prize need real inputs.
import assert from 'node:assert/strict';
import {session,expected} from './session.mjs';
import {adopt,checkpoints,click,receive,visible} from './test-files.mjs';
import {unpack} from '../src/game/storage.js';
import {maskKeys,masks} from '../src/game/masks.js';
import {Flow,clearSight} from '../src/game/rooms.js';
import {angle,dist,RX,RZ,DX,DZ} from '../src/math.js';
import {touches} from '../src/game/ai.js';

const {cleared}=checkpoints();
if(process.argv.includes('--standalone'))process.env.BUILD='release/Mednoyar.html';
await session(async({page:p,shot})=>{
  const act=a=>click(p,a),read=()=>p.evaluate(()=>inspectMednoyar().run);
  const key=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms);
  const held=new Set();
  async function keys(list=[]){
    for(const k of held)if(!list.includes(k)){await p.keyboard.up(k);held.delete(k);}
    for(const k of list)if(!held.has(k)){await p.keyboard.down(k);held.add(k);}
  }
  const move=a=>{
    const x=Math.sin(a),z=Math.cos(a),hor=x*RX+z*RZ,ver=x*DX+z*DZ,k=[];
    if(Math.abs(hor)>.38)k.push(hor<0?'a':'d');
    if(Math.abs(ver)>.38)k.push(ver<0?'w':'s');
    return k;
  };
  const size=async(width,height)=>{
    await p.setViewportSize({width,height});await wait(326);
    const out=await p.evaluate(()=>{
      const panel=document.querySelector('#modal .panel');
      const elements=[...panel.querySelectorAll('button:not(.tool),.vow-seat,.rank')];
      return elements.filter(el=>{
        const r=el.getBoundingClientRect();
        return !r.width||r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5;
      }).map(el=>el.textContent.trim().slice(0,34));
    });
    if(out.length)await shot('overflow-'+width);
    assert.deepEqual(out,[],width+'x'+height+' '+out.join(' / '));
  };
  let breaks=0;
  for(const [i,id] of maskKeys.entries()){
    await adopt(p,cleared.get(0));await act('play');await key('g');await key('3');
    const initial=await read();
    assert.equal(initial.modal,'map');
    await act('pledge');
    if(!i){await size(1024,640);await shot('map-small');await size(1440,900);await shot('map');}
    if(i===1)await act('court');else await key('o');
    assert.equal((await read()).modal,'court');
    if(!i){
      await size(1024,640);await shot('small');
      await size(1280,720);await size(1920,810);await size(1440,900);
      await p.mouse.move(358,367);await wait(523);await shot('masters');
      await key('Escape');assert.equal((await read()).modal,'map');
      await act('court');
    }
    await wait(234);
    if(i===2)await act('duel:'+id);else await key(String(i+1));
    const first=await read(),flow=new Flow(first.room);
    assert.equal(first.duel.id,id);assert.ok(first.pledged);
    const captured=new Set();
    const capture=async tag=>{if(!captured.has(tag)){captured.add(tag);await shot(id+'-'+tag);}};
    let resumed=false;
    for(let n=0;n<1300;n++){
      const g=await read(),h=g.hero,e=g.foes[0],t=g.duel;
      if(g.modal)break;
      if(t.elapsed>.84)await capture('stance');
      if(t.round===1){
        await keys();
        if(i===0&&!resumed){
          await key('Escape');await act('savequit');await act('chronicle');
          const raw=await receive(p);
          const resumedGame=unpack(raw).game;
          assert.equal(resumedGame.duel.round,1);assert.ok(resumedGame.marks.some(m=>m.guard));
          await act('back');await p.reload();await visible(p,'play').waitFor();
          await adopt(p,raw);await act('play');
          resumed=true;continue;
        }
        if(t.guard<3.296&&t.guard>3.001)await capture('guard');
      }
      const d=dist(h,e),risk=[...g.marks,e.cast].find(t=>t&&!t.friendly&&t.left<.147&&touches(h,t));
      const walk=d>5.25||!clearSight(g.room,h,e,.18)?move(flow.towards(h,e)):[];
      if(!t.guard)await keys([...walk,'j']);
      if(risk&&h.charges&&h.invul<=0){await key('Space');await wait(140);continue;}
      if(h.potions&&h.hp<57)await key('r');
      if(t.countered)await capture('break');
      if(!t.guard&&d<8){
        if(h.techCd===0)await key('k');
        if(h.spellCd===0)await key('q');
        if(h.starCd===0&&h.mana>=32&&h.stars.every(s=>dist(s,h)>1.91))await key('t');
        if(h.resonance>=100)await key('e');
      }
      await wait(49);
    }
    await keys();
    const result=await read(),duel=result.hero.duels[0];
    assert.equal(result.modal,'verdict');assert.ok(duel.won);
    if(duel.countered)breaks++;
    await shot(id+'-won');
    for(const k of ['hp','mana','resonance','potions','revives','xp','kills'])assert.equal(result.hero[k],initial.hero[k],k);
    assert.deepEqual(result.drops,initial.drops);assert.deepEqual(result.routes,initial.routes);
    if(i===0)assert.ok(resumed);
    await key('Enter');assert.equal((await read()).modal,'map');
    assert.equal(await visible(p,'court').count(),0);
    await key('i');
    assert.match(await p.locator('.lesson').innerText(),new RegExp(expected({boar:'Boar',owl:'Owl',kite:'Kite'}[id],masks[id].name)));
    await act('portrait');await wait(417);
    assert.match(await p.locator('.mask-record').innerText(),new RegExp(expected({boar:'Boar',owl:'Owl',kite:'Kite'}[id],masks[id].name)));
    await shot(id+'-brooch');await key('Escape');await key('i');
    await key('1');await wait(612);
    assert.ok((await read()).room.ordeal);
    if(id==='owl'){
      await keys(['d']);await key('Space');await wait(297);await keys();
      await shot(id+'-trace');
      await keys(['a']);await key('Space');await wait(288);await keys();
    }else{
      await key(id==='boar'?'k':'q');await wait(367);await shot(id+'-ready');
      await keys(['j']);await wait(2210);await keys();
    }
    const played=await read();
    assert.ok(played.hero.rites>0,id+' did not trigger');await shot(id+'-rites');
    console.log(id,'won at',result.roomTime.toFixed(1),'guard broken',duel.countered,played.hero.rites,'activations');
    if(played.modal==='talent')await key('1');
    await key('Escape');await act('savequit');
  }
  assert.ok(breaks>0,'no timed counters');
  await act('chronicle');await shot('ranks');
  const p2=unpack(await receive(p)).profile;
  assert.deepEqual(p2.masks,{boar:1,owl:1,kite:1});
  assert.notEqual(await p.evaluate(()=>inspectMednoyar().audio),'running');
  console.log('All three styles awarded and used after winning through the UI. Guard breaks',breaks);
},{watch:true,width:1440,height:900,name:'court',limit:270});
