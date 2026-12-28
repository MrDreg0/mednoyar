import {invitation,districtAt} from '../src/game/court.js';
import {maskKeys} from '../src/game/masks.js';
import {keys as saveKeys,emptyBook,pack,recordProgress} from '../src/game/storage.js';
// The browser sends keyboard and mouse events through Playwright. The only page
// reads are the public DOM, the real save and optional read-only diagnostics.
import {session,expected} from './session.mjs';
import {boundaries} from './corners.mjs';
import {sampleFrame} from './test-files.mjs';
import {Flow,clearSight} from '../src/game/rooms.js';
import {dist,angle,shift,RX,RZ,DX,DZ} from '../src/math.js';
import {nearest} from '../src/game/combat.js';
import {touches} from '../src/game/ai.js';
import {skyTarget} from '../src/game/spire.js';
import {riverTarget} from '../src/game/river.js';
import {drive,scoreItem} from '../tests/driver.mjs';
import {perks,smithCost,derive} from '../src/game/catalog.js';
import {writeFile,appendFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {tr} from '../src/locale/index.js';

const fromGate=process.argv.includes('--from-gate');
const corners=process.argv.includes('--corners');
const firstCorner=Number(process.env.FIRST_ROOM??0),lastCorner=Number(process.env.LAST_ROOM??16);
const spire=process.argv.includes('--spire');
const minutes=Number(process.env.MINUTES??2);
if(spire)assert.ok([0,1,2].includes(minutes),'MINUTES must be 0, 1 or 2');
const river=!spire&&(fromGate||process.argv.includes('--river'));
const extensionPath=(spire?process.env.SPIRE:process.env.RIVER)||'000';
const workshop=process.argv.includes('--workshop');
const inscribe=workshop||process.argv.includes('--inscribe');
const played=new Set();
const rescue=process.argv.includes('--rescue');
const mage=process.argv.includes('--mage');
const relay=process.argv.includes('--relay');
const court=process.argv.includes('--court');
const schools=process.env.SCHOOLS?.split(',')||maskKeys;
if(court)assert.ok(!fromGate&&schools.length===3&&schools.every(k=>maskKeys.includes(k)));
const answer=process.argv.includes('--answer')||court;
const proof=process.argv.includes('--proof');
const single=proof||process.argv.includes('--standalone'),web=process.argv.includes('--web');
if(proof){
  process.env.SEED=process.env.SEED||'848131773';
  process.env.CASE=process.env.CASE||(spire?'spire':fromGate?'dock':river?'river':workshop?'workshop':inscribe?'forge':rescue?'rescue':mage?'mage':relay?'relay':'final');
  process.env.W=process.env.W||'1440';process.env.H=process.env.H||'900';
}
if(web){
  process.env.URL=process.env.URL||'http://127.0.0.1:4178/';
  process.env.CASE=process.env.CASE||'web';
  process.env.ELEMENT=process.env.ELEMENT||'ember';
  process.env.GEAR=process.env.GEAR||'pike';
  process.env.PATHS=process.env.PATHS||'110001101110';
  process.env.DPR=process.env.DPR||'2';
}
if(single)process.env.BUILD='release/Mednoyar.html';
const name=process.env.CASE||(single?'offline':'journey');
const gear=process.env.GEAR||(mage?'staff':single?'crossbow':'sword'),element=process.env.ELEMENT||(mage?'frost':rescue?'ember':single?'storm':'frost');
const route=process.env.PATHS||(single?'001010100110':'110010100110');
const logFile='output/playwright/'+name+'.log';
const shots=process.env.SHOTS!=='off';
const begun=Date.now();
async function log(...items){
  const line=[Math.round((Date.now()-begun)*.001)+'s',...items].join(' ');
  console.log(line);await appendFile(logFile,line+'\n');
}

await session(async({page:p,shot,silentEngine})=>{
  await writeFile(logFile,'');
  const key=k=>p.keyboard.press(k);
  const read=()=>p.evaluate(()=>window.inspectMednoyar());
  const click=async a=>p.locator('[data-act="'+a+'"]:visible').last().click({timeout:45000});
  const seen=new Set();
  const snap=async (id,force=false)=>{
    if((!shots&&!force)||seen.has(id))return;
    if(process.argv.includes('--compact')&&!force&&!/^(character|opening|dawn|crossing|pier|lamps|harbor|skiff|convoy|crew|upper|dials|tether|seals[12]|plate[12]|rooftop|starfall|halo|sickles|returned|repeat|key-gift|lockdown|moonrise|midnight|wheel-gift|whirlpool|wake|pilot|shelter|locks|16-phase[012]|harvest|depths|sea-map|enamel|enamel-small|trial-map|crucible[0123]|master|offer|friends|key-bearers|carry|rescued[159]|flight|healing|coals|reserve|switch|linked|threads|triangle1|nova0|rift0|04-phase1|08-phase2|12-phase2|chronicle|unlocks)$/.test(id))return;
    seen.add(id);await shot(id);
  };
  let down=new Set();
  async function held(...keys){
    for(const k of down)if(!keys.includes(k))await p.keyboard.up(k);
    for(const k of keys)if(!down.has(k))await p.keyboard.down(k);
    down=new Set(keys);
  }
  if(mage)process.env.SEED=process.env.SEED||'13435';
  if(fromGate){
    let journey;
    const profile=emptyBook();
    const test=drive({seed:+process.env.SEED||848131773,gear,element,path:2,onStep(g){
      if(g.modal==='crossing'&&!journey){recordProgress(profile,g);journey=pack(profile,g);}
    }});
    assert.ok(test.win&&journey);
    await click('chronicle');
    const chooser=p.waitForEvent('filechooser');await click('import');
    await (await chooser).setFiles({name:'Crossing.json',mimeType:'application/json',buffer:Buffer.from(journey)});
    await click('adopt');await click('play');
    await log('Imported a complete simulation at the final bell via the Chronicle');
  }else if(process.env.SEED){
    await click('character');
    if(mage){await click('vow:mage');await p.waitForTimeout(441);await snap('character');}
    await p.locator('#worldNumber').fill(process.env.SEED);
    await click('play');
  }else await p.locator('#play').click();
  let stage=-1,flow,lastLog=0,lastFrames=0,combatDuration=0,combatFrames=0;
  let lastClock=0,lastTick=-1,modal='',win=false,stuck=0,cleared=-1;
  let linked=0,lastSwap=-20,novas=0,cycled=false;
  let withAudio=false,mainTheme=new Set(),visited=[],phases=new Set(),samples=0;
  for(let loop=0;loop<36000;loop++){
    const view=await read(),g=view.run,h=g.hero,s=derive(h);
    const active=g.stage===stage&&!g.modal&&!modal;
    const now=Date.now();
    if(active&&lastClock&&lastTick<g.time&&now-lastClock<400){
      combatDuration+=now-lastClock;combatFrames+=view.frames-lastFrames;
    }
    lastClock=now;lastFrames=view.frames;lastTick=g.time;modal=g.modal;
    if(view.player>.12&&view.audio==='running'){withAudio=true;mainTheme.add(view.activeMusic);}
    if(stage!==g.stage){
      stage=g.stage;flow=new Flow(g.room);
      if(mage)assert.equal(h.vow,'mage');
      await held();
      visited.push([stage,tr(g.room.title),g.room.goal,g.room.curse]);
      await log(stage,'•',tr(g.room.title),g.room.goal,g.room.curse,'·',h.equip.weapon.gear,'·',h.element,'·',h.level,'· seed',g.seed);
    }
    if(g.modal){
      await held();stuck++;
      if(stuck>40)throw Error('Stuck at '+g.modal);
      if(g.modal==='loot'){
        const it=g.drops.find(d=>d.id===g.inspect).item;
        if(it.tier>=2||stage===0)await snap(it.tier===3?'unique':'loot');
        const equip=scoreItem(it,gear)>scoreItem(h.equip[it.slot],gear);
        if(relay&&stage===0&&it.gear&&!h.reserve){
          await key('4');
          assert.equal((await read()).run.hero.reserve.id,it.id);
        }else await key(equip?'1':'3');
      }else if(g.modal==='talent'){
        const best=g.choices.find(k=>perks[k].element===element)||g.choices.find(k=>['blade','fury','tempo','orbit','blood'].includes(k))||g.choices.at(-1);
        await snap('talents');await key(String(1+g.choices.indexOf(best)));
      }else if(g.modal==='element'){await snap('attune');await click('element:'+element);}
      else if(g.modal==='crossing'){
        await snap('crossing');
        await click(spire?'ascend':river?'descend':'ending');
        if(river||spire){
          const book=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKeys().book);
          assert.equal(book.wins,1);assert.equal(book.voices,3);assert.equal(book.maxDanger,1);
          await snap(spire?'upper':'pier');
        }
      }
      else if(g.modal==='revive'){await snap('revive');await key('Enter');}
      else if(g.modal==='shrine')await key('Escape');
      else if(g.modal==='rescue'){
        await snap('friends');await key(String(g.room.act+1));await p.waitForTimeout(104);
        assert.equal((await read()).run.trial.status,'active');
      }
      else if(g.modal==='court'){
        const index=districtAt(g.stage);
        await p.waitForTimeout(261);await snap('court'+index,true);
        await click('duel:'+schools[index]);
      }
      else if(g.modal==='verdict'){
        const {id,won,countered}=h.duels.at(-1);
        await log(id,'duel',won?'won':'lost','guard break',countered);
        await snap('verdict'+stage,true);await key('Enter');
      }
      else if(g.modal==='map'){
        if(court&&invitation(g)){await key('o');continue;}
        if(rescue&&g.trial?.status==='ready'){
          await snap('offer');await click('rescue');continue;
        }
        if([0,4,8].includes(stage))await snap('route'+stage);
        await key('i');
        for(const old of h.bag){
          await click('select:'+old.id);await click('item:smelt');
        }
        if(h.hp<s.maxHp*.76&&h.gold>=12)await click('buy:rest');
        if(h.potions===0&&h.gold>=22)await click('buy:potion');
        for(const it of [h.equip.weapon,h.equip.chest]){
          if(!it||it.boost>=3||smithCost(it)>(await read()).run.hero.gold)continue;
          await click('select:'+it.id);await click('item:upgrade');
        }
        if(relay&&stage===0){
          assert.ok(h.reserve);
          await click('select:'+h.reserve.id);await snap('reserve');
          await click('item:store');assert.equal((await read()).run.hero.reserve,null);
          await click('select:'+h.reserve.id);await click('item:reserve');
          assert.equal((await read()).run.hero.reserve.id,h.reserve.id);
        }
        if(stage===4||stage===10)await snap('forge'+stage);
        if(stage===10){
          await click('portrait');await p.waitForTimeout(391);await snap('hero',true);
          await click('turn:right');await p.waitForTimeout(322);await snap('hero-side',true);
          await key('Escape');
        }
        if(stage===8&&(await read()).run.hero.gold>=24){
          await click('buy:refresh');await snap('market');
          assert.equal((await read()).run.shop.visits,1);
        }
        await key('i');
        if(inscribe){
          const fresh=(await read()).run.hero;
          const scheme=stage<3?['storm','storm']:stage<6?['frost','storm']:stage<9?['ember','frost']:['bell','frost'];
          assert.ok(fresh.equip.chest);
          if(stage===0)assert.equal(fresh.enamel,2);
          await key('n');
          const stamp=async(slot,symbol)=>{
            const c=(await read()).run.hero;
            const item=slot==='reserve'?c.reserve:c.equip[slot];
            if(!c.enamel||!item||item.stamp===symbol)return;
            await click('slot:'+slot);await click('stamp:'+symbol);
            if(slot==='chest'){
              await snap('enamel');
              if(stage===0){
                const prior=p.viewportSize();
                for(const [width,height] of [[1024,640],[1280,720],[1920,810]]){
                  await p.setViewportSize({width,height});await p.waitForTimeout(235);
                  const r=await p.locator('.engraving').boundingBox();
                  if(width===1024)await snap('enamel-small');
                  assert.ok(r.y>=0&&r.x>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+2,JSON.stringify(r));
                }
                await p.setViewportSize(prior);
              }
            }
            await click('inscribe');
            const after=(await read()).run.hero;
            assert.equal(after.enamel,c.enamel-1);
            assert.equal((slot==='reserve'?after.reserve:after.equip[slot]).stamp,symbol);
          };
          await stamp('weapon',scheme[0]);await stamp('chest',scheme[1]);
          if(fresh.reserve)await stamp('reserve','bell');
          const after=(await read()).run.hero;
          if(after.enamel>=2&&after.equip.weapon.boost<3){
            await click('slot:weapon');await click('gild');
            assert.equal((await read()).run.hero.equip.weapon.boost,3);
          }
          await key('Escape');
          assert.equal((await read()).run.modal,'map');
          const current=derive((await read()).run.hero).harmony;
          if(current)played.add(current);
          if(stage<12&&g.routes.length===2){
            await click('pledge');
            if(stage===0){
              assert.equal(current,'stormstorm');
              await click('pledge');assert.equal((await read()).run.pledged,false);
              await click('pledge');
            }
            if(stage===1)await snap('trial-map');
            assert.equal((await read()).run.pledged,true);
          }
        }
        const next=stage>=12?extensionPath[stage-12]:route[stage];
        await key(g.routes[1]&&next==='1'?'2':'1');
      }else if(g.modal==='win'||g.modal==='lost'){
        win=g.modal==='win';
        if(win)await p.waitForTimeout(5200);
        await snap(g.modal,true);
        if(win&&shots){
          await key('h');await p.waitForTimeout(350);await snap('dawn');await key('h');
          if(spire&&proof){
            const original=p.viewportSize();
            for(const [width,height] of [[1024,576],[1280,720],[1366,768],[1440,900]]){
              await p.setViewportSize({width,height});
              const light=await sampleFrame(p,{x:0,y:0,width:Math.floor(width*.38),height});
              assert.ok(light.avg>22&&light.percent>18,'Dawn after resize '+JSON.stringify(light));
              const size=await p.locator('.end-panel').evaluate(panel=>{
                const rect=panel.getBoundingClientRect(),buttons=panel.querySelector('footer').getBoundingClientRect();
                return [rect.top,rect.bottom,buttons.bottom,panel.scrollWidth-panel.clientWidth].map(Math.round);
              });
              await log('Epilogue',width,height,JSON.stringify(size),'dawn coverage',light.percent);
              if(width===1280||width===1024)await snap('dawn-'+width,true);
              assert.ok(size[0]>=0&&size[2]<=height-4&&size[3]<=0,'Epilogue buttons outside '+width+'x'+height);
            }
            await p.setViewportSize(original);
          }
        }
        await log(g.modal,'·',h.level,'level',h.kills,'kills',g.time.toFixed(2),'seconds',JSON.stringify(h.perks));
        break;
      }else throw Error('Modal '+g.modal);
      continue;
    }
    stuck=0;
    const id=String(stage).padStart(2,'0');
    if(g.clear&&cleared!==stage){
      await log('clear',stage,'at',g.roomTime.toFixed(1),'health',Math.round(h.hp)+'/'+s.maxHp,h.kills,'kills',g.drops.length,'drops');
      cleared=stage;
      if([4,8,12].includes(stage))await snap('treasure'+stage);
      if(corners&&stage>=firstCorner&&stage<=lastCorner){
        await held();
        const result=await boundaries({p,read,keys:(list=[])=>held(...list),shot});
        samples+=result.samples;
        await log('Camera in room',stage,'frames',result.samples,'black frames',result.black);
        assert.equal(result.black,0);
        continue;
      }
    }
    if(now-lastLog>10000){
      await log('stage',g.stage,'·',Math.round(g.roomTime),'sec',Math.round(h.hp),'hp',g.foes.length,'foes',view.draws,'calls',view.triangles,'triangles',Math.round(1000*combatFrames/Math.max(combatDuration,1)),'fps',view.activeMusic,Math.round(view.player),view.audio);
      lastLog=now;
    }
    if(g.roomTime>185)throw Error('stuck in '+tr(g.room.title)+' at '+h.x+' '+h.z+' · '+JSON.stringify([g.foes.map(e=>[e.type,e.x,e.z,e.hp]),g.chime,g.drops.length]));
    let target=null,roll=false,attack=false,taps=[];
    if(g.clear){
      if(rescue&&g.trial?.status==='free'){
        await snap('rescued'+stage);
        if(stage===5&&!cycled){
          await held();await key('y');await p.waitForTimeout(149);
          assert.equal((await read()).run.hero.companion,'rook');
          await key('y');await p.waitForTimeout(149);
          assert.equal((await read()).run.hero.companion,'moth');cycled=true;
        }
      }
      // The route key also converts leftover gear to copper after a fight.
      // Avoid circling a distant drop after a long scheduling delay.
      if(g.drops.length&&g.roomTime>132){await held();await key('g');continue;}
      target=g.drops.sort((a,b)=>dist(a,h)-dist(b,h))[0];
      if(!target){await held();await key('g');continue;}
      if(dist(h,target)<1.739){await held();await key('f');await p.waitForTimeout(43);continue;}
    }else{
      if(g.duel?.guard>3.12&&g.duel.guard<3.59)await snap('guard'+stage,true);
      if(inscribe&&g.room.ordeal){
        if(g.marks.some(m=>m.kind==='lane'))await snap('crucible'+g.room.act);
        if(g.roomTime>3.118&&g.foes.some(e=>e.crucible))await snap('master');
        if(workshop&&h.chords>0&&g.roomTime>3.5){
          await held();await key('Escape');await click('savequit');
          await p.reload();await click('play');await p.waitForTimeout(279);
          const r=(await read()).run;
          assert.ok(r.room.ordeal&&r.hero.chords>0);
          assert.equal(derive(r.hero).harmony,'stormstorm');
          await log('Passed forge preview, etching, challenge, active pair, save and resume');return;
        }
      }
      if(relay&&h.reserve&&h.linkWindow>0&&h.switchCd<=0&&h.dash<=0&&g.time>lastSwap+3.2&&!linked&&h.equip.weapon.gear!==h.reserve.gear){
        await snap('switch');
        if((await read()).run.modal)continue;
        await key('v');lastSwap=g.time;
        await held('j');
        await p.waitForTimeout(158);
        const after=(await read()).run.hero;
        await log('Swap from',h.equip.weapon.gear,'to',after.equip.weapon.gear,'linked',after.linked,'window',after.comboReady.toFixed(2));
        continue;
      }
      if(relay&&h.linked>linked){
        linked=h.linked;await snap('linked');await log('Linked attack with',h.equip.weapon.gear);
      }
      const enemy=nearest(g,h,30,null,true)||nearest(g,h);
      const d=enemy?dist(h,enemy):99,w=s.weapon;
      const boss=g.foes.find(e=>e.boss);
      if(boss)phases.add(boss.type+':'+boss.phase);
      target=enemy;
      attack=d<w.reach+.85;
      if(h.techCd<=0&&d<(h.equip.weapon.gear==='crossbow'?7:w.reach+.3))taps.push('k');
      if(g.tide){
        if(g.room.goal==='lights'&&g.roomTime>1.5)await snap('lamps');
        if(g.room.goal==='lights'&&g.tide.next===2)await snap('harbor');
        if(g.tide.boat?.progress>.277)await snap('skiff');
        if(g.tide.eddies.length&&g.roomTime>2.9)await snap('whirlpool');
        if(g.room.goal==='boss'){
          if(g.roomTime>.921)await snap('pilot');
          if(boss?.cast?.surge&&boss.cast.wait-boss.cast.left>.784)await snap('shelter');
          if(boss?.cast?.skiff&&boss.cast.left<1.32)await snap('convoy');
          if(g.tide.convoy.length===2&&boss)await snap('crew');
          if(g.marks.filter(m=>m.kind==='lane').length>6)await snap('locks');
        }
      }
      if(mage){
        const n=h.stars.length;
        if(g.stage===0&&h.starCount===0)await snap('opening');
        if(g.fields.some(f=>f.kind==='rift'))await snap('rift'+g.room.act);
        if(h.starCount>0&&n===2&&d<6)await snap('threads');
        if(n===3&&d<7)await snap('triangle'+g.room.act);
        if(h.novaCount>novas){novas=h.novaCount;await snap('nova'+g.room.act);}
        if(n<3&&h.starCd<=0&&h.mana>=32&&d<8.6&&h.stars.every(s=>dist(s,h)>1.95))taps.push('t');
      }
      if(h.element&&h.spellCd<=0&&(!mage||h.stars.length===3||g.roomTime>=12)&&d<(element==='frost'?5.3:7.24))taps.push('q');
      if(h.resonance>=99.99&&d<5.98)taps.push('e');
      if(h.potions>0&&h.potionCd<=0&&h.hp<s.maxHp*.61)taps.push('r');
      if(g.room.bell&&dist(g.room.bell,h)<3.41&&g.bellTime<=0&&d<4&&!g.drops.some(i=>dist(i,h)<1.9))taps.push('f');
      if(d<w.reach*.6&&clearSight(g.room,h,enemy,.28))target=null;
      if(mage&&enemy&&!target&&h.mana>16&&h.stars.length&&h.stars.length<3&&h.stars.some(s=>dist(s,h)<2.32)){
        target=shift(h,angle(h,enemy)+(h.stars.length===1?1.134:-.821),3.28);
      }
      if(!g.duel&&g.room.goal==='chime'&&g.chime<1&&dist(g.room.centre,h)>g.room.radius-.82)target=g.room.centre;
      if(g.sky){
        const lock=g.sky.lock,attempt=lock&&boss.phase<=minutes;
        const sky=lock&&!attempt?lock.sun:skyTarget(g);
        if(lock){
          attack=false;taps.length=0;
          if(attempt&&!lock.imprinted&&!lock.lunar&&g.tape?.cool===0&&dist(h,lock.moon)<1.21)taps.push('u');
          await snap('seals'+boss.phase);
          if(lock.imprinted)await snap('plate'+boss.phase);
          if(lock.solar&&lock.imprinted)await snap('moonrise');
        }else if(minutes&&g.tape?.cool===0&&g.tape.frames.length>52&&d<8.64)taps.push('u');
        if(sky)target=dist(h,sky)>1.063?sky:null;
        if(g.room.goal==='hands'&&g.marks.some(m=>m.hand))await snap('dials');
        if(g.room.goal==='twins'&&g.marks.some(m=>m.tether))await snap('tether');
        if(g.room.goal==='comets'&&g.sky.star?.left<1.86)await snap('starfall');
        if(g.tape?.actor&&h.replayed>1&&g.room.goal==='twins')await snap('repeat');
        if(boss&&g.roomTime>.539)await snap('midnight');
        if(boss&&g.projectiles.some(p=>p.reverse))await snap('halo');
        if(boss&&g.projectiles.some(p=>p.enemy&&p.shape==='sickle'&&!p.reverse))await snap('sickles');
        if(boss&&g.sky.saved===2)await snap('returned');
        if(boss&&g.tape?.actor&&g.tape.actor.end-g.tape.actor.at<2.31&&!lock)await snap('rooftop');
      }
      const port=riverTarget(g);
      if(port){
        target=dist(h,port)>(port.surge?1.61:port.progress!=null?2.018:1.138)?port:null;
      }
      if(rescue&&g.trial?.status==='active'){
        const t=g.trial;
        if(t.found>=2)target=t;
        else if(t.keys.length)target=t.keys.slice().sort((a,b)=>dist(a,h)-dist(b,h))[0];
        if(t.keys.length)await snap('carry');
        if(t.duration-t.left>1.49&&g.foes.some(e=>e.hasKey))await snap('key-bearers');
      }
      if(rescue&&h.pet){
        if(h.pet.type==='rook'&&g.foes.some(e=>e.cut>1))await snap('flight');
        if(h.pet.type==='moth'&&g.fields.some(f=>f.kind==='dew'))await snap('healing');
        if(h.pet.type==='newt'&&g.marks.some(m=>m.friendly==='coal'))await snap('coals');
      }
      if(h.charges>0&&h.invul<=0){
        const danger=[...g.marks,...g.foes.map(e=>e.cast)].find(t=>t&&!t.friendly&&t.left<(answer?.15:.225)&&touches(h,t));
        if(danger){
          const dir=angle(danger,h)+(danger.kind==='lane'?1.576:0);
          target=shift(h,dir,3.42);roll=true;taps.push('Space');
        }
      }
      if(proof){
        if(stage===0&&h.attack&&d<2.75)await snap(id+'-swing');
        if([1,4,5,7,8,9,10,12].includes(stage)&&g.fields.some(f=>f.kind==='storm')&&g.foes.length>=3)await snap(id+'-storm');
        if([4,8,12].includes(stage)&&boss&&boss.phase===2&&g.marks.length>=3)await snap(id+'-danger');
        if([5,9,11].includes(stage)&&g.roomTime>6.31&&g.foes.length>=5)await snap(id+'-waves');
      }
      if(g.roomTime>.43&&[4,5,8,9,12].includes(stage))await snap(id+'-entrance');
      if(boss&&boss.cast&&boss.cast.left<.66)await snap(id+'-phase'+boss.phase);
      if(stage===5&&g.roomTime>4&&g.marks.length>0)await snap(id+'-omens');
      if(g.roomTime>3.05&&g.foes.length>2&&stage!==0)await snap(id+'-battle');
    }
    const keys=[];
    if(target){
      const a=roll?angle(h,target):flow.towards(h,target),dx=Math.sin(a),dz=Math.cos(a);
      const x=dx*RX+dz*RZ,y=dx*DX+dz*DZ;
      if(Math.abs(x)>.38268)keys.push(x>0?'d':'a');
      if(Math.abs(y)>.38268)keys.push(y>0?'s':'w');
    }
    if(attack)keys.push('j');
    await held(...keys);
    for(const k of taps)await key(k);
    await p.waitForTimeout(47);
  }
  await held();
  const stats=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKeys().book);
  await log('summary',JSON.stringify({visited,stats,combatFrames,combatDuration,fps:Math.round(1000*combatFrames/Math.max(combatDuration,1)),phases:[...phases],music:[...mainTheme]}));
  if(corners){
    assert.ok(samples>0);
    assert.equal(samples,13*visited.filter(([k])=>k>=firstCorner&&k<=lastCorner).length);
    await log('Max zoom, three aspect ratios and return in one campaign. Frames sampled',samples,'black frames',0);
  }
  const finalHero=(await read()).run.hero;
  await log('Perfect dodges',finalHero.evades,'answers',finalHero.answers);
  assert.ok(finalHero.answers<=finalHero.evades);
  if(court){
    await log('Three districts',JSON.stringify(finalHero.duels),finalHero.rites,'uses of mask techniques');
    assert.deepEqual(finalHero.duels.map(d=>d.id),schools);
    assert.ok(finalHero.duels.every(d=>d.won)&&finalHero.rites>0);
    assert.ok(finalHero.duels.some(d=>d.countered));
    for(const id of new Set(schools))assert.equal(stats.masks[id],schools.filter(k=>k===id).length);
    await log('School records',JSON.stringify(stats.masks));
  }
  if(answer)assert.ok(finalHero.answers>0,'Expected an answering strike');
  if(inscribe){
    const {hero}= (await read()).run;
    await log('Smith',hero.inscriptions,'stamps',hero.chords,'triggers',hero.ordeals,'trials',JSON.stringify([...played]));
    assert.ok(played.size>=3&&hero.chords>=5);
    assert.equal(hero.ordeals,9);
  }
  if(rescue){
    const {hero,bestiary}=(await read()).run;
    await log('Companions',JSON.stringify(hero.friends),'trappers',bestiary.trapper);
    assert.equal(hero.rescues,3);assert.ok(cycled);
    assert.deepEqual(hero.friends,{rook:1,moth:1,newt:1});
  }
  if(spire){
    const r=(await read()).run;
    assert.ok(r.stage===16&&r.hero.bosses===4&&r.recorded&&r.summitRecorded);
    assert.equal(stats.summits,1);assert.equal(stats.saved,r.sky.saved);assert.ok(stats.bestSummit>stats.best);
    assert.equal(stats.saved,minutes);assert.equal(stats.returns,0);
    assert.ok(stats.found.includes('key'));
    assert.equal(await p.locator('.end-panel h1').innerText(),expected(['After Midnight','A Minute to Spare','The City Greets the Dawn'],['После полуночи','Минута в подарок','Город встречает утро'])[minutes]);
    if(minutes)assert.ok(r.hero.replayed>=5);
    else assert.equal(r.hero.reprises,0);
    assert.equal(stats.medals[r.hero.vow].spire,r.danger);
    await log('Minutes recovered',stats.saved,'of 2. Echoes',r.hero.reprises,'replayed',r.hero.replayed,'contacts. New relics',JSON.stringify(r.discoveries));
  }
  if(river){
    const r=(await read()).run;
    assert.ok(r.stage===16&&r.hero.bosses===4&&r.recorded&&r.riverRecorded);
    assert.equal(stats.returns,1);assert.equal(stats.boats,r.tide.convoy.length);assert.ok(stats.bestReturn>stats.best);
    assert.ok(stats.found.includes('wheel'));
    await log('The city and the river each counted once. New relics',JSON.stringify(r.discoveries));
  }
  if(mage){
    const wizard=(await read()).run.hero;
    await log('Mage stars',wizard.starCount,'hits',wizard.starHits,'novas',wizard.novaCount);
    assert.ok(wizard.starCount>15&&wizard.starHits>30&&wizard.novaCount>=3);
  }
  if(relay)assert.ok(linked>0,'Expected a successful linked attack');
  assert.equal(win,true);assert.equal(stats.voices,3);assert.equal(stats.wins,1);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),saveKeys().journey),null);
  await click('home');await click('chronicle');await snap('chronicle');
  const gift=spire?'key':river?'wheel':stats.found[0];
  if(spire)await click('shelf:spire');
  if(gift)await click('memory:'+gift);
  if(spire){
    await p.locator('.medals summary').click();
    await snap('spire-chronicle',true);
    await click('shelf:found');
    await snap('discoveries',true);
  }
  await key('Escape');
  await click('character');await click('vow:monk');await click('danger:more');
  await p.waitForTimeout(460);await snap('unlocks');
  await click('play');await p.waitForTimeout(350);
  const next=(await read()).run;
  assert.equal(next.hero.vow,'monk');assert.equal(next.danger,1);
  if(gift)assert.equal(next.hero.memory,gift);
  if(spire){
    await held('j');await p.waitForTimeout(1438);await key('u');
    await p.waitForTimeout(681);await held();
    const hero=(await read()).run.hero;
    assert.equal(hero.reprises,1);assert.ok(hero.replayed>0);
    await snap('key-gift');
    await log('The Key memory unlocked the echo for a new Ascetic at the first bell');
  }
  if(river){
    await key('e');await p.waitForTimeout(180);
    const fires=(await read()).run.fields.filter(f=>f.kind==='wakeFire');
    assert.equal(fires.length,2);assert.ok(fires.every(f=>f.left>0));
    await snap('wheel-gift');
    await log('Two orbiting fires in the next campaign from the Pilot’s Wheel memory');
  }
  await p.keyboard.press('Escape');
  assert.equal(phases.size,fromGate?3:river||spire?12:9);
  if(silentEngine)assert.equal(mainTheme.size,0);
  else if(fromGate)assert.ok(spire?mainTheme.has('spire'):mainTheme.has('tide')&&mainTheme.has('warden'));
  else assert.equal(mainTheme.size,river||spire?5:4);
  assert.equal(withAudio,!silentEngine);
  await log('Passed final boss and post-game unlocks. Audio clock playing',withAudio);
},{name,limit:2400,width:+process.env.W||1366,height:+process.env.H||830,watch:true});
