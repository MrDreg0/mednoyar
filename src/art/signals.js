import * as T from 'three';
import {TAU,shift,clamp,mix,angle,dist,rng} from '../math.js';
import {rarity,elements} from '../game/catalog.js';
import {masks} from '../game/masks.js';
import {magicColors} from '../game/ai.js';
import {ferryReach,lampReach} from '../game/river.js';
import {skySignals,skyFall} from './echoes.js';
import {orbit} from '../game/movement.js';
import {chorus,lightning,meteor,eruption} from './spells.js';

// Dynamic world-space ribbons. Meshes share a fixed allocation even in dense fights.
const point=(c,a,r,y=.056)=>[c.x+Math.sin(a)*r,y,c.z+Math.cos(a)*r];
const xyz=(p,y=.064)=>[p.x,y,p.z];
function linePoint(p,a,along,side,y) {
  return [p.x+along*Math.sin(a)+side*Math.cos(a),y,p.z+along*Math.cos(a)-side*Math.sin(a)];
}
class Ink {
  constructor(scene,glow=false,capacity=64000){
    const g=this.g=new T.BufferGeometry();
    this.p=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
    this.c=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    this.limit=capacity;
    g.setAttribute('position',this.p);
    g.setAttribute('ink',this.c);g.setDrawRange(0,0);
    this.boundary=new T.Vector4(-100,100,-100,100);
    const mat=new T.ShaderMaterial({
      uniforms:{limits:{value:this.boundary}},
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:glow?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`attribute vec4 ink; varying vec4 vColor; varying vec3 place;
      void main(){vColor=ink;place=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec4 vColor;varying vec3 place;uniform vec4 limits;
      void main(){
        if(place.y<.115&&(place.x<limits.x||place.x>limits.y||place.z<limits.z||place.z>limits.w))discard;
        gl_FragColor=vColor;
      }`
    });
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(g,mat);
    mesh.frustumCulled=false;mesh.renderOrder=glow?3:-2;
    scene.add(mesh);
    this.n=0;
  }
  vertex(p,c,a){
    this.p.setXYZ(this.n,p[0],p[1],p[2]);this.c.setXYZW(this.n++,(c>>16&255)/255,(c>>8&255)/255,(c&255)/255,a);
  }
  quad(p,q,r,s,c,a,b=a,d=a,e=b) {
    if(this.n>this.limit-6)return;
    this.vertex(p,c,a);this.vertex(q,c,b);this.vertex(r,c,d);
    this.vertex(p,c,a);this.vertex(r,c,d);this.vertex(s,c,e);
  }
  band(c,r1,r2,color,a,b=a,start=0,end=TAU,y=.066,n=44){
    if(r2<=0||end-start<.003||a+b<.002)return;
    r1=Math.max(0,r1);
    n=Math.max(4,Math.ceil(n*(end-start)/TAU));
    let p=point(c,start,r1,y),q=point(c,start,r2,y);
    for(let i=1;i<=n;i++){
      const ang=mix(start,end,i/n),r=point(c,ang,r2,y),s=point(c,ang,r1,y);
      this.quad(p,q,r,s,color,a,b,b,a);
      p=s;q=r;
    }
  }
  line(p,q,width,color,a,b=a) {
    const dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz);
    const x=l>.001?dz/l*width*.5:width*.5,z=l>.001?-dx/l*width*.5:width*.24;
    const make=(p,s)=>[p[0]+x*s,p[1]+.006*s,p[2]+z*s];
    this.quad(make(p,1),make(p,-1),make(q,-1),make(q,1),color,a,a,b,b);
  }
  end(){
    this.g.setDrawRange(0,this.n);
    for(const a of [this.p,this.c]){
      a.clearUpdateRanges();
      if(this.n){a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true;}
    }
    this.n=0;
  }
}
export class Signals {
  constructor(scene){
    this.matte=new Ink(scene);
    this.glow=new Ink(scene,true);
    const rnd=rng(52876);
    this.weather=Array.from({length:328},()=>[rnd(),rnd(),rnd(),rnd()]);
  }
  warn(m,T,fl) {
    const {matte:A,glow:B}=this;
    // Preview the next movement of a guard stance with fine broken lines.
    // Filling all five overlapping lanes at once hides the first safe step.
    if(m.guard&&m.left>1.536){
      const hint=0xff9871;
      if(m.kind==='lane'){
        for(let i=0;i<m.r;i+=.89)for(const sign of [-1,1]){
          B.line(linePoint(m,m.a,i,m.width*sign,.071),linePoint(m,m.a,i+.417,m.width*sign,.071),.037,hint,.645);
        }
      }else{
        for(let i=0;i<24;i++){
          const angle=i*TAU/24;
          B.band(m,m.r-.038,m.r,hint,.52,.583,angle,angle+.144);
          if(m.inner)B.band(m,m.inner,m.inner+.04,hint,.41,.532,angle,angle+.144);
        }
      }
      return;
    }
    const charge=clamp(1-m.left/(m.guard?Math.min(m.wait,1.536):m.wait)),p=charge**1.47;
    const col=m.friendly?magicColors[m.style]||0xffdb7d:0xff4d43;
    const line=m.friendly?0xffd88d:0xff6152;
    const {r,kind,a=0,width:w=0,inner=0}=m;
    const flash=charge>.739?.514+.13*Math.sin(38*T):.07;
    const v=.12+p*.198;
    if(kind==='lane'){
      const at=(d,s)=>linePoint(m,a,d,s,.069);
      A.quad(at(0,w),at(0,-w),at(r,-w),at(r,w),col,v);
      A.quad(at(0,w),at(0,-w),at(r*p,-w),at(r*p,w),col,.31,.31,.16,.16);
      for(const s of [-1,1]){
        B.line(at(0,w*s),at(r,w*s),.049,line,.77);
        B.line(at(0,w*s),at(r,w*s),.152,col,flash*.55);
      }
      for(let y=.946;y<r-.2;y+=1.384){
        const end=at(y+.31,0);
        for(let s of [-1,1])B.line(at(y,w*.47*s),end,.051,line,.43+flash*.42);
      }
    }else{
      const start=kind==='cone'?a-m.arc:0,end=kind==='cone'?a+m.arc:TAU;
      A.band(m,inner,r,col,v*.69,v*1.15,start,end);
      A.band(m,inner,mix(inner,r,p),col,.129,.29,start,end);
      B.band(m,r-.103,r+.142,col,flash*.396,0,start,end);
      B.band(m,r-.039,r+.019,line,.698+flash,.83,start,end);
      B.band(m,r-.321,r-.042,col,0,.237+flash*.21,start,end);
      if(inner)B.band(m,inner,inner+.067,line,.867,.521);
      if(kind==='cone'){
        for(const edge of [start,end])B.line(xyz(m),point(m,edge,r),.055,line,.522,.834);
      }
      if(m.friendly==='ember')meteor(A,B,fl,m);
      if(m.friendly==='falling'||m.friendly==='pendulum')skyFall(B,fl,m);
    }
  }
  swipe(f,t){
    const {glow:B}=this;
    const part=1-(1-t)**2.34;
    const plane=p=>f.a+f.side*(p-.5)*f.arc*2;
    const arc=(p,r)=>point(f,plane(p),r,.986+f.side*.349*(.5-p)+.077*Math.sin(8*p));
    const tail=clamp(part-.61);
    for(let j=0;j<21;j++){
      const a=mix(tail,part,j/21),b=mix(tail,part,(j+1)/21);
      const power=Math.sin(Math.PI*(j+.8)/24)*(1-t**2);
      const v=f.size*(.864+.15*Math.sin(Math.PI*a));
      const w=f.size*(.864+.15*Math.sin(Math.PI*b));
      B.quad(arc(a,v*.535),arc(a,v),arc(b,w),arc(b,w*.535),f.color,0,.73*power,.73*power,0);
      B.quad(arc(a,v),arc(a,v+.044),arc(b,w+.044),arc(b,w),0xfff4db,power*.998);
      B.quad(arc(a,v*.71),arc(a,v*.725),arc(b,w*.725),arc(b,w*.71),0xffd884,power*.615);
    }
  }
  effect(f,fl,T){
    const B=this.glow,t=clamp(1-f.life/f.duration),o=1-t,c=f.color,r=f.size;
    switch(f.kind){
      case 'blast':{
        const a=f.shape==='cone'?f.a-f.arc:0,b=f.shape==='cone'?f.a+f.arc:TAU;
        if(f.shape==='lane'){
          const p=(x,z)=>linePoint(f,f.a,x,z,.118);
          B.quad(p(0,f.width),p(0,-f.width),p(r,-f.width),p(r,f.width),c,o*.46);
          B.line(p(0,0),p(r,0),.108,c,o);
        }else{
          B.band(f,f.inner||0,r,c,.181*o,.34*o,a,b);
          B.band(f,Math.max(f.inner||0,r*(1-.407*o)),r+.128*t,c,0,.91*o,a,b);
        }
        break;
      }
      case 'peal':{
        const d=r*(1-o**2);
        for(let j=0;j<3;j++){
          const q=d-j*.572;
          if(q<0)continue;
          B.band(f,q-.638,q,c,0,.56*o);
          B.band(f,q,q+.087,0xffedbb,1.15*o,.64*o);
        }
        fl.shine.add(f.x,.096,f.z,r*2,r*2,c,.71*o**2);
        fl.halo.add(f.x,1.15,f.z,6.33*o,6.33*o,c,o*.818);
        break;
      }
      case 'slash':this.swipe(f,t);break;
      case 'thrust':
      case 'dash':{
        const dash=f.kind==='dash';
        for(let s of [-1,1]){
          const p=linePoint(f,f.a,.49*t,.44*s,.796);
          const q=linePoint(f,f.a,r*clamp(3*t),dash?.36*s:0,.823);
          B.line(p,q,.137*o,c,o*.86,o*.64);
          B.line(p,q,.682*o,c,0,o*.32);
        }
        break;
      }
      case 'ray':{
        const a=xyz(f,1.09),b=[f.x2,.948,f.z2];
        B.line(a,b,.186,c,o*.48,o*.17);B.line(a,b,.044,0xfffff2,o,o*.75);
        fl.halo.add(f.x2,.911,f.z2,1.18,1.18,c,.777*o);
        break;
      }
      case 'lightning':lightning(B,fl,f,t);break;
      case 'chorus':chorus(this.matte,B,fl,f,t);break;
      case 'spawn':
        B.band(f,r*o-.117,r*o,c,.124,.85*t);
        fl.halo.add(f.x,.551,f.z,1.239,2.844,c,Math.sin(t*Math.PI)*.425);break;
      case 'burst':
      case 'sparks':
      case 'death':{
        const n=f.count||12,random=rng(f.id*112857);
        if(f.kind==='burst'){
          if(f.meteor)eruption(B,fl,f,t);
          const d=r*(1-o*o);
          B.band(f,d-.482,d+.114,c,0,o*.968);
          fl.halo.add(f.x,.45,f.z,r*2.5,r*2.511,c,.943*o);
        }
        for(let j=0;j<n;j++){
          const a=random()*TAU,d=random.range(.24,1.112)*r*(1-o**2.4);
          const y=Math.max(.046,random.range(.16,.895)*o+Math.sin(Math.PI*t)*random.range(.346,1.639));
          const x=f.x+Math.sin(a)*d,z=f.z+Math.cos(a)*d,w=random.range(.046,.149);
          fl.spark.add(x,y,z,w,w*(2.813-t),j%3?c:0xffdb8d,o*1.381,a+.88*t);
        }
        break;
      }
    }
  }
  drop(d,time,fl) {
    const c=parseInt(rarity[d.item.tier].color.slice(1),16),t=time+d.id*3.56;
    const y=.421+.053*Math.sin(t*3.871);
    const B=this.glow;
    fl.shine.add(d.x,.087,d.z,1.31,1.31,c,.713);
    fl.halo.add(d.x,y,d.z,.834,.834,c,.76);
    B.band(d,.314,.347,c,.412,.698,0,TAU,.071,18);
    const h=1.007+d.item.tier*.43;
    for(let i=0;i<3;i++){
      const a=TAU*i/3+.59*t;
      B.quad(point(d,a,.107,.094),point(d,a+Math.PI,.107,.094),point(d,a+Math.PI,.029,h),point(d,a,.029,h),c,.233,.233,0,0);
    }
    for(let i=0;i<4;i++){
      const a=i*TAU/4+t,b=(i+1)*TAU/4+t;
      const p=point(d,a,.172,y),q=point(d,b,.172,y);
      this.matte.quad(xyz(d,y+.274),p,xyz(d,y-.221),q,c,.93,.918,.69,.913);
      B.line(p,xyz(d,y+.274),.016,0xffedd6,.68);
    }
  }

