// Start at the normal entry point with an empty journey and real touchscreen
// taps. WebKit's Playwright port exposes taps only, so multi-finger holds there
// use DOM PointerEvents. Chromium runs the same holds through its input stack.
import assert from 'node:assert/strict';
import {session,testLanguage} from './session.mjs';
import {dist,RX,RZ,DX,DZ,TILT,UP} from '../src/math.js';
import {keys,emptyBook,recordProgress,pack} from '../src/game/storage.js';
import {drive} from '../tests/driver.mjs';
import {Flow,clearSight} from '../src/game/rooms.js';

const standalone=process.argv.includes('--standalone');
if(standalone)process.env.BUILD='release/Mednoyar.html';
const engine=process.env.CURRENT||(process.platform==='darwin'?'webkit':'chromium');
const finale=process.argv.includes('--finale');
const spire=finale||process.argv.includes('--spire');
const name=[finale?'touch-finale':spire?'touch-spire':'touch',engine,testLanguage,standalone?'offline':'web'].join('-');

// A complete campaign from the normal balance harness. Keep a second weapon
// on the way to the summit so all nine skill buttons are present at once.
function summit(){
  let save;
  const profile=emptyBook();
  const {win}=drive({seed:848131773,gear:'staff',element:'frost',path:2,spire:'000',
    pets:['rook','moth','newt'],forge:['frost','storm'],duels:['boar','kite','owl'],
    onStep(g){
      if(g.modal==='loot'&&!g.hero.reserve&&g.item?.gear&&g.item.gear!=='staff')g.take('reserve');
      if(g.stage===16&&!save){recordProgress(profile,g);save=pack(profile,g);}
    }});
  assert.ok(win&&save);
  return save;
}

