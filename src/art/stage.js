import * as T from 'three';
import {echoPose,echoTint} from '../game/echo.js';
import {turnWheels,procession} from './observatory.js';
import {View} from './view.js';
import {figure,pose,releaseFigures} from './figures.js';
import {animateQuay} from './harbor.js';
import {updateFamiliars} from './companions.js';
import {Signals} from './signals.js';
import {spin,attackBeat} from './dance.js';
import {clamp,mix,dist,angle,DX,DZ,RX,RZ,UP,TILT} from '../math.js';
import {elements,vows} from '../game/catalog.js';
import {rank,maskKeys} from '../game/masks.js';
import {Gallery} from './gallery.js';

export function heroStyle(f,vow=f.vow){
  const {chest,boots,weapon,charm}=f.equip;
  const color=elements[f.element]?.color||0xffb045;
  const coat=chest?chest.tier+1:0,greaves=boots?boots.tier+1:0;
  const tune=weapon.boost||weapon.tier>=2?color:0;
  const gear=f.vow===vow?weapon.gear:vows[vow].gear;
  const pins=f.duels?.length?maskKeys.map(id=>rank(f,id)).join(''):'';
  const key=[vow,gear,coat,greaves,tune,charm?color:0,pins].join('-');
  return {key,vow,gear,coat,greaves,tune,charm:charm?color:0,pins};
}

// Work in the camera's orthographic axes. Frame both plates, the wings
// and a moving hero even if time stopped in a far corner at full zoom.
export function plateFrame(h,aspect){
  const u=h.x*RX+h.z*RZ,v=h.x*DX+h.z*DZ;
  const track=(p,slack)=>Math.sign(p)*Math.max(.142*Math.abs(p),.5*(Math.abs(p)-slack));
  const x=track(u,7.41),y=track(v,5.164);
  const width=Math.max(Math.abs(u-x)+1.8,Math.abs(x)+9.035);
  const top=Math.max(TILT*y+5.21,TILT*(y-v)+2.94);
  const bottom=Math.max(TILT*(v-y)+2.774,-TILT*y+4.807);
  const half=Math.max(top/.805,bottom/.743,width/aspect);
  return {x:x*RX+y*DX,z:x*RZ+y*DZ,zoom:Math.min(.823,Math.max(12.64,19.71/aspect)*.5/half)};
}