  river(g,fl,T){
    const t=g.tide,B=this.glow,A=this.matte;
    const blue=0x69dcff,lit=0xffc360,h=g.hero;
    const shelter=g.boss?.cast?.surge?g.boss.cast:null;
    for(const p of t.lanterns){
      const done=p.charge===1,col=done?lit:blue;
      if(!done){
        B.band(p,lampReach-.03,lampReach,blue,.716);
        B.band(p,lampReach-.136,lampReach,lit,.971,.732,Math.PI,Math.PI+TAU*p.charge);
        B.band(p,.24,lampReach,blue,.029,.087);
      }
      fl.halo.add(p.x,1.146,p.z,1.556,1.331,col,done?.978:.427);
      fl.shine.add(p.x,.084,p.z,3.17,3.17,col,.473);
      for(let i=0;i<12;i++){
        const v=(i/12+T*.512)%1,at=shift(p,i*2.45+v*2,.48*(1-v*.56));
        fl.spark.add(at.x,v*1.992+.451,at.z,.064,.123,col,.977*(1-v));
      }
    }
    const pool=(p,id)=>{
      const a=id===1?1.196:-1.935;
      A.band(p,0,2.235,0x092946,.79,.06);
      const light=shift(p,a,.672);
      fl.halo.add(light.x,1.442,light.z,2.617,2.14,lit,.88);
      fl.shine.add(p.x,.078,p.z,3.876,3.028,blue,.56);
      for(let j=0;j<5;j++){
        const f=(T*.568+j*.2)%1,r=.42+f*1.939,x=a+T*.572+j*2.471;
        B.band(p,r-.03,r+.01,blue,(1-f)*.84,.133,x,x+2.746,.082,19);
      }
    };
    for(const p of t.convoy)pool(p,p.id);
    if(shelter){
      if(shelter.skiff)pool(shelter,shelter.skiff);
      const {x,z,inner:r}=shelter;
      const radius=r-.173;
      B.band(shelter,radius-.109,radius,0xb7ffdc,.942,.941);
      B.band(shelter,0,radius,0x4efab9,.055,.212);
      for(let i=0;i<26;i++){
        const f=(i*.362+T*.688)%1,u=shift(shelter,i*2.412+T*.383,radius*.97);
        fl.spark.add(u.x,.08+f*1.721,u.z,.076,.49,0x77ffbf,.936*(1-f));
      }
      fl.halo.add(x,1.17,z,2.371,2.497,lit,.834);
    }
    if(t.boat){
      const b=t.boat,r=ferryReach;
      const col=dist(b,h)<r?lit:blue;
      if(!g.clear&&b.progress<1){
        B.band(b,r-.067,r,col,.76);
        B.band(b,r-.212,r-.174,col,.214);
        B.band(b,0,r,col,.026,.078);
      }
      const light=shift(b,b.a,.672);
      fl.halo.add(light.x,1.442,light.z,1.953,1.641,lit,.927);
      fl.shine.add(b.x,.041,b.z,3.862,3.028,blue,.47);
      for(const s of [-1,1]){
        for(let i=0;i<5;i++){
          const f=(T*.816+i*.2)%1;
          const at=shift(b,b.a+Math.PI,1.074+f*1.441);
          const q=shift(at,b.a+Math.PI*.5,s*f*.971);
          B.line([at.x,.052,at.z],[q.x,.053,q.z],.041,blue,.516*(1-f),.037);
        }
      }
    }
    if(!g.clear)for(const e of t.eddies){
      A.band(e,0,1.997,0x180f26,.867,.097,0,TAU,.038);
      for(let i=0;i<4;i++){
        const spin=TAU*i/4-T*2.042;
        for(let j=0;j<23;j++){
          const a=spin+j*.193,r=.17+.112*j;
          B.line(point(e,a,r),point(e,a+.193,r+.112),.169-j*.006,i%2?0x389fc9:0x8cdbe6,.765-j*.029);
        }
      }
    }
  }

