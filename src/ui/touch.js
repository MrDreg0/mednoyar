import {useTouch} from '../locale/index.js';

// A thumb owns its action until lifted, even if it slides over another button.
// Capture on the stable HUD root. Switching weapons replaces all its children.
export class TouchPad {
  constructor(input,field){
    this.input=input;this.app=input.app;this.field=field;
    this.hud=document.getElementById('hud');
    this.fingers=new Map();
    const coarse=matchMedia('(pointer: coarse)');
    this.enable(coarse.matches);
    coarse.addEventListener('change',()=>{this.enable(coarse.matches);this.app.redraw();});
    // A hybrid display may report a primary mouse. Let the first menu tap
    // reach its original target before rebuilding the layout for touch.
    window.addEventListener('click',()=>{
      if(!this.menuTap)return;
      this.menuTap=false;
      this.enable(true);this.app.redraw();
    });
    window.addEventListener('pointerdown',e=>this.down(e),true);
    window.addEventListener('pointermove',e=>this.move(e),true);
    window.addEventListener('pointerup',e=>this.up(e),true);
    window.addEventListener('pointercancel',e=>this.up(e,true),true);
    this.hud.addEventListener('lostpointercapture',e=>{if(e.target===this.hud)this.up(e,true);});
    // No compatibility click after an immediate skill or through a new panel.
    // Let the browser handle scrolling, text fields and native clicks in menus.
    this.hud.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
    field.addEventListener('touchend',e=>{
      if(e.cancelable)e.preventDefault();
      // Reveal the paused menu only after the last finger has left the photo.
      if(this.app.photo&&!e.touches.length)this.app.togglePhoto();
    },{passive:false});
    this.hud.addEventListener('contextmenu',e=>e.preventDefault());
    this.hud.addEventListener('click',e=>{
      if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)e.stopPropagation();
    });
    window.addEventListener('touchend',e=>{
      if(!e.touches.length&&this.fingers.size)this.reset();
    });
    window.addEventListener('orientationchange',()=>this.cancel());
  }
  enable(on){
    if(this.enabled===on)return;
    if(this.enabled!==undefined)this.input.reset(true);
    this.enabled=on;useTouch(on);
    document.body.classList.toggle('touch',on);
    this.app.stage.touch=on;
    this.app.ui.cache=null;
    this.app.ui.mapHeld=false;
  }
  down(e){
    const {app:a,input:i,hud}=this,g=a.run;
    this.menuTap=false;
    if(e.pointerType!=='touch'){
      if(e.target===this.field&&e.pointerType==='mouse')this.enable(false);
      return;
    }
    if(a.photo)return;
    if(!g.started||a.overlay||g.modal){
      this.menuTap=!this.enabled&&!!e.target.closest('[data-act]');
      return;
    }
    this.enable(true);
    const b=e.target.closest('button');
    let role=b?.dataset.pad||b?.dataset.act;
    if(e.target===this.field)role=g.clear?'walk':'aim';
    if(!role||b?.disabled||this.has(role))return;
    if(e.cancelable)e.preventDefault();
    const finger={role,element:b,x:e.clientX,y:e.clientY};
    this.fingers.set(e.pointerId,finger);
    try{hud.setPointerCapture(e.pointerId);}catch{} // Window listeners still track this pointer.
    b?.classList.add('held');
    if(role==='map'){
      a.ui.mapHeld=true;hud.classList.add('charting');
    }else if(role==='stick'){
      const r=b.getBoundingClientRect();
      finger.x=r.left+r.width/2;finger.y=r.top+r.height/2;
      finger.radius=r.width*.31;
      i.walk=null;
      this.move(e);
    }else if(role==='aim'){
      i.aim(e);i.manualTap=true;i.queue.attack=true;
    }else if(role.startsWith('skill:')){
      i.queue[role.slice(6)]=true;
    }
  }
  move(e){
    const f=this.fingers.get(e.pointerId);
    if(!f)return;
    if(f.role==='aim')this.input.aim(e);
    if(f.role!=='stick')return;
    const dx=e.clientX-f.x,dz=e.clientY-f.y,d=Math.hypot(dx,dz);
    const gain=Math.max(0,Math.min(1,(d/f.radius-.13)/.87))/(d||1);
    this.input.stick={x:dx*gain,z:dz*gain};
    this.paintStick(f.radius);
  }
  paintStick(radius){
    const stick=this.input.stick,knob=this.hud.querySelector('#stick i');
    if(knob)knob.style.transform=stick?'translate('+stick.x*radius+'px,'+stick.z*radius+'px)':'';
  }
  button(role){
    return this.hud.querySelector('[data-pad="'+role+'"],[data-act="'+role+'"]');
  }
  has(role){
    for(const f of this.fingers.values())if(f.role===role)return true;
    return false;
  }
  repaint(){
    for(const f of this.fingers.values()){
      this.button(f.role)?.classList.add('held');
      if(f.role==='stick')this.paintStick(f.radius);
    }
  }
  up(e,cancel=false){
    const f=this.fingers.get(e.pointerId);
    if(!f)return;
    this.fingers.delete(e.pointerId);
    const {role}=f,b=f.element?.isConnected?f.element:this.button(role),i=this.input;
    b?.classList.remove('held');
    if(role==='stick'){
      i.stick=null;this.paintStick();
    }else if(role==='map'){
      this.app.ui.mapHeld=false;this.hud.classList.remove('charting');
    }else if(role==='aim'){
      i.lastMouse=-10000;
      if(cancel){i.manualTap=false;delete i.queue.attack;}
    }else if(role.startsWith('skill:')){
      if(cancel)delete i.queue[role.slice(6)];
    }else if(!cancel&&role==='walk'){
      if(!i.stick&&this.app.run.clear&&Math.hypot(e.clientX-f.x,e.clientY-f.y)<18)i.walkTo(f.x,f.y);
    }else if(!cancel&&b&&!b.hidden){
      const r=b.getBoundingClientRect();
      if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
        this.app.handle(role);
      }
    }
  }
  reset(){
    for(const pointerId of this.fingers.keys())this.up({pointerId},true);
  }
  cancel(){
    this.menuTap=false;
    if(this.enabled)this.input.reset(true);
  }
}