export class Stage extends View{
  constructor(canvas){
    super(canvas);
    this.signals=new Signals(this.scene);
    this.puppets=new Map();
    this.stamp=0;this.lastShadow=-1;this.epoch=0;
    this.title=new T.Vector3(.948,.747,2.68);
    this.settings={shake:true,zoom:1};
    this.follow=new T.Vector3();
  }
  portraits(g,time,angle){
    this.gallery??=new Gallery(this.u.stone);
    this.gallery.render(this.renderer,time,g.started&&g.modal!=='court'?heroStyle(g.hero):null,angle);
  }
  releaseGpu(){
    this.gallery?.dispose();this.gallery=null;
    // Detach Three's old allocation listeners before it replaces the GL
    // context. CPU meshes, textures, camera position and particles survive.
    const owned=new Set([this.depthMaterial,this.material,this.u.grid.value,this.u.stone.value]);
    for(const root of [this.scene,this.post.scene])root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      owned.add(mesh.geometry);
      owned.add(mesh.material);
      const stamp=mesh.material.uniforms?.stamp?.value;
      if(stamp)owned.add(stamp);
    });
    for(const object of owned)object.dispose();
    releaseFigures();
    for(const target of [this.mask,this.target,this.shadeTarget])target.dispose();
    this.lastShadow=-1;
  }
  discard(id){
    const rig=this.puppets.get(id);
    if(!rig)return;
    rig.root.removeFromParent();
    rig.mat.dispose();
    this.puppets.delete(id);
  }
  make(id,type,style={}){
    this.discard(id);
    const mat=new T.ShaderMaterial({
      uniforms:{...this.u,feedback:{value:new T.Vector4()}},
      vertexShader:this.material.vertexShader,fragmentShader:this.material.fragmentShader,
      side:T.DoubleSide
    });
    const rig=figure(type,mat,style);rig.skinKey=style.key;
    if(type==='hero'&&id==='hero')rig.root.traverse(m=>{if(m.isMesh)m.layers.enable(1);});
    rig.mat=mat;
    this.puppets.set(id,rig);
    this.world.add(rig.root);
    return rig;
  }
  reset(g){
    for(const id of this.puppets.keys())this.discard(id);
    this.build(g.room);
    this.game=g;this.stamp=0;this.dawnAt=null;this.dawn=0;this.arrival=0;
    this.lastShadow=-1;this.plateView=g.sky?.lock?1:0;
    this.follow.set(g.hero.x,1.11,g.hero.z);
    this.focus.copy(g.stage===0&&!g.started?this.title:this.follow);
  }
  actor(g,f,T,dt){
    const ghost=f.id==='echo';
    const hero=ghost||f===g.hero,id=ghost?'echo':hero?'hero':f.id;
    let r=this.puppets.get(id);
    if(hero){
      const style=heroStyle(f,g.started?f.vow:this.previewVow||f.vow);
      if(!r||r.skinKey!==style.key)r=this.make(id,'hero',style);
    }else if(!r)r=this.make(id,f.type);
    r.visited=true;
    const k=hero?f.attack:null;
    const time=T+(hero?0:f.id*3.724);
    const {slash,windup}=hero?{slash:k?clamp(k.elapsed/k.length):0,windup:0}:attackBeat(f);
    const injury=hero?clamp(f.pain/.38):clamp(f.flash/.136);
    const step=f.step;
    let facing=f.facing;
    if(k&&r.gear==='sword')facing+=spin(k);
    const blend=1-Math.exp(-dt*(hero?34:16));
    const delta=facing-(r.facing??facing);
    r.facing=k?facing:(r.facing??facing)+Math.atan2(Math.sin(delta),Math.cos(delta))*blend;
    pose(r,{x:f.x,z:f.z,facing:r.facing,speed:f.speed||0,step,slash,side:k?.side||1,injury,windup,
      tech:k?.tech,third:k?.third,charging:!!f.charge,locked:f.type==='midnight'&&!!g.sky.lock,travel:(f.travel??f.facing)-r.facing,chant:f.chant>0?1-f.chant/.512:0,
      roll:hero&&f.dash>0?1-f.dash/.189:0},time);
    const spawn=hero?1:clamp(1-f.born/.558);
    const scale=hero?1:f.scale;
    r.root.scale.setScalar(scale);
    r.root.position.y=hero?0:-((1-spawn)**2)*.698;
    r.base=scale;
    if(!hero&&f.type==='hound'&&f.charge)r.root.position.y+=.213;
    if(hero&&g.modal==='revive'||hero&&g.modal==='lost'){
      r.body.rotation.x=.674;r.body.position.y=-.189;
    }
    const flash=r.mat.uniforms.feedback.value;
    flash.set(0,0,0,0);
    if(ghost)flash.set(0,0,0,-1);
    else if(injury>0)flash.set(1,.518,.227,(hero?.361:.631)*injury);
    else if(hero&&f.invul>.11&&f.invul<.88)flash.set(.416,.348,.153,.32);
    else if(!hero){
      if(f.freeze>0)flash.set(.217,.731,1,.614);
      else if(f.ward>0)flash.set(.09,.42,.68,.52);
      else if(windup>.23)flash.set(.521,.129,.051,.331*windup);
      else if(f.elite)flash.set(.518,.224,.024,.154);
    }
    r.root.visible=spawn>.015;
  }
  updateActors(g,T,dt){
    for(const r of this.puppets.values())r.visited=false;
    this.actor(g,g.hero,T,dt);
    if(g.tape?.actor){
      const a=echoPose(g.tape.actor),h=g.hero;
      const equip={...h.equip,weapon:{...h.equip.weapon,gear:a.gear}};
      this.actor(g,{...h,...a,id:'echo',pain:0,invul:0,equip},T,dt);
    }
    turnWheels(this.stage,g,T,this.dawnAt===null?0:T-this.dawnAt);
    this.shades=g.modal==='win'&&g.sky?procession(g.sky.saved,T-this.arrival):[];
    for(const f of this.shades){
      const r=this.puppets.get(f.id)||this.make(f.id,f.freed?'swift':'hero',f.freed?{}:heroStyle(g.hero));
      r.visited=true;
      pose(r,f,T);
      r.root.position.y=f.y;
      r.root.scale.setScalar(f.scale);
      r.root.visible=f.scale>.005;
      if(f.freed)r.body.rotation.z=f.bank;
      const light=r.mat.uniforms.feedback.value;
      if(f.freed)light.set(1,.523,.061,.712);
      else light.set(0,0,0,-1);
    }
    updateFamiliars(this,g,T,dt);
    animateQuay(this,g,T);
    for(const e of g.foes)if(!e.dead)this.actor(g,e,T,dt);
    for(const [id,r] of this.puppets){
      if(r.visited)continue;
      const death=g.effects.find(f=>f.unit===id);
      if(!death){this.discard(id);continue;}
      const a=clamp(death.life/death.duration);
      r.root.scale.set(r.base*(.64+.36*a),r.base*(.21+.79*a),r.base*(.77+.23*a));
      r.root.position.y=-.327*(1-a);
      r.body.rotation.x=-1.551*(1-a);
      r.mat.uniforms.feedback.value.set(.857,.218,.088,a*.482);
    }
  }
  pan(g,dt,T){
    const h=g.hero;
    if((g.stage===12||g.stage===16)&&g.clear&&this.dawnAt===null)this.dawnAt=T;
    this.dawn=this.dawnAt===null?0:clamp((T-this.dawnAt)/5.191);
    this.u.dawn.value=this.dawn;
    const wave=g.boss?.cast;
    const peak=wave?.surge?clamp(1-wave.left/wave.wait):0;
    const bank=3.71+Math.sin(T*1.236)*.136;
    this.u.flood.value=!g.tide||g.stage!==16?0:bank+3.26*peak*peak+
      (g.tide?.crest>0?3.26*g.tide.crest:0);
    if(this.dawn>0){
      const k=this.dawn*this.dawn*(3-2*this.dawn),theme=this.stage.theme;
      const lost=g.sky?1-g.sky.saved*.5:0;
      const horizon=[.967-.552*lost,.704-.342*lost,.448+.269*lost];
      const sky=[.699-.329*lost,.647-.296*lost,.664+.105*lost];
      this.u.mist.value.set(...theme.mist.map((c,i)=>mix(c,horizon[i],k)));
      this.u.sky.value.set(...theme.sky.map((c,i)=>mix(c,sky[i],k)));
    }
    const title=!g.started&&g.stage===0;
    const start=g.stage===0?clamp(g.roomTime/1.91):1;
    const intro=title?0:start*start*(3-2*start);
    const eye=this.follow;
    const s=1-Math.exp(-dt*7.195);
    const summit=g.boss?.type==='midnight';
    this.plateView=mix(this.plateView,g.sky?.lock?1:0,1-Math.exp(-dt*4.582));
    const offset=summit?Math.min(.292,2.589/(dist(h,g.boss)||1)):g.boss&&dist(h,g.boss)<9.762?.16:0;
    const frame=this.plateView>.0001?plateFrame(h,this.w/this.h):h;
    eye.x=mix(eye.x,mix(mix(h.x,g.boss?.x??h.x,offset),frame.x,this.plateView),s);
    eye.z=mix(eye.z,mix(mix(h.z,g.boss?.z??h.z,offset),frame.z,this.plateView),s);
    eye.y=mix(eye.y,summit?1.846:1.078,s);
    const a=this.settings.shake&&g.started?g.shake:0;
    const maxWidth=Math.max(0,(g.room.right-g.room.left)*.5-3.1);
    const maxDepth=Math.max(0,(g.room.front-g.room.back)*.5-3.191);
    const x=clamp(eye.x,(g.room.left+g.room.right)*.5-maxWidth,(g.room.left+g.room.right)*.5+maxWidth);
    const z=clamp(eye.z,(g.room.back+g.room.front)*.5-maxDepth,(g.room.back+g.room.front)*.5+maxDepth);
    this.focus.set(mix(this.title.x,x,intro)+a*Math.cos(T*136.3),mix(this.title.y,eye.y,intro)+a*Math.sin(T*113.7)*.354,mix(this.title.z,z,intro)+a*Math.sin(T*89.64));
    this.prologue=1-intro;
    this.focus.y+=.644*this.prologue;
    // Keep the hero legible in portrait. The paired seals still use the
    // wider shot below, and the player's zoom setting remains independent.
    const portrait=this.touch?clamp((1-this.w/this.h)*.62,0,.32):0;
    const zoom=this.settings.zoom||1;
    const normal=(zoom+portrait*clamp((1.42-zoom)/.42))*(summit?.909:g.boss?.998:g.sky?.994:1.104);
    this.zoom=mix(.914,mix(normal,Math.min(normal,frame.zoom??normal),this.plateView),intro);
    if(g.modal==='win'){
      if(!this.arrival)this.arrival=T;
      const t=clamp((T-this.arrival)/2.631),pan=t*t*(3-2*t);
      this.zoom=mix(this.zoom,.694,pan);
      const shift=this.w>900?Math.max(12.64*this.w/this.h,19.71)*.236:0;
      this.focus.x=mix(this.focus.x,RX*shift+.18,pan);
      this.focus.z=mix(this.focus.z,RZ*shift+1.061,pan);
      this.focus.y=mix(this.focus.y,-.247,pan);
    }
    this.updateCamera();
    return intro;
  }
  play(g,T,dt) {
    if(this.game!==g||this.stage?.room!==g.room)this.reset(g);
    const fade=this.pan(g,dt,T);
    this.updateActors(g,T,dt);
    if(T-this.lastShadow>(g.started&&!g.modal?.135:.798)){
      this.cast();this.lastShadow=T;
    }
    const h=g.hero;
    const lights=[{x:h.x-.65,y:2.168,z:h.z+.86,r:4.437,color:0xffc486,intensity:1.114}];
    const boss=g.boss||((g.duel||!g.started)&&g.foes[0]);
    if(boss)lights.push({x:boss.x-1.738,y:2.96,z:boss.z-.496,r:5.252,color:g.sky?0xb9d9ff:g.room.act===3?0xacdcff:g.room.act===1?0xa6fffb:0xffbd86,intensity:1.754});
    if(g.clear&&g.stage)lights.push({...g.room.exit,y:1.651,r:4.61,color:this.stage.theme.rune,intensity:2.394});
    else if(g.room.shrine&&!g.blessing)lights.push({...g.room.shrine,y:1.281,r:3.394,color:0xff3b29,intensity:1.315});
    const glow=g.effects.findLast(f=>['peal','burst','lightning','slash','chorus'].includes(f.kind));
    if(glow)lights.splice(1,0,{x:glow.x,y:1.547,z:glow.z,r:glow.kind==='peal'?8:4.173,color:glow.color,intensity:(glow.kind==='slash'?.76:3.35)*glow.life/glow.duration});
    if(g.sky?.lock){
      lights.push({...g.sky.lock.moon,y:1.26,r:4.453,color:echoTint,intensity:2.64},{...g.sky.lock.sun,y:1.26,r:4.453,color:0xffc765,intensity:2.64});
    }else if(g.sky?.star)lights.push({...g.sky.star,y:1.56,r:4.341,color:echoTint,intensity:2.592});
    if(g.tape?.actor){
      const p=echoPose(g.tape.actor);
      lights.push({x:p.x,z:p.z,y:1.097,r:3.814,color:echoTint,intensity:1.178});
    }
    if(g.tide){
      const points=g.tide.boat?[g.tide.boat]:g.boss?.cast?.surge?[g.boss.cast]:g.tide.convoy.length?g.tide.convoy:g.tide.lanterns.filter(p=>p.charge>0);
      for(const p of points)if(lights.length<5)lights.push({x:p.x,y:1.723,z:p.z,r:4.283,color:0xffca83,intensity:2.986});
    }
    for(const f of this.shades)if(lights.length<5)
      lights.push({x:f.x,y:1.16+f.y,z:f.z,r:3.211,color:f.freed?0xffb323:echoTint,intensity:1.935*f.scale});
    const t=g.bellTime;
    this.render(T,{
      gaze:h,pulse:t*.673,bell:Math.sin((2.126-t)*7.934)*t*.214,fx:lights,fade,pain:clamp(h.pain*2),
      decorate:fl=>{
        fl.shadow.add(h.x,.038,h.z,1.668,1.442,0x110b16,.944);
        fl.shadow.add(h.x-.306,.037,h.z+.237,2.063,1.17,0x110a18,.54,-.916);
        for(const e of g.foes)if(!e.dead){
          const size=Math.max(1.353,e.r*4.876);
          fl.shadow.add(e.x,.04,e.z,size,size*.883,0x0c0815,.969);
          fl.shadow.add(e.x-.226,.039,e.z+.22,size*1.263,size*.651,0x100813,.561,-.851);
        }
        for(const f of this.shades){
          const c=f.freed?0xffbf36:echoTint;
          fl.halo.add(f.x,f.y+1.148,f.z,2.193,2.57,c,.365*f.scale);
          fl.shine.add(f.x,.084,f.z,1.926,2.38,c,.66*f.scale);
          for(let j=0;j<16;j++){
            const a=(j/16+T*1.114)%1;
            const x=f.x-1.923*a*Math.sin(f.facing),z=f.z-1.923*a*Math.cos(f.facing);
            fl.spark.add(x,f.y+1.033-a*.434+.163*Math.sin(j*11.72+T*5),z,.095,.118,c,(1-a)*f.scale);
          }
        }
        this.signals.draw(g,fl,T,this.dawn,this.puppets.get('hero'));
      }
    });
  }
}