async function contacts(p,webkit){
  const cdp=webkit?null:await p.context().newCDPSession(p);
  const points=new Map();
  async function send(type,point){
    if(cdp){
      await cdp.send('Input.dispatchTouchEvent',{
        type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[...points.values()]
      });
      return;
    }
    await p.evaluate(({type,point})=>{
      const {id,x,y}=point;
      const event={touchStart:'pointerdown',touchMove:'pointermove',touchEnd:'pointerup',touchCancel:'pointercancel'}[type];
      const target=document.elementFromPoint(x,y)||document.body;
      target.dispatchEvent(new PointerEvent(event,{
        pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true,
        isPrimary:id===1,button:0,buttons:type==='touchEnd'||type==='touchCancel'?0:1
      }));
    },{type,point});
  }
  return {
    async press(id,selector,dx=0,dy=0){
      const b=await p.locator(selector).boundingBox();assert.ok(b,selector);
      const point={id,x:Math.round(b.x+b.width*(.5+dx)),y:Math.round(b.y+b.height*(.5+dy))};
      points.set(id,point);
      await send('touchStart',point);
    },
    async move(id,dx,dy){
      const pt=points.get(id);pt.x+=dx;pt.y+=dy;
      await send('touchMove',pt);
    },
    async release(cancel=false){
      const type=cancel?'touchCancel':'touchEnd';
      if(cdp)await send(type);
      else for(const pt of points.values())await send(type,pt);
      points.clear();
    }
  };
}
function ground(t,d){
  const x=d.x-t.focus[0],z=d.z-t.focus[2];
  return [t.screen[0]/2+(x*RX+z*RZ)*t.scale,t.screen[1]/2+((x*DX+z*DZ)*TILT-(.407-t.focus[1])*UP)*t.scale];
}
await session(async({page:p,shot,silentEngine})=>{
  const read=()=>p.evaluate(()=>inspectMednoyar());
  const run=async()=>(await read()).run;
  const tap=async selector=>p.locator(selector).last().tap({timeout:7500});
  const act=action=>tap('[data-act="'+action+'"]:visible');
  // A killing blow may open a forced choice between reading a combat
  // snapshot and sending the next input. Never tap through that panel.
  const cast=async skill=>{
    try{await p.locator('#key-'+skill).tap({timeout:1500});}
    catch(error){
      const now=await run();
      if(error.name!=='TimeoutError'||(!now.clear&&!['talent','revive'].includes(now.modal)))throw error;
    }
  };
  const wait=fn=>p.waitForFunction(fn,undefined,{timeout:10000});
  const visible=async selector=>p.locator(selector).waitFor({state:'visible',timeout:8000});
  const settle=async()=>p.waitForTimeout(190);
  const pad=await contacts(p,silentEngine);
  const capture=async label=>{await settle();await shot(label);};
  const safe=async(w,h,t=0,r=0,b=0,l=0)=>{
    await p.setViewportSize({width:w,height:h});
    await p.evaluate(insets=>{
      for(const [key,n] of Object.entries(insets))document.body.style.setProperty('--safe-'+key,n+'px');
    },{t,r,b,l});
    await settle();
  };
  const layout=async()=>{
    const issues=await p.evaluate(()=>{
      const problems=[],style=getComputedStyle(document.body);
      const val=k=>parseFloat(style.getPropertyValue('--safe-'+k))||0;
      const box=document.querySelector('#modal');
      if(!box.hidden&&box.scrollWidth>box.clientWidth+1)problems.push('panel overflow '+box.scrollWidth+' / '+box.clientWidth);
      const prefix=!box.hidden?'#modal':document.querySelector('#landing').hidden?'#hud':'#landing';
      const buttons=[...document.querySelectorAll(prefix+' button')].filter(b=>b.getClientRects().length);
      for(const button of buttons){
        const {left,right,top,bottom,width,height}=button.getBoundingClientRect();
        const id=button.id||button.dataset.act||button.dataset.pad;
        if(left<val('l')-1||right>innerWidth-val('r')+1)problems.push('horizontal '+id);
        if(prefix==='#modal')continue;
        if(top<val('t')-1||bottom>innerHeight-val('b')+1)problems.push('vertical '+id);
        if(Math.min(width,height)<(innerHeight<=230?33:39))problems.push('small '+id);
        const over=document.elementFromPoint(left+width/2,top+height/2);
        if(!button.contains(over))problems.push('blocked '+id+' by '+over?.outerHTML.slice(0,70));
      }
      if(document.scrollingElement.scrollTop||visualViewport.scale!==1)problems.push('page gesture');
      return problems;
    });
    assert.deepEqual(issues,[],JSON.stringify(p.viewportSize())+' '+issues.join(', '));
  };
  try{
    await p.evaluate(()=>{
      window.taps={starts:0,ends:0,max:0,buttons:[]};
      window.addEventListener('touchstart',e=>{
        if(!e.isTrusted)return;
        taps.starts++;taps.max=Math.max(taps.max,e.touches.length);
        const button=e.target.closest('button');
        if(button)taps.buttons.push(button.id||button.dataset.act||button.dataset.pad);
      },true);
      window.addEventListener('touchend',e=>{if(e.isTrusted)taps.ends++;},true);
    });
    assert.ok(await p.locator('body.touch').count());
    assert.equal(await p.locator('html').getAttribute('lang'),testLanguage);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),keys().journey),null);
    if(spire){
      const buffer=Buffer.from(summit());
      await act('chronicle');await layout();
      const chooser=p.waitForEvent('filechooser');
      await act('import');
      await (await chooser).setFiles({name:'Summit.json',mimeType:'application/json',buffer});
      await act('adopt');await tap('#play');await visible('#key-echo');
      const start=await run();assert.equal(start.stage,16);
      assert.equal(await p.locator('#shortcuts button:visible').count(),9);
      if(finale){
        const portrait=process.argv.includes('--portrait');
        if(portrait)await safe(390,844,47,0,34);
        else await safe(844,390,0,47,21,47);
        // Follow the same moon → echo → sun instructions shown by the HUD.
        // All movement and abilities still go through the visible controls.
        const flow=new Flow(start.room),captures=new Set();
        let held=false,sx=0,sy=0;
        const release=async()=>{if(held)await pad.release();held=false;};
        for(let i=0;i<960;i++){
          const g=await run(),h=g.hero,lock=g.sky.lock;
          if(g.modal||g.clear){
            await release();
            if(g.modal==='talent'){await act('talent:'+g.choices[0]);continue;}
            if(g.modal==='revive'){await act('revive');continue;}
            assert.ok(!g.modal&&g.clear,'Boss fight interrupted by '+g.modal);
            await visible('#next');await layout();await shot('dawn');
            console.log('Keeper defeated. Saved minutes',g.sky.saved,'echoes',h.reprises,'HP',h.hp);
            assert.equal(g.sky.saved,2);
            await tap('#next');await visible('.end-panel');await layout();await capture('won');
            assert.equal((await run()).modal,'win');
            await act('photo');await p.touchscreen.tap(p.viewportSize().width/2,p.viewportSize().height/2);await visible('.end-panel');
            await safe(390,844,47,0,34);await layout();await capture('story');
            await act('home');await visible('#play');await act('chronicle');await layout();await capture('chronicle');
            assert.ok((await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).wins,keys().book))>0);
            assert.deepEqual(await p.evaluate(()=>languageAudit().errors),[]);
            console.log('Touch ending, photo, home and Chronicle passed');return;
          }
          const boss=g.foes.find(f=>f.type==='midnight'&&!f.dead);
          const d=boss?dist(h,boss):100,t=lock?(!lock.imprinted&&!lock.lunar?lock.moon:lock.sun):boss;
          const moving=t&&dist(h,t)>(lock ? .92 : 4.1);
          const aim=moving?flow.towards(h,t):0,u=Math.sin(aim),v=Math.cos(aim);
          const dx=moving?Math.round(46*(u*RX+v*RZ)):0,dy=moving?Math.round(46*(u*DX+v*DZ)):0;
          const stance=lock?'move':'attack';
          if(held!==stance){
            await release();
            await pad.press(1,'#stick');
            if(!lock)await pad.press(2,'#key-attack');
            held=stance;sx=0;sy=0;
          }
          if(dx!==sx||dy!==sy)await pad.move(1,dx-sx,dy-sy);
          sx=dx;sy=dy;
          const skill=lock?(!lock.imprinted&&!lock.lunar&&!g.tape.cool&&dist(h,lock.moon)<1.3?'echo':null):
            h.hp<230&&h.potions&&!h.potionCd?'potion':!h.techCd&&d<5?'tech':
            !h.spellCd&&d<5?'spell':h.resonance>=100&&d<5?'ring':
            !g.tape.cool&&g.tape.frames.length>52&&d<7?'echo':null;
          const frame=lock?(lock.imprinted?'sun'+g.sky.saved:'moon'+g.sky.saved):'phase'+g.sky.saved;
          if(!captures.has(frame)){captures.add(frame);await shot(frame);}
          if(skill){
            await release();await cast(skill);
          }
          await p.waitForTimeout(75);
        }
        throw Error('Keeper fight timed out');
      }
      await pad.press(1,'#stick',-.26);await pad.press(2,'#key-attack');
      await pad.press(3,'#key-switch');
      await wait(()=>inspectMednoyar().run.hero.swapCount===1);
      await settle();
      assert.equal((await run()).hero.equip.weapon.id,start.hero.reserve.id);
      assert.equal(await p.locator('#hud .held').count(),3,'weapon change lost contacts');
      await pad.release();
      await wait(()=>inspectMednoyar().run.hero.switchCd<=0);
      await tap('#key-switch');await wait(()=>inspectMednoyar().run.hero.swapCount>=2);
      await tap('#key-echo');
      await p.waitForFunction(n=>inspectMednoyar().run.hero.reprises>n,start.hero.reprises);
      const sizes=[[320,568],[360,640],[390,844,47,0,34],[412,915,25,0,24],
        [568,320],[667,375],[812,375,0,44,21,44],[844,390,0,47,21,47],
        [932,430,0,59,21,59],[740,312,0,32,16,32],[768,1024],[1024,768],[390,220],[320,180]];
      for(const size of sizes){
        await safe(...size);await layout();
        assert.equal(await p.locator('#modal').isVisible(),false);
        assert.equal(await p.locator('#shortcuts button:visible').count(),9);
        await shot(size[0]+'x'+size[1]);
      }
      await tap('#hudTools [data-act="pause"]');await visible('.menu-list');
      assert.deepEqual(await p.evaluate(()=>languageAudit().errors),[]);
      console.log('Nine active buttons, three contacts through swap, echo and '+sizes.length+' safe layouts passed');
      return;
    }
    await safe(320,568);await layout();await capture('compact');
    await act('character');await layout();await capture('classes-small');
    await act('language:'+(testLanguage==='en'?'ru':'en'));await layout();
    await act('language:'+testLanguage);
    await safe(390,844,47,0,34);
    await act('vow:mage');await layout();await capture('classes');
    await p.locator('#worldNumber').fill('848131773');
    await act('play');await visible('#key-star');
    const before=await run();
    assert.equal(before.hero.vow,'mage');assert.equal(before.seed,848131773);
    await layout();
    await tap('#key-star');await wait(()=>inspectMednoyar().run.hero.starCount===1);
    await tap('#key-tech');await wait(()=>inspectMednoyar().run.hero.techCd>0);
    await pad.press(1,'#stick');await pad.move(1,32,-31);
    await pad.press(2,'#key-attack');
    await wait(()=>document.querySelectorAll('#hud .held').length===2);
    await p.waitForTimeout(390);await shot('fight');
    const moved=await run();
    assert.ok(dist(moved.hero,before.hero)>.45,'stick did not move');
    assert.ok(moved.hero.attackCd>0||moved.hero.comboTime>0,'attack did not fire');
    await pad.move(1,95,-60);
    await pad.press(3,'#key-roll');await wait(()=>inspectMednoyar().run.hero.charges<2);
    await pad.release(true);
    assert.equal(await p.locator('#hud .held').count(),0);
    await settle();await tap('#key-roll');await wait(()=>inspectMednoyar().run.hero.charges===0);
    await pad.press(1,'#stick',.33);await pad.press(2,'#key-attack');
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await visible('.menu-list');await layout();
    assert.equal(await p.locator('#hud .held').count(),0);
    await pad.release();
    const frozen=await run();await settle();assert.equal((await run()).time,frozen.time);
    await act('photo');await wait(()=>document.querySelector('#ui').classList.contains('photo'));
    await p.touchscreen.tap(195,420);await visible('.menu-list');
    await act('settings');await layout();await capture('settings');await act('back');
    await act('help');await layout();await capture('guide');await act('back');
    await act('bag');await layout();
    await act('portrait');await act('turn:left');await capture('portrait');await act('back');
    await act('back');await act('back');
    await pad.press(1,'[data-pad="map"]');
    await visible('#hud.charting');await capture('arena-map');await pad.release();
    assert.equal(await p.locator('#hud.charting').count(),0);
    console.log('Native taps, star, technique, simultaneous move + attack, cancel, dash, blur, pause, settings, guide, equipment, portrait, map passed');
    // A real-time battle. Only touch actions reach the player. Never change
    // damage, inventory, RNG, in-game time, enemies or the save.
    const combat=async(stage)=>{
      let attacking=false,talents=0,sx=0,sy=0;
      const flow=new Flow((await run()).room);
      for(let n=0;n<620;n++){
        const g=await run(),h=g.hero;
        if(g.modal==='talent'){
          if(attacking){await pad.release();attacking=false;}
          await layout();await capture('talent');
          await act('talent:'+g.choices[0]);talents++;continue;
        }
        if(g.modal)throw Error('Unexpected panel '+g.modal);
        if(g.clear){
          if(attacking)await pad.release();
          console.log('Cleared',stage,'kills',h.kills,'level',h.level,'talents',talents,'seconds',g.time);
          return;
        }
        if(!attacking){
          await pad.press(1,'#key-attack');attacking=true;
          if(stage){await pad.press(2,'#stick');sx=0;sy=0;}
        }
        if(stage&&n%3===0){
          const target=g.foes.filter(e=>!e.dead).sort((a,b)=>dist(h,a)-dist(h,b))[0];
          const moving=target&&(dist(h,target)>5||!clearSight(g.room,h,target,.25));
          const a=moving?flow.towards(h,target):0,u=Math.sin(a),v=Math.cos(a);
          const dx=moving?Math.round((u*RX+v*RZ)*38):0,dy=moving?Math.round((u*DX+v*DZ)*38):0;
          if(sx!==dx||sy!==dy)await pad.move(2,dx-sx,dy-sy);
          sx=dx;sy=dy;
        }
        if(n===6)await shot('battle-'+stage);
        const skill=h.hp<51&&h.potions&&h.potionCd<=0?'potion':
          !h.techCd&&g.foes.length?'tech':h.resonance>=100?'ring':
          h.element&&!h.spellCd&&g.foes.length?'spell':null;
        if(skill){
          await pad.release();attacking=false;
          await cast(skill);
        }
        await p.waitForTimeout(100);
      }
      throw Error('Battle stalled');
    };
    await combat(0);await visible('#next');await layout();await capture('drops');
    const t=await read();
    assert.ok(t.run.hero.kills>0);
    const drop=t.run.drops.sort((a,b)=>dist(t.run.hero,b)-dist(t.run.hero,a))[0];
    assert.ok(drop);
    await p.touchscreen.tap(...ground(t,drop));
    await visible('.loot');await layout();await capture('loot');
    await act('back');await visible('#interact');
    await tap('#interact button');await visible('.loot');
    const loot=await run(),item=loot.drops.find(d=>d.id===loot.inspect).item;
    await act('take:equip');await tap('#hudTools [data-act="bag"]');
    await visible('.equipment');await layout();await capture('gear');
    assert.equal((await run()).hero.equip[item.slot].id,item.id);
    await act('smith');await layout();await capture('forge');await act('back');
    await act('back');await tap('#next');await visible('.attune');await layout();await capture('elements');
    await act('element:frost');await visible('.route-panel');await layout();await capture('routes');
    await safe(844,390,0,47,21,47);await layout();
    await act('route:0');await visible('#key-spell');await layout();
    await tap('#key-spell');await wait(()=>inspectMednoyar().run.hero.spellCd>0);
    await capture('landscape');
    const second=await run();assert.equal(second.stage,1);assert.equal(second.hero.element,'frost');
    await pad.press(1,'#stick',-.3);await pad.press(2,'#key-attack');
    await safe(667,375);await layout();
    assert.equal(await p.locator('#hud .held').count(),0);
    await pad.release();
    await combat(1);await visible('#next');
    const cleared=await run();
    assert.ok(cleared.hero.level>=2&&Object.keys(cleared.hero.perks).length,'No talent selected');
    await tap('#hudTools [data-act="bag"]');await visible('.equipment');await layout();
    const staff=cleared.hero.equip.weapon;
    await act('item:upgrade');
    assert.equal((await run()).hero.equip.weapon.boost,staff.boost+1);
    await capture('upgrade');await act('back');await tap('#next');await visible('.route-panel');
    await act('route:0');await visible('#key-spell');
    await tap('#hudTools [data-act="pause"]');await visible('.menu-list');await layout();await capture('pause');
    assert.deepEqual(await p.evaluate(()=>languageAudit().errors),[]);
    const taps=await p.evaluate(()=>window.taps);
    assert.ok(taps.starts>=18&&taps.ends>=18);
    assert.ok(taps.buttons.includes('key-star')&&taps.buttons.includes('key-spell'));
    if(!silentEngine)assert.ok(taps.max>=3);
    console.log('Trusted touch starts / ends / peak contacts',taps.starts,taps.ends,taps.max);
    await act('savequit');await p.reload();await visible('#play');await tap('#play');
    await visible('#key-spell');assert.equal((await run()).stage,2);
    await safe(1280,720);
    const origin=(await run()).hero;
    await p.keyboard.down('d');await p.waitForTimeout(400);await p.keyboard.up('d');
    assert.equal(await p.locator('body.touch').count(),0);
    assert.ok(dist(origin,(await run()).hero)>.35);
    await p.mouse.click(693,310);await wait(()=>inspectMednoyar().run.hero.attackCd>0);
    await capture('desktop');
    await p.touchscreen.tap(697,308);await visible('#stick');
    await tap('#hudTools [data-act="pause"]');await visible('.menu-list');
    assert.deepEqual(await p.evaluate(()=>languageAudit().errors),[]);
    console.log('Loot, interaction, forge, route, elemental skill, rotation, save/reload, desktop controls and touch return passed');
  }catch(e){
    await shot('failed');
    console.log('State',await p.evaluate(()=>{const g=inspectMednoyar().run;return [g.stage,g.modal,g.time,g.hero.hp,g.hero.kills,g.foes.length,window.taps?.buttons.slice(-6)];}));
    throw e;
  }
},{name,width:390,height:844,watch:true,mobile:true,audit:true,limit:210});
