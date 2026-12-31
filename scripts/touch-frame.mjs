// Exercise an unmodified HTTP entry in an inline player. The parent is a
// local fixture with room for host controls above and below the iframe.
import assert from 'node:assert/strict';
import {session,testLanguage} from './session.mjs';

process.env.URL||='http://127.0.0.1:4178/';
const sizes=[[320,180],[320,320],[320,500],[360,204],[390,220],[390,696],
  [412,232],[480,270],[568,270],[640,280],[740,300],[568,320]];
const name='touch-frame-'+(process.env.CURRENT||'default')+'-'+testLanguage;
await session(async({page:p,shot,url,silentEngine})=>{
  const host=new URL('embedded-player.html',url).href;
  await p.route(host,r=>r.fulfill({contentType:'text/html',body:`<!doctype html>
    <meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
    <style>body{margin:0;min-height:120vh;background:#111}iframe{display:block;border:0;width:100%;margin-top:20px;height:calc(100dvh - 84px)}</style>
    <iframe allowfullscreen></iframe>`}));
  await p.goto(host);
  const frame=p.frames()[1];
  await frame.goto(url);
  await frame.locator('#play').waitFor();
  await frame.evaluate(()=>document.fonts.ready);
  const act=name=>frame.locator('[data-act="'+name+'"]:visible').last().tap({timeout:7500});
  const check=async(state)=>{
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height:height+84});
      await frame.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height],{timeout:4000});
      await p.waitForTimeout(120);
      const problems=await frame.evaluate(()=>{
        const problems=[];
        for(const b of document.querySelectorAll('button')){
          if(!b.getClientRects().length)continue;
          const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          if(r.top<-.5||r.left<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5||
            !b.contains(document.elementFromPoint(x,y)))problems.push(b.dataset.act||b.id);
        }
        if(visualViewport.scale!==1||scrollY)problems.push('unexpected scroll or zoom');
        return problems;
      });
      assert.deepEqual(problems,[],state+' '+width+'x'+height+' '+problems.join(', '));
      if([180,220,320,696].includes(height))await shot(state+'-'+width+'x'+height);
    }
  };
  await check('title');
  await act('character');
  if(!silentEngine){
    // Start the swipe on a selectable card. Native menu scrolling must win
    // over activation without scrolling the host or blocking the next tap.
    const cdp=await p.context().newCDPSession(p);
    const drag=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:183,y,id:1}]});
    await drag('touchStart',222);
    for(let y=212;y>40;y-=13){await drag('touchMove',y);await p.waitForTimeout(25);}
    await drag('touchEnd');
    await frame.waitForFunction(()=>document.querySelector('#modal').scrollTop>30);
    assert.equal(await p.evaluate(()=>scrollY),0);
  }
  await act('vow:mage');await act('play');
  await frame.locator('#key-star').tap();
  await frame.locator('#constellation .lit').first().waitFor();
  await check('battle');
  await act('pause');await act('settings');await act('back');await act('back');
  await frame.locator('#key-attack').tap();
  await frame.locator('#key-attack.cooling').waitFor({timeout:4000});
  assert.equal(await p.evaluate(()=>scrollY),0);
  assert.deepEqual(await frame.evaluate(()=>languageAudit().errors),[]);
  console.log('Embedded player passed',sizes.length,'layouts, hero selection, star, pause, settings and attack');
},{name,width:390,height:780,mobile:true,audit:true});
