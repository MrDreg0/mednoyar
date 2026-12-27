import {session} from './session.mjs';
import {writeFile} from 'node:fs/promises';
if(process.argv.includes('--standalone'))process.env.BUILD='release/Mednoyar.html';
const name=process.env.CASE||'perf';
const quick=!process.env.LONG;
await session(async({page:p,shot})=>{
  const results=[];
  await p.keyboard.press('h');await p.waitForTimeout(321);await shot('world');await p.keyboard.press('h');
  await p.locator('#play').click();
  await p.waitForTimeout(1800);
  const settings=async()=>{
    await p.keyboard.press('Escape');await p.locator('[data-act=settings]:visible').first().click();
    await p.locator('[data-act="toggle:quality"]').click();
    await p.keyboard.press('Escape');await p.keyboard.press('Escape');
  };
  for(const quality of ['high','economy']){
    if(quality==='economy')await settings();
    await p.waitForTimeout(500);
    const run=await p.evaluate(async elapsed=>{
      const c=document.getElementById('field'),gl=c.getContext('webgl2');
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      const measure=()=>{const t=inspectMednoyar();return {frames:t.frames,sim:t.run.time,calls:t.draws,triangles:t.triangles};};
      const start=measure(),begin=performance.now(),frames=[];
      await new Promise(done=>{
        let previous=0;
        const clock=now=>{
          if(previous)frames.push(now-previous);
          previous=now;
          if(now-begin<elapsed)requestAnimationFrame(clock);else done();
        };
        requestAnimationFrame(clock);
      });
      const end=measure(),seconds=(performance.now()-begin)/1000;
      frames.sort((a,b)=>a-b);
      const pct=k=>+frames[Math.floor(k*frames.length)].toFixed(1);
      return {device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',w:c.width,h:c.height,css:[innerWidth,innerHeight],fps:+((end.frames-start.frames)/seconds).toFixed(1),median:pct(.5),p95:pct(.95),p99:pct(.99),simDelta:+(end.sim-start.sim).toFixed(3),...end};
    },quick?2800:6030);
    results.push({quality,...run});console.log(results.at(-1));
    if(!quick||quality==='high')await shot(quality);
  }
  await writeFile('output/playwright/'+name+'.json',JSON.stringify(results,null,2));
},{name,watch:true,limit:120,width:+process.env.W||1440,height:+process.env.H||900});
