import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';

export async function session(callback,{name='default',width=1440,height=870,watch=false,limit=120}={}){
  const out='output/playwright';
  await mkdir(out,{recursive:true});
  const shell=resolve('output/chromium/chrome-mac/headless_shell');
  const executable=existsSync(shell)&&!process.env.CURRENT?{executablePath:shell}:process.env.CURRENT==='chrome'?{channel:'chrome'}:{};
  const args=['--mute-audio','--disable-background-networking','--no-first-run','--enable-gpu'];
  if(process.argv.includes('--software'))args.push('--use-angle=swiftshader');
  else if(process.platform==='darwin')args.push('--use-angle=metal');
  const browser=await chromium.launch({...executable,headless:true,timeout:150000,args});
  const stop=setTimeout(()=>browser.close(),limit*1000);
  const errors=[];
  try{
    const local=process.env.URL||pathToFileURL(resolve(process.env.BUILD||'dist/index.html')).href;
    const url=local+(watch?'?inspect=1':'');
    const offline=url.startsWith('file:');
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:+process.env.DPR||1,offline});
    const origin=new URL(url).origin;
    page.on('request',r=>{
      if(/^https?:/.test(r.url())&&(offline||new URL(r.url()).origin!==origin))errors.push('Unexpected network request '+r.url().slice(0,160));
    });
    const log=(tag,value)=>console.log(tag,value);
    page.on('pageerror',e=>{errors.push(String(e));console.error('Error',e);});
    page.on('console',m=>{
      if(m.type()==='error')errors.push(m.text());
      if(m.type()==='error'||m.type()==='warning')log(m.type(),m.text().slice(0,2400));
    });
    const shot=async scene=>{
      const path=out+'/'+name+(scene?'-'+scene:'')+'.png';
      await page.screenshot({path,timeout:26000});console.log('Saved '+path);
    };
    await page.goto(url);
    await page.waitForSelector('#play',{timeout:12000});
    await page.evaluate(()=>document.fonts.ready);
    await callback({page,shot,url,out,errors,log});
    if(errors.length)throw Error(errors[0].slice(0,900));
  }finally{clearTimeout(stop);await browser.close();}
}
