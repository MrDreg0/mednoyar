// A resize clears the WebGL drawing buffer. Check the first visible frame
// without a delay, including screens that normally repaint less often.
import assert from 'node:assert/strict';
import {session} from './session.mjs';
import {sampleFrame} from './test-files.mjs';

process.env.BUILD=process.env.BUILD||'release/Mednoyar.html';
await session(async({page,shot})=>{
  const sizes=[[1280,720],[1024,576],[1366,768],[1024,768],[1728,792],[1440,900]];
  const dark=[];
  const key=k=>page.keyboard.press(k);
  const count=2*sizes.length;
  const run=async label=>{
    await page.waitForTimeout(442);
    const frames=[];
    const base=await sampleFrame(page);
    assert.ok(base.percent>8,JSON.stringify(base));
    for(let i=0;i<count;i++){
      const [width,height]=sizes[i%sizes.length];
      await page.setViewportSize({width,height});
      const frame=await sampleFrame(page);
      frames.push(frame.percent);
      if(frame.percent<6||frame.avg<8){
        dark.push([label,i,width,height,frame]);
        if(dark.length===1)await shot('after');
      }
    }
    console.log(label,'initial',base,'visible area (%)',JSON.stringify(frames));
  };
  await key('h');await run('title');
  await key('h');await page.locator('#play').click();
  await page.waitForTimeout(822);
  await key('h');await run('photo');
  await key('h');await run('battle');
  console.log('Resizes',count*3,'blank',dark.length);
  assert.equal(dark.length,0,JSON.stringify(dark.slice(0,3)));
},{name:process.env.CASE||'resize',width:1440,height:900});
