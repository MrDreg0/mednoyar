import {TouchPad} from './touch.js';
import {screenVector,unit,dist} from '../math.js';
import {safePoint} from '../game/rooms.js';
const bindings={KeyU:'echo',KeyY:'companion',KeyT:'star',KeyL:'star',KeyV:'switch',Space:'roll',ShiftLeft:'roll',ShiftRight:'roll',KeyQ:'spell',KeyE:'ring',KeyF:'interact',KeyR:'potion',KeyK:'tech',KeyX:'tech'};
const moveKeys=['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const auto=['KeyJ','KeyZ'];
export class Input {
  constructor(canvas,app){
    this.app=app;this.pointer={x:0,y:0};this.lastMouse=-10000;
    this.held=new Set();this.reset();
    this.touch=new TouchPad(this,canvas);
    window.addEventListener('keydown',e=>this.key(e));
    window.addEventListener('keyup',e=>{this.held.delete(e.code);this.keys.delete(e.code);if(e.code==='Tab')app.ui.mapHeld=false;});
    window.addEventListener('pointerup',e=>{if(e.pointerType!=='touch'&&e.button===0)this.attack=false;});
    window.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')this.reset();});
    canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')this.aim(e);});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'||app.overlay||app.run.modal||app.photo)return;
      if(e.button!==0&&e.button!==2)return;
      e.preventDefault();
      if(!app.run.started){app.start();return;}
      this.aim(e);
      if(e.button===0&&app.run.clear){this.walkTo(e.clientX,e.clientY);return;}
      if(e.button===0){this.attack=true;this.queue.attack=true;}
      if(e.button===2)this.queue.tech=true;
    });
    canvas.addEventListener('wheel',e=>{
      if(!app.run.started||app.run.modal||app.overlay||e.ctrlKey)return;
      app.setZoom(app.settings.zoom-Math.sign(e.deltaY)*.0625);
    },{passive:true});
  }
  aim(e){
    this.pointer.x=e.clientX;this.pointer.y=e.clientY;
    this.lastMouse=performance.now();
  }
  target(g){
    const v=this.app.stage,c=this.pointer;
    let pick=null,best=1;
    // Project an ellipse around each torso. The floor intersection behind
    // a tall monster gives the wrong aim when the cursor is over its head.
    for(const e of g.foes){
      if(e.dead||e.born>.286)continue;
      const low=e.type==='hound'||e.type==='spore';
      const p=v.project(e.x,e.z,e.scale*(low?.66:1.02));
      const dx=(p.x-c.x)/((e.r+.294)*v.ppm);
      const dy=(p.y-c.y)/(e.scale*v.ppm*(low?.841:1.127));
      const score=dx*dx+dy*dy;
      if(score<best){pick=e;best=score;}
    }
    this.hover=pick?.id;
    return pick||v.ground(c.x,c.y);
  }
  walkTo(x,y){
    const {run:g,ui,stage:v}=this.app;
    this.attack=false;
    const hit=ui.dropBoxes?.find(box=>Math.abs(box.x-x)<box.w*.5&&Math.abs(box.y-y)<12);
    let drop=hit&&g.drops.find(d=>d.id===hit.id);
    if(!drop)drop=g.drops.find(d=>{
      const p=v.project(d.x,d.z,.407);
      return Math.hypot(p.x-x,p.y-y)<v.ppm*.619;
    });
    const exit=g.stage?g.room.exit:g.room.bell;
    const q=v.project(exit.x,exit.z,g.stage?.961:2.19);
    if(drop)this.walk={x:drop.x,z:drop.z,kind:'drop',id:drop.id};
    else if(Math.hypot(q.x-x,q.y-y)<v.ppm*(g.stage?1.728:2.179))this.walk={x:exit.x,z:exit.z,kind:'exit'};
    else this.walk={...safePoint(g.room,v.ground(x,y),.476),kind:'ground'};
    this.walkUntil=g.time+7.88;
  }
  reset(release=false){
    this.touch?.reset();
    if(release)this.held.clear();
    // Preserve held movement and auto-attack through a talent choice. One-shot
    // commands and mouse buttons are always released when a panel changes.
    this.keys=new Set(this.held);this.queue={};this.attack=false;this.walk=null;this.hover=null;
    this.lastMouse=-10000;this.stick=null;this.manualTap=false;
  }
  key(e){
    const a=this.app,g=a.run,k=e.code;
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.target?.tagName==='INPUT'&&k!=='Escape'){
      if(e.target.id==='worldNumber'&&a.overlay==='character'&&(k==='Enter'||k==='NumpadEnter')){
        e.preventDefault();if(!e.repeat)a.start();
      }
      return;
    }
    if(k==='F11')return;
    if(['Enter','Space'].includes(k)&&e.target?.tagName==='BUTTON'&&e.target.matches(':focus-visible')){
      if(!g.started||g.modal||a.overlay)return;
    }
    if(k==='Escape'||k==='KeyP'){
      e.preventDefault();
      if(!e.repeat)a.back();
      return;
    }
    if(k==='KeyM'){if(!e.repeat)a.toggleSound();return;}
    if(k==='KeyH'&&!e.repeat&&!a.overlay&&(!g.modal||g.modal==='win')){a.togglePhoto();return;}
    if(a.photo)return;
    if(a.overlay||g.modal){
      if(!e.repeat)a.shortcut(k);
      return;
    }
    if(k==='Enter'&&!g.started){e.preventDefault();if(!e.repeat)a.start();return;}
    if(k==='KeyN'&&g.clear&&!e.repeat){a.openForge();return;}
    if(k==='KeyI'||k==='KeyB'){
      if(g.started&&!e.repeat)a.openBag();return;
    }
    if(k==='Tab'&&g.started){e.preventDefault();a.ui.mapHeld=true;return;}
    if(k==='KeyC'&&!e.repeat){a.panel('help');return;}
    if(k==='KeyG'&&g.clear&&!e.repeat){a.goToExit();return;}
    if(!bindings[k]&&!moveKeys.includes(k)&&!auto.includes(k))return;
    e.preventDefault();
    if(e.repeat)return;
    this.touch.enable(false);
    if(!g.started)a.start();
    if(moveKeys.includes(k)||auto.includes(k))this.held.add(k);
    this.keys.add(k);
    if(bindings[k])this.queue[bindings[k]]=true;
    if(auto.includes(k))this.queue.attack=true;
  }
  take(){
    const pressed=(...list)=>list.some(k=>this.keys.has(k));
    const x=+pressed('ArrowRight','KeyD')-+pressed('ArrowLeft','KeyA');
    const z=+pressed('ArrowDown','KeyS')-+pressed('ArrowUp','KeyW');
    const m=this.stick||unit(x,z);
    const dir=screenVector(m.x,m.z);
    const command=this.queue;this.queue={};
    const keyboard=pressed(...auto)||this.touch.has('skill:attack');
    const manual=this.manualTap||this.touch.has('aim');this.manualTap=false;
    const mouse=this.attack||manual||!keyboard&&performance.now()-this.lastMouse<3400;
    const g=this.app.run;
    if(this.walk&&(x||z||this.attack||keyboard||!g.clear||command.interact||command.roll||command.tech||g.time>this.walkUntil))this.walk=null;
    if(this.walk){
      const w=this.walk;
      const threshold=w.kind==='ground'?.152:w.kind==='drop'?1.483:g.stage?2.49:4.481;
      if(dist(w,g.hero)<threshold){
        if(w.kind==='exit')this.app.goToExit();
        if(w.kind==='drop'){command.interact=true;command.targetId=w.id;}
        this.walk=null;
      }else{
        const a=g.flow.towards(g.hero,w);
        dir.x=Math.sin(a);dir.z=Math.cos(a);
      }
    }
    if(!mouse||g.clear)this.hover=null;
    return {...command,attack:!!(this.attack||manual||keyboard||command.attack),aim:mouse&&!g.clear?this.target(g):null,mx:dir.x,mz:dir.z};
  }
}
