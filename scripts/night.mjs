// Compare the finished compositor on the standard, single-file entry point.
// No game state or shader uniforms are set from the browser driver.
import assert from 'node:assert/strict';
import {session} from './session.mjs';
import {keys} from '../src/game/storage.js';
import {adopt,checkpoints,click,visible} from './test-files.mjs';

async function measure(page){
  const bytes=await page.screenshot();
  return page.evaluate(async png=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
    const c=document.createElement('canvas');c.width=480;c.height=300;
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0,c.width,c.height);
    const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    const hist=new Uint32Array(256);
    let amber=0,cold=0,total=0;
    for(let i=0;i<pixels.length;i+=4){
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2],y=Math.round(.213*r+.715*g+.072*b);
      if(r>139&&g>54&&r>b*1.65)amber++;
      if(b>49&&b-r>23&&b>g) cold++;
      hist[y]++;total+=y;
    }
    const n=pixels.length/4;
    const quantile=target=>{
      let sum=0;
      for(let i=0;i<256;i++)if((sum+=hist[i])>=target*n)return i;
    };
    return {mean:+(total/n).toFixed(1),p10:quantile(.1),p50:quantile(.5),p94:quantile(.94),
      amber:+(100*amber/n).toFixed(2),cold:+(100*cold/n).toFixed(2)};
  },bytes.toString('base64'));
}
const compare=process.argv.includes('--compare');
const ref=process.argv[process.argv.indexOf('--compare')+1];
const quick=process.argv.includes('--opening');
let original;
async function study(name,build,previous){
  process.env.BUILD=build;
  await session(async({page:p,shot,url})=>{
    assert.ok(url.startsWith('file:')&&!url.includes('?'));
    const key=k=>p.keyboard.press(k),act=a=>click(p,a),wait=ms=>p.waitForTimeout(ms);
    const photo=async(id,h=true)=>{
      if(h)await key('h');
      await wait(380);
      const frame=await measure(p);
      await shot(id);
      assert.ok(frame.p94>45&&frame.p50>14&&frame.p94-frame.p10>40,id+' '+JSON.stringify(frame));
      console.log(name,id,JSON.stringify(frame));
      if(h)await key('h');
      return frame;
    };
    await wait(2421);await shot('title');
    const base=await photo('belfry');
    if(previous){original=base;return;}
    assert.ok(base.amber>1&&base.cold>9);
    if(original){
      assert.ok(base.p50<original.p50);
      assert.ok(base.cold>original.cold);
    }
    await act('settings');await act('toggle:weather');await act('toggle:bright');
    await key('Escape');await p.reload();await visible(p,'play').waitFor();
    await wait(410);
    const prefs=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),keys().prefs);
    assert.equal(prefs.weather,false);assert.equal(prefs.bright,true);
    const lifted=await photo('lifted');
    assert.ok(lifted.p50>base.p50+4,'Shadow lift should help in bright surroundings');
    for(const [width,height] of [[1024,640],[1920,810],[1440,900]]){
      await p.setViewportSize({width,height});await act('settings');await wait(107);
      const limits=await p.locator('.settings-panel').boundingBox();
      assert.ok(limits.y>=0&&limits.y+limits.height<=height+.5,JSON.stringify(limits));
      await key('Escape');
    }
    await act('settings');await act('toggle:weather');await act('toggle:bright');await key('Escape');
    if(quick)return;
    const {cleared,milestones}=checkpoints();
    const stages=[['gate',cleared.get(3)],['garden',cleared.get(5)],['works',cleared.get(11)],
      ['river',milestones.get('ferry')],['warning',milestones.get('boss')],['sunrise',cleared.get(16)]];
    for(const [name,save] of stages){
      await adopt(p,save);await act('play');await wait(name==='sunrise'?5717:390);
      await photo(name,!['warning','river'].includes(name));
      await key('Escape');await act('savequit');
      const snapshot=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).data,keys().journey);
      assert.equal(snapshot.stage,JSON.parse(save).journey.data.stage);
    }
  },{name,width:1440,height:900,limit:280});
}
if(compare)await study('before-night',ref,true);
await study('night','release/Mednoyar.html',false);
