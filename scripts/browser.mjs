import {session} from './session.mjs';
const name=process.argv[2]||'current';
await session(async({page,shot})=>{
  await page.waitForTimeout(+process.env.DELAY||850);
  console.log(await page.evaluate(async()=>{
    let t=performance.now(),times=[];
    for(let i=0;i<8;i++){const n=await Promise.race([new Promise(requestAnimationFrame),new Promise(ok=>setTimeout(()=>ok(0),400))]);if(!n)break;times.push(Math.round(n-t));t=n;}
    const gl=document.querySelector('canvas')?.getContext('webgl2');
    const ext=gl?.getExtension('WEBGL_debug_renderer_info');
    return {times,visible:document.visibilityState,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
  }));
  await shot();
},{name,width:+process.env.W||1440,height:+process.env.H||870});