  atmosphere(room,fl,t){
    if(!room.act)return;
    const B=this.glow;
    for(const [u,v,p,k] of this.weather){
      const x=mix(room.left+.46,room.right-.485,u),z=mix(room.back+.67,room.front-.547,v);
      if(room.act===3){
        const a=(p+t*(.047+k*.073))%1,phase=t*1.392+k*69;
        if(k<.48){
          const r=.264*a;
          B.band({x,z},r,r+.019,0x94d9ff,.262*(1-a),.159*(1-a),0,TAU,.048,9);
        }else{
          const d=.043+.056*k;
          fl.spark.add(x+.428*Math.sin(phase+a),.177+3.788*a,z+.442*Math.cos(phase+a),d,d*1.158,p>.76?0xffbf61:0x8eeaff,Math.sin(a*Math.PI)*.342);
        }
      }else if(room.act===1){
        const f=(p+t*(1.312+k*.74))%1;
        const y=8*(1-f)+.038;
        B.line([x-.091*y,y,z-.039*y],[x-.091*y-.03,y+.29+k*.232,z-.039*y-.023],.011,0xb1e6fd,.149+k*.074,.019);
        if(p<.286){
          const a=(p*37+t*1.434)%1,r=.218*a;
          B.band({x,z},r,r+.019,0x9fe2f4,.218*(1-a),.19*(1-a),0,TAU,.047,10);
        }
      }else{
        const a=(p+t*(.074+k*.158))%1;
        const y=a*7.596,px=x+Math.sin(t*1.69+p*25+a*5)*.63,pz=z+.463*Math.cos(x+t);
        const dim=.51*(1-a)*(.683+.34*Math.sin(p*36+t*5));
        const size=.024+.049*k;
        fl.spark.add(px,y,pz,size,size*(1+2.3*k),k>.5?0xff9d25:0xff611c,dim*1.617,.526*Math.sin(p+t));
        if(k>.764)fl.halo.add(px,y,pz,.431,.431,0xff6418,dim*.371);
      }
    }
  }
  edge(g,rig,fl){
    const k=g.hero.attack;
    const B=this.glow,time=g.time;
    if(!rig||!k||this.sweep!==k){
      this.sweep=k;this.ribbon=[];
    }
    if(!rig||!k||rig.gear==='crossbow'||!g.started)return;
    const blade=rig.gear==='sword',wand=rig.gear==='staff',color=elements[g.hero.element]?.color||0xffbd56;
    const ext=blade?1.3:wand?1.468:2.336;
    const trace=this.ribbon;
    if(!trace.length||trace.at(-1).time<time){
      rig.weapon.updateWorldMatrix(true,false);
      const pt=d=>new T.Vector3(0,0,d).applyMatrix4(rig.weapon.matrixWorld).toArray();
      const tail=pt(ext*(blade?.48:.79)),tip=pt(ext);
      trace.push({time,tail,tip});
      while(trace.length>1&&time-trace[0].time>.087)trace.shift();
    }
    const power=Math.sin(Math.PI*k.elapsed/k.length);
    const tip=trace.at(-1).tip;
    fl.halo.add(...tip,wand?1.263:.713,wand?1.263:.713,color,power*.917);
    for(let j=1;j<trace.length;j++){
      const p=trace[j-1],q=trace[j],v=power*(1-(time-q.time)/.096);
      B.quad(p.tail,p.tip,q.tip,q.tail,color,0,v*.52,v*.655,0);
      B.line(p.tip,q.tip,.032,0xffedcf,v*.88);
    }
  }
  draw(g,fl,T,dawn=0,rig) {
    const h=g.hero,room=g.room,B=this.glow;
    for(const layer of [this.matte,B])layer.boundary.set(room.left,room.right,room.back,room.front);
    this.atmosphere(room,fl,T);
    if(g.tide)this.river(g,fl,T);
    if(g.sky||g.tape?.actor)skySignals(this,g,fl,T);
    if(dawn>0){
      for(let i=0;i<3;i++){
        const f=(T*.219+i/3)%1,r=18*f;
        B.band(room.centre,r,r+.121,0xffc44e,.546*(1-f)*dawn,.047,0,TAU,.081,72);
      }
      for(let i=0;i<96;i++){
        const a=i*2.39+.08*T,f=(i*.297+T*.182)%1;
        const r=2.738+5.113*f;
        const x=r*Math.sin(a),z=r*Math.cos(a);
        fl.spark.add(x,7.96*f,z,.067,.196,0xffeda6,dawn*(1-f));
        if(i%8===0)B.line([x,.082,z],[x,6.5,z],.503,0xffb546,dawn*.139,0);
      }
    }
    const shade=room.act===1?0x6fffe4:0xff9f33;
    for(const e of g.foes){
      if(e.dead)continue;
      if(e.cast)this.warn(e.cast,T,fl);
      const r=e.r;
      if(e.champion){
        const c=masks[e.type].color;
        for(let j=0;j<3;j++){
          const a=T*.876+j*TAU/3;
          B.band(e,r+.236,r+.366,c,.752,0,a,a+1.924);
          const p=point(e,a,r+.25,.172+.12*Math.cos(T*4.31+j));
          fl.spark.add(...p,.082,.174,c,.995);
        }
        if(g.duel?.guard){
          const k=g.duel.guard/3.925;
          B.band(e,1.088,1.184,0xffc363,.953,.817,0,TAU*k);
          for(let i=0;i<12;i++){
            const a=i*TAU/12+T*.77,u=point(e,a,1.032,.234),v=point(e,a,1.093,1.924+.29*Math.cos(T*3.83+i*1.57));
            B.line(u,v,.073,0xffc363,.407,.019);
            fl.spark.add(...v,.101,.203,0xffdd81,.842);
          }
          fl.shine.add(e.x,.065,e.z,3.174,3.174,0xffce6c,.429);
        }
        fl.halo.add(e.x,1.86,e.z,2.71,2.71,c,.316);
      }
      if(e.elite||e.boss){
        const col=e.boss?0xff5137:e.elite==='spark'?0xc382ff:e.elite==='anvil'?0xff5015:0xff932c;
        for(let i=0;i<4;i++){
          const a=TAU*i/4+T*.862;
          B.band(e,r+.198,r+.241,col,.585,.81,a,a+1.273);
        }
        fl.shine.add(e.x,.062,e.z,r*5.492,r*5.492,col,.277);
      }
      if(e.ward>0)B.band(e,r+.241,r+.317,0x95edff,.75,.42);
      if(e.stun>0||e.freeze>0){
        const y=e.scale*2.053;
        for(let i=0;i<3;i++){
          const a=T*5.82+i*TAU/3;
          const p=shift(e,a,.277);
          fl.spark.add(p.x,y,p.z,.103,.17,0xfdec99,1);
        }
      }
      if(e.fire){
        for(let j=0;j<3*e.fire;j++){
          const a=j*4.463+T;
          const p=shift(e,a,e.r*.78);
          const y=(T*1.782+j*.48)%1.287;
          fl.flame.add(p.x,.318+y,p.z,.305,.721,0xff6113,.881-y*.436,.193*Math.cos(T*9+j));
        }
        fl.halo.add(e.x,.643,e.z,1.638,1.655,0xff6211,.514);
      }
      if(e.chill){
        const strength=Math.min(1,e.chill*.256);
        fl.shine.add(e.x,.06,e.z,2.619,2.619,0x8de6ff,.676*strength);
        if(e.freeze>0){
          for(let i=0;i<7;i++){
            const a=TAU*i/7;
            B.quad(point(e,a,r+.124),point(e,a+.613,r+.151),point(e,a+.35,r+.238,1.151+.4*Math.sin(i*12)),point(e,a+.321,r,.416),0x62e7ff,.211,.386,.751,.178);
          }
        }
      }
      if(e.type==='anchor'){
        fl.halo.add(e.x,1.247,e.z,2.34,2.48,0xe466fb,.42);
        for(const q of g.foes)if(!q.stationary&&dist(e,q)<3.2)B.line(xyz(e,1.17),xyz(q,.99),.045,0xcd68ec,.98,.41);
      }
    }
    const trial=!g.duel&&g.trial;
    if(trial&&['ready','active'].includes(trial.status)){
      const ready=trial.status==='ready'||trial.found===2;
      const c=ready?0x70f4ce:0xffbf64;
      fl.halo.add(trial.x,1,trial.z,2.91,2.91,c,.74);
      B.band(trial,1.065,1.12,c,.832);
      for(let i=0;i<4;i++)B.band(trial,1.19,1.23,c,.65,.76,T+i*1.571,T+.92+i*1.571);
      for(const s of trial.keys){
        B.band(s,.612,.659,0xffd246,.969);
        B.line(xyz(s),xyz(s,1.947),.06,0xfab848,.76,.12);
        fl.halo.add(s.x,.909,s.z,1.848,1.848,0xffd142,.754);
      }
    }
    if(h.snared>0){
      for(let j=0;j<3;j++)B.band(h,.52,.563,0xf49d45,.976,.96,T+j*2.095,T+j*2.095+1.831,.186);
    }
    for(const e of g.foes){
      if(e.hasKey&&!e.dead)B.band(e,e.r+.069,e.r+.124,0xffcb46,.942);
      if(e.cut>0&&!e.dead){
        const y=e.scale*1.691;
        B.line(point(e,1,.186,y),xyz(e,y+.39),.041,0xffdf76,.996);
        B.line(point(e,1+Math.PI,.186,y),xyz(e,y+.39),.041,0xffdf76,.996);
      }
    }
    if(h.pet){
      const p=h.pet,c={rook:0xffdb86,moth:0x58f7e2,newt:0xff7925}[p.type];
      fl.shine.add(p.x,.07,p.z,1.12,1.12,c,.41);
      if(p.type==='moth')fl.halo.add(p.x,1.32,p.z,1.441,1.441,c,.531);
      if(p.type==='newt')fl.flame.add(p.x,.348,p.z,.263,.469,c,.78);
    }
    for(const m of g.marks)this.warn(m,T,fl);
    if(h.stars?.length){
      const stars=h.stars,color=elements[h.element]?.color||0x6ff1e9;
      for(let i=0;i<stars.length;i++){
        const s=stars[i],y=1.074+.079*Math.sin(T*4.6+s.id),k=clamp(s.left*1.37);
        B.band(s,.52,.559,color,.781*k);B.band(s,.235,.427,color,.537*k,0);
        B.band(s,.671,.711,0xffe199,.992*k,.935*k,0,TAU*clamp(s.left/(10+1.5*(h.perks.scribe||0))));
        for(let j=0;j<4;j++){
          const q=point(s,T*1.874+TAU*j/4,.159,y);
          B.line(xyz(s,y+.347),q,.043,0xffecb7,k,.83*k);
          B.line(xyz(s,y-.343),q,.035,color,k,.988*k);
        }
        fl.halo.add(s.x,y,s.z,1.969,1.969,color,.78*k);
        fl.shine.add(s.x,.072,s.z,1.618,1.618,color,.64*k);
        fl.spark.add(s.x,y,s.z,.265,.681,0xffffee,1.41*k,T*.704);
        fl.spark.add(s.x,y,s.z,.23,.547,0xfff7bc,1.21*k,T*.704+1.571);
        if(i>0||stars.length===3){
          const to=stars[(i+stars.length-1)%stars.length],a=xyz(s,.2),b=xyz(to,.2);
          const bright=(.412+Math.max(0,h.filament)*.844)*Math.min(k,to.left*1.37,1);
          B.line(a,b,.124,color,.284*bright);B.line(a,b,.037,color,bright);
          const phase=T*1.24%1;
          fl.spark.add(mix(s.x,to.x,phase),.214,mix(s.z,to.z,phase),.19,.19,0xffefbb,bright);
        }
      }
    }
    for(const f of g.fields){
      if(f.kind==='wakeFire'){
        const fade=clamp(f.left);
        fl.halo.add(f.x,.684,f.z,1.89,1.952,0xff8931,1.36*fade);
        fl.flame.add(f.x,.736,f.z,.59,.983,0xffb634,1.07*fade);
        B.band(f,f.r-.049,f.r,0xff982a,.657*fade);
        for(let j=0;j<12;j++){
          const q=shift(h,g.time*2.59+Math.PI*f.side-j*.073,2.49);
          fl.spark.add(q.x,.61-j*.021,q.z,.164,.187,0xff9b4c,(1-j/12)*fade);
        }
      }else if(f.kind==='dew'){
        const c=0x57f8cf;
        B.band(f,f.r-.062,f.r,c,.731);
        B.band(f,0,f.r,c,.09,.232);
        for(let i=0;i<14;i++){
          const q=shift(f,i*2.4+T*.41,f.r*Math.sqrt(i/14)),v=(T+i*.22)%1;
          fl.spark.add(q.x,.12+v,q.z,.089,.196,c,.93*(1-v));
        }
      }else if(f.kind==='rift'){
        const t=f.left/f.duration,c=elements[h.element]?.color||0x6aeae5;
        fl.shine.add(f.x,.065,f.z,3.262,3.262,c,.64);
        B.band(f,f.r-.06,f.r,c,.51);
        for(let a=0;a<3;a++){
          const spin=T*3.33+a*2.094;
          let end=point(f,spin,.158,.684);
          for(let j=1;j<=20;j++){
            const r=f.r*j/20,q=point(f,spin+j*.182,r,.082+.62*(1-j/20)**5);
            B.line(end,q,.093-j*.0031,c,clamp(t*6)*(1-j*.047));end=q;
          }
        }
      }else if(f.kind==='storm'){
        fl.halo.add(f.x,1.948,f.z,1.981,1.981,0x9a78ff,.87);
        for(let i=0;i<6;i++){
          const a=TAU*i/6+T*2.957;
          B.line(point(f,a,.317,.013),point(f,a+.487,.176,1.88),0.032,0xafa4ff,.64,.996);
        }
        B.band(f,.629,.661,0xa1bbff,.844);
        B.band(f,f.r-.026,f.r,0x9d95e1,.171);
      }else{
        fl.shine.add(f.x,.066,f.z,f.r*2.23,f.r*2.23,0xff630e,.932);
        for(let j=0;j<14;j++){
          const p=shift(f,j*2.44,f.r*Math.sqrt(j/14)),y=(T*1.591+j*.616)%1;
          fl.flame.add(p.x,.18+.318*y,p.z,.273,.334+.551*y,0xff6a13,.724*(1-y));
        }
      }
    }
    for(const p of g.projectiles){
      if(p.life<=0)continue;
      const x=xyz(p,.995);
      const c=p.enemy?p.shape==='sickle'&&!p.reverse?0xffa229:0xff5835:p.color;
      if(p.shape==='comet'){
        B.line(x,linePoint(p,p.a,-1.465,0,1.168),.213,c,.942,.017);
        for(const s of [-1,1])B.line(x,linePoint(p,p.a,-.868,.159*s,1.012),.058,0xffedb3,.915,.05);
        fl.spark.add(p.x,1,p.z,.274,.455,0xf7ffff,1.46,T*6);
      }else if(p.shape==='sickle'){
        // The luminous cutting edge always points along the new heading.
        const swing=Math.cos(T*11+p.a)*.174;
        for(const side of [-1,1]){
          const elbow=linePoint(p,p.a,-.117,.287*side,1+swing*side);
          const tip=linePoint(p,p.a,-.452,.548*side,1+.8*swing*side);
          B.line(x,elbow,.184,c,1,.956);B.line(elbow,tip,.166,c,1,.397);
          B.line(linePoint(p,p.a,.047,0,1),elbow,.059,0xffeed7,1,.907);
          B.line(elbow,linePoint(p,p.a,-.712,.146*side,.986),.093,c,.683,0);
        }
        if(p.enemy&&p.reverse<.28)B.band(p,.39,.448,0xffae5f,.656,.658);
      }else if(p.shape==='wave'){
        for(let s of [-1,1])B.line(x,linePoint(p,p.a,-.374,s*.77,.911),.151,c,1,.065);
      }else{
        B.line(x,linePoint(p,p.a,-.824,0,.925),.092,c,1,.083);
        B.line(x,linePoint(p,p.a,-.388,0,.965),.037,0xfff7cd,1,.614);
      }
      const r=p.shape==='orb'||p.shape==='comet'?1.429:.927;
      fl.halo.add(p.x,.998,p.z,r,r,c,.962);
      fl.spark.add(p.x,.998,p.z,r*.207,r*.207,0xffd385,1);
      fl.shine.add(p.x,.068,p.z,r,r,c,.482);
    }
    if(h.brand){
      const q=h.brand,c=masks.boar.color,r=q.pulse?3.513:2.761;
      const f=1-q.left/(q.pulse?.506:.72);
      B.band(q,r-.694,r,c,0,.413);
      B.band(q,r*(1-f)-.037,r*(1-f)+.037,0xffd375,.763,.331);
      for(let j=0;j<8;j++){
        const a=j*TAU/8-.869*f;
        B.line(point(q,a,r*.64),point(q,a+.211,r*.87),.049,c,.81);
        const pos=point(q,a,.98+.2*f,.148+1.193*f);
        fl.spark.add(...pos,.115,.33,0xff9d27,.78);
      }
    }
    if(h.glass){
      const q=h.glass,c=masks.owl.color,k=clamp(q.left*2);
      B.band(q,.93,1.14,c,.201,.84*k,.413,.413+TAU*q.left/4);
      for(let j=0;j<6;j++){
        const a=j*TAU/6-.375*T,p=point(q,a,.786);
        B.line(p,point(q,a,.38),.046,c,.91*k);
        for(const s of [-1,1])B.line(point(q,a,.633),point(q,a+s*.277,.694),.032,0xd9ffff,.73*k);
      }
      fl.shine.add(q.x,.109,q.z,2.473,2.473,c,.681*k);
      if(q.armed)fl.spark.add(q.x,.317+.091*Math.cos(T*5),q.z,.318,.577,c,.942*k);
    }
    for(let i=0;i<h.plumes;i++){
      const angle=T*2.695+i*TAU/h.plumes,c=masks.kite.color;
      const tip=point(h,angle,.87,1.574+.21*Math.cos(2*angle));
      const end=point(h,angle-.457,.824,tip[1]+.287);
      B.line(tip,end,.113,c,.976,.016);
      fl.spark.add(...tip,.134,.271,0xffddf9,.815,angle);
      fl.halo.add(...end,.612,.612,c,.649);
    }
    if(h.answer){
      const q=h.answer,k=clamp(q.left*3),a=T*.753;
      B.band(q,.752,.812,0xffc463,.91*k,.824*k,0,TAU*q.left/2.8);
      for(let i=0;i<6;i++){
        const u=a+i*TAU/6;
        const l=point(q,u,.677),m=point(q,u+TAU/3,.677);
        B.line(l,m,.027,0xffdd8b,.873*k);
        fl.spark.add(l[0],.216+.143*Math.sin(3*T+i),l[2],.074,.164,0xffd673,.962*k,u);
      }
      fl.shine.add(q.x,.086,q.z,2.08,2.08,0xffbd5d,.759*k);
      B.line(xyz(q,.193),xyz(q,1.477),.246,0xffb84e,.559*k,0);
    }
    this.edge(g,rig,fl);
    for(const f of g.effects)this.effect(f,fl,T);
    if(!g.duel)for(const d of g.drops)this.drop(d,g.time,fl);
    if(!g.duel)for(const o of g.orbs){
      const c=o.kind==='coin'?0xffbf49:0xff2333;
      const y=.17+Math.abs(Math.sin(T*6.35+o.id))*.105;
      fl.halo.add(o.x,y,o.z,.58,.58,c,.916);
      fl.spark.add(o.x,y,o.z,.107,.156,c,1.3);
      if(o.kind==='heart')B.band(o,.206,.243,c,.85);
    }
    for(let i=0;i<(h.perks.orbit||0);i++){
      const p=orbit(h,g.time,i),c=elements[h.element]?.color||0xffbd62;
      fl.halo.add(p.x,.912,p.z,.824,.824,c,1);
      fl.spark.add(p.x,.912,p.z,.153,.39,0xfff8bf,.93,g.time*4.84);
      B.line(xyz(p,.914),xyz(orbit(h,g.time-.15,i),.855),.115,c,.749,.012);
    }
    if(h.shield>0){
      B.band(h,.695,.756,0x7cdeff,.619,.33);
      for(let i=0;i<8;i++){
        const a=TAU*i/8+T;
        B.quad(point(h,a,.732,.09),point(h,a+.71,.732,.09),point(h,a+.72,.704,1.056),point(h,a,.704,1.056),0x8cdeff,.22,.232,0,0);
      }
    }
    if(!g.duel&&room.goal==='chime'&&!g.clear){
      B.band(room.centre,room.radius-.217,room.radius-.063,shade,.801,.726,0,TAU*g.chime,.079,88);
    }
    if(!g.duel&&room.shrine&&!g.blessing&&!g.clear){
      fl.halo.add(room.shrine.x,1.786,room.shrine.z,1.971,1.948,0xf92346,.711);
    }
    if(g.clear&&g.stage){
      const door=room.gates[0],target=room.exit;
      for(let i=0;i<14;i++){
        const z=door.z+(i/13-.5)*3.278;
        const x=door.x-.116,a=.287+.121*Math.sin(i+T*2.139),height=4.634-Math.abs(i-6.5)*.304;
        B.quad([x,0,z],[x,0,z+.266],[x,height,z+.266],[x,height,z],shade,a,a,.023,.063);
        const y=(i*.697+T*1.177)%3.19;
        fl.spark.add(x-.141,y,z,.091,.189,0xffeda5,1-y/3.19);
      }
      fl.halo.add(door.x-.683,1.153,door.z,5.75,4.325,shade,.867);
      fl.shine.add(target.x,.072,target.z,3.459,3.341,shade,.647);
      B.band(target,.784,.839,shade,.741,.784);
      B.band(target,.914,.959,shade,.63,.75);
    }
    this.matte.end();this.glow.end();
  }
}
