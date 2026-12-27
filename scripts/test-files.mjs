// Offline browser tests use these helpers for both imported game saves
// and normal downloads. All fixtures originate in isolated test campaigns.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {drive} from '../tests/driver.mjs';
import {emptyBook,pack,recordProgress,archiveTag} from '../src/game/storage.js';

export const visible=(page,act)=>page.locator('[data-act="'+act+'"]:visible').last();
export const click=(page,act)=>visible(page,act).click({timeout:45000});

export async function receive(page){
  const start=Date.now();
  // There is no navigation here. Wait for the file itself even when full
  // Chrome treats a blob URL as a pending navigation.
  const [file]=await Promise.all([
    page.waitForEvent('download',{timeout:60000}),
    visible(page,'export').click({noWaitAfter:true,timeout:45000})
  ]);
  assert.match(file.suggestedFilename(),/^Mednoyar-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(await file.failure(),null);
  const raw=await readFile(await file.path(),'utf8');
  const content=JSON.parse(raw);
  assert.equal(content.format,archiveTag);
  console.log('Downloaded',raw.length,'characters in',Date.now()-start,'ms, version',content.version);
  return raw;
}
export async function selectFile(page,raw){
  const chooser=page.waitForEvent('filechooser');
  await click(page,'import');
  await (await chooser).setFiles({name:'Journey.json',mimeType:'application/json',buffer:Buffer.from(raw)});
}
export async function adopt(page,raw){
  await click(page,'chronicle');await selectFile(page,raw);
  await click(page,'adopt');
  await page.locator('#play').waitFor({state:'visible'});
}
export function checkpoints(){
  const cleared=new Map(),milestones=new Map(),profile=emptyBook();
  const {win}=drive({seed:848131773,gear:'staff',element:'frost',path:2,river:'000',
    pets:['rook','moth','newt'],forge:['frost','storm'],hardPath:true,onStep(g){
      if(g.over)return;
      if(g.baseTime&&!g.recorded)recordProgress(profile,g);
      if(g.clear&&!g.modal&&!g.pendingLevels&&!cleared.has(g.stage)){
        recordProgress(profile,g);cleared.set(g.stage,pack(profile,g));
      }
      const t=g.tide;
      if(!g.modal&&!g.clear&&t&&!milestones.has(g.room.goal)){
        const rescue=g.boss?.cast?.skiff===2&&g.boss.cast.left>3.3;
        if(t.lanterns.some(p=>p.charge>.43&&p.charge<1)||t.boat?.progress>.47||
           t.eddies.length&&g.marks.some(m=>m.style==='water')||rescue){
          recordProgress(profile,g);
          milestones.set(g.room.goal,pack(profile,g));
        }
      }
      if(g.modal==='crossing'&&!milestones.has('crossing'))milestones.set('crossing',pack(profile,g));
      if(g.stage===12&&g.modal==='map'&&!milestones.has('map'))milestones.set('map',pack(profile,g));
    }});
  assert.ok(win);
  assert.equal(cleared.size,17);assert.equal(milestones.size,6);
  return {cleared,milestones};
}

// A compositor capture includes the actual output of the full-screen pass.
export async function sampleFrame(p,clip){
  const buf=await p.screenshot({clip});
  return p.evaluate(async encoded=>{
    const img=new Image();img.src='data:image/png;base64,'+encoded;
    await img.decode();
    const c=document.createElement('canvas');c.width=128;c.height=80;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0,128,80);
    const a=ctx.getImageData(0,0,128,80).data;
    let light=0,detail=0;
    for(let i=0;i<a.length;i+=4){
      const v=(a[i]+a[i+1]+a[i+2])/3;
      light+=v;
      if(v>35)detail++;
    }
    return {avg:Math.round(light*4/a.length),percent:Math.round(detail*400/a.length)};
  },buf.toString('base64'));
}

// A deterministic tower run with all three schools and companions.
// All files are collected from real choices, before and during the new fights.
export function spireCheckpoints(){
  const cleared=new Map(),milestones=new Map(),book=emptyBook();
  const {win}=drive({seed:848131773,gear:'staff',element:'frost',path:2,pets:['rook','moth','newt'],
    forge:['frost','storm'],hardPath:true,duels:['boar','owl','kite'],spire:'000',onStep(g){
      if(g.stage<12||g.over)return;
      if(g.baseTime&&!g.recorded)recordProgress(book,g);
      const capture=(id,collection=milestones)=>{
        if(collection.has(id))return;
        recordProgress(book,g);collection.set(id,pack(book,g));
      };
      if(g.modal==='crossing')capture('crossing');
      if(g.modal==='map'&&g.routes[0].act===4)capture('map'+g.stage);
      if(!g.modal&&g.clear&&!g.pendingLevels)capture(g.stage,cleared);
      if(g.modal||g.clear||!g.sky)return;
      const s=g.sky,t=g.tape;
      if(g.room.goal==='hands'&&g.roomTime>.85&&t?.cool===0&&!t.actor)capture('dial');
      if(g.room.goal==='hands'&&g.marks.some(m=>m.hand))capture('sweep');
      if(g.room.goal==='twins'&&t?.actor&&t.actor.next>0)capture('tether');
      if(s.twin)capture('twin');
      if(s.star&&s.next===1)capture('star');
      if(s.lock){
        const p=s.lock,id=g.boss.phase;
        capture('stop'+id);
        if(!p.lunar&&p.imprinted)capture('imprinted'+id);
        if(!p.lunar&&p.imprinted&&p.solar)capture('trace'+id);
      }
      if(s.saved===2)capture('restored');
    }});
  assert.ok(win);assert.equal(cleared.size,5);
  return {cleared,milestones};
}
