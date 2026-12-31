import {observeLanguage} from './language-audit.mjs';
import { chromium, webkit, devices } from 'playwright';
import {VERSION} from '../src/game/run.js';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';

export const testLanguage=process.env.GAME_LANGUAGE||'en';
if(!['en','ru'].includes(testLanguage))throw Error('GAME_LANGUAGE must be en or ru');
export const expected=(en,ru)=>testLanguage==='en'?en:ru;

export async function session(callback,{name='default',width=1440,height=870,watch=false,limit=120,mobile=false,profile='preset',audit=process.env.AUDIT_LANGUAGE==='1'}={}){
  const out='output/playwright';
  await mkdir(out,{recursive:true});
  const shell=resolve('output/chromium/chrome-mac/headless_shell');
  const executable=process.env.CHROMIUM_SHELL?{executablePath:resolve(process.env.CHROMIUM_SHELL)}:existsSync(shell)&&!process.env.CURRENT?{executablePath:shell}:process.env.CURRENT==='chrome'?{channel:'chrome'}:{};
  const args=['--mute-audio','--disable-background-networking','--no-first-run','--enable-gpu'];
  if(process.argv.includes('--software'))args.push('--use-angle=swiftshader');
  else if(process.platform==='darwin')args.push('--use-angle=metal');
  const silentEngine=(process.env.CURRENT||(process.platform==='darwin'?'webkit':'chromium'))==='webkit';
  const browser=silentEngine?await webkit.launch({headless:true,timeout:150000})
    :await chromium.launch({...executable,headless:true,timeout:150000,args});
  const stop=setTimeout(()=>browser.close(),limit*1000);
  const errors=[];
  try{
    const local=process.env.URL||pathToFileURL(resolve(process.env.BUILD||'dist/index.html')).href;
    const url=local+(watch?'?inspect=1':'');
    const offline=url.startsWith('file:');
    const device=mobile?devices[silentEngine?'iPhone 13':'Pixel 5']:null;
    const page=await browser.newPage({
      ...(mobile?{isMobile:true,hasTouch:true,userAgent:device.userAgent,screen:{width,height}}:{}),
      viewport:{width,height},deviceScaleFactor:+process.env.DPR||1,offline:offline&&!silentEngine
    });
    // WebKit's offline switch also blocks file: on certain platforms. Block
    // HTTP explicitly. Never open system browser profiles or change OS volume.
    if(audit)await page.context().addInitScript(observeLanguage);
    if(profile==='preset')await page.context().addInitScript(lang=>{
      if(!localStorage.getItem('mednoyar.language'))localStorage.setItem('mednoyar.language',lang);
    },testLanguage);
    if(silentEngine||mobile){
      if(offline)await page.context().route(/^https?:/,r=>r.abort());
      // A second mute barrier covers the intentionally empty profile as well.
      await page.context().addInitScript(()=>{
        for(const key of ['AudioContext','webkitAudioContext']){
          Object.defineProperty(window,key,{value:undefined,configurable:true});
        }
        HTMLMediaElement.prototype.play=async function(){this.muted=true;};
      });
      if(profile!=='fresh')await page.context().addInitScript(version=>{
        // The migration test may boot ANY older version in this new context.
        for(let n=1;n<=version;n++){
          const key='mednoyar.preferences.'+n;
          const settings=JSON.parse(localStorage.getItem(key)||'{}');
          localStorage.setItem(key,JSON.stringify({...settings,audio:false}));
        }
      },VERSION);
    }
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
    await callback({page,shot,url,out,errors,log,silentEngine});
    if(audit)console.log('English text audit',await page.evaluate(()=>window.languageAudit()));
    if(errors.length)throw Error(errors[0].slice(0,900));
  }finally{clearTimeout(stop);await browser.close();}
}
