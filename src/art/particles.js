import * as T from 'three';
import {TAU,rng,clamp,DX,DZ,TILT,UP,RX,RZ} from '../math.js';
import {v} from './mesh.js';

function field(kind,n=128) {
  const c=document.createElement('canvas');
  c.width=c.height=n;
  const g=c.getContext('2d');
  const radial=(stops)=>{
    const fill=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
    for(const [p,a] of stops)fill.addColorStop(p,'rgba(255,255,255,'+a+')');
    g.fillStyle=fill;g.fillRect(0,0,n,n);
  };
  if(kind==='shadow')radial([[0,1],[.31,.82],[.55,.44],[.79,.12],[1,0]]);
  if(kind==='halo')radial([[0,1],[.06,.81],[.15,.54],[.27,.33],[.48,.139],[.74,.041],[1,0]]);
  if(kind==='spark')radial([[0,1],[.3,1],[.5,.64],[.67,.2],[1,0]]);
  if(kind==='fire'){
    g.fillStyle='#fff';
    g.shadowColor='white';g.shadowBlur=5;
    g.beginPath();g.moveTo(n*.57,n*.022);
    g.bezierCurveTo(n*.49,n*.45,n*.88,n*.61,n*.768,n*.822);
    g.bezierCurveTo(n*.67,n*1.02,n*.23,n*.97,n*.216,n*.771);
    g.bezierCurveTo(n*.135,n*.53,n*.45,n*.24,n*.57,n*.022);
    g.fill();
  }
  const tx=new T.CanvasTexture(c);
  tx.generateMipmaps=true;
  return tx;
}
export const rgb=hex=>new T.Color().setRGB((hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255);
// A transparent quad emitter reused for torches, ember motes and impact flashes.
export class Billboards {
  constructor(scene,texture,blend=T.AdditiveBlending,flat=false,max=1200,order=2) {
    this.max=max;
    const g=this.buffer=new T.BufferGeometry();
    this.pos=new T.BufferAttribute(new Float32Array(max*12),3).setUsage(T.DynamicDrawUsage);
    this.tint=new T.BufferAttribute(new Float32Array(max*16),4).setUsage(T.DynamicDrawUsage);
    const uv=[],index=[];
    for(let i=0;i<max;i++){
      uv.push(0,0,1,0,1,1,0,1);
      const j=4*i;
      index.push(j,j+1,j+2,j,j+2,j+3);
    }
    g.setAttribute('position',this.pos);g.setAttribute('ink',this.tint);
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.setDrawRange(0,0);
    const m=this.mat=new T.ShaderMaterial({
      uniforms:{stamp:{value:texture}}, transparent:true,blending:blend,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        attribute vec4 ink;
        varying vec2 vUV; varying vec4 vInk;
        void main(){vInk=ink;vUV=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying vec2 vUV; varying vec4 vInk;
        uniform sampler2D stamp;
        void main(){gl_FragColor=vec4(vInk.rgb,vInk.a*texture2D(stamp,vUV).a);}`
    });
    m.forceSinglePass=true;
    const mesh=this.mesh=new T.Mesh(g,m);
    mesh.frustumCulled=false;mesh.renderOrder=order;this.flat=flat;
    scene.add(mesh);this.count=0;
  }
  clear(){this.count=0;}
  add(x,y,z,w,h,hex,a=1,angle=0) {
    if(this.count>=this.max||a<.003)return;
    const base=this.count*4;
    const r=(hex>>16&255)/255,g=(hex>>8&255)/255,b=(hex&255)/255;
    const s=Math.sin(angle),c=Math.cos(angle);
    for(let i=0;i<4;i++){
      const u=(i===0||i===3?-.5:.5)*w,j=(i<2?-.5:.5)*h;
      const dx=c*u-s*j,dy=s*u+c*j;
      if(this.flat)this.pos.setXYZ(base+i,x+dx,y,z+dy);
      else this.pos.setXYZ(base+i,x+RX*dx-DX*dy*TILT,y+UP*dy,z+RZ*dx-DZ*dy*TILT);
      this.tint.setXYZW(base+i,r,g,b,a);
    }
    this.count++;
  }
  end(){
    this.buffer.setDrawRange(0,this.count*6);
    for(const attr of [this.pos,this.tint]){
      attr.clearUpdateRanges();
      if(this.count){attr.addUpdateRange(0,this.count*4*attr.itemSize);attr.needsUpdate=true;}
    }
  }
}
export class Embers {
  constructor(scene) {
    const halo=field('halo'), spark=field('spark'),shadow=field('shadow');
    this.shadow=new Billboards(scene,shadow,T.NormalBlending,true,360,-4);
    this.halo=new Billboards(scene,halo,T.AdditiveBlending,false,512,4);
    this.shine=new Billboards(scene,halo,T.AdditiveBlending,true,256,-1);
    this.flame=new Billboards(scene,field('fire'),T.AdditiveBlending,false,320,1);
    this.spark=new Billboards(scene,spark,T.AdditiveBlending,false,2400,5);
    this.list=[this.shadow,this.halo,this.shine,this.flame,this.spark];
    const r=rng(85433);
    this.motes=Array.from({length:250},()=>[r.range(-14,21),r.range(0,7.3),r.range(-9,10),r(),r.range(.018,.071)]);
  }
  begin(stage,time,intensity=1){
    this.list.forEach(layer=>layer.clear());
    for(const [x,z,w,h,o] of stage.shadows)this.shadow.add(x,.041,z,w*2,h*2,0x110b17,o);
    for(const [i,{x,y,z}] of stage.runes.entries()){
      const color=stage.theme.rune, a=(.71+.12*Math.sin(i+time*2))*intensity;
      this.shine.add(x,.051,z,1.78,1.78,color,.63*a);
      this.halo.add(x,.16,z,1.65,.916,color,.37*a);
    }
    for(const [i,lamp] of stage.lamps.entries())this.torch(lamp,time,i);
    for(const p of stage.lanterns){
      this.halo.add(p.x,p.y,p.z,2.482,2.61,0xffa343,.621+.116*Math.sin(time*3+p.x));
      this.halo.add(p.x,p.y,p.z,.61,.81,0xffcc62,.949);
      this.shine.add(p.x,.059,p.z,2.77,2.837,0xff9a32,.32);
    }
    for(const [x,y,z,seed,d] of this.motes){
      const t=time*(.41+seed)+seed*80;
      this.spark.add(x+Math.sin(t*.377)*1.1,(y+t*.26)%6.73,z+Math.cos(t*.266),d*.67,d,seed>.44?0xebb786:0xaec7ff,.11+.17*Math.sin(t*1.41));
    }
  }
  torch({x,y,z,size,color},t,i){
    const T=t*4.7+i*38.34,flicker=1+.105*Math.sin(T*1.74)+.058*Math.sin(2.17*T+1.56);
    const p=size*flicker*.78;
    const hot=color===0x42e9d3?0x97ffff:0xffc85b;
    this.halo.add(x,y+.2,z,3.7*p,3.51*p,color,.43);
    this.halo.add(x,y+.21,z,1.24*p,1.24*p,color,.84);
    for(let j=0;j<8;j++){
      const a=T*(.845+.023*j)+j*2.3;
      const q=.66+.17*Math.sin(a*1.29)+.12*Math.cos(a*2.57);
      const w=p*(j===0?.47:.236),h=p*(j===0?1.11:q);
      this.flame.add(x+.18*Math.sin(a*.42)*size,y+.365*h,z+.165*Math.cos(a*.48)*size,w,h,j<4?color:hot,.91-j*.048,.139*Math.cos(a));
    }
    this.halo.add(x,y+.07,z,.68*size,.762*p,hot,1.3);
    for(let j=0;j<14;j++){
      const seed=(j*.61803+i*.076)%1;
      const f=(seed+t*(.46+.47*seed))%1;
      const r=.19+f*.322, d=size*(.043+.033*Math.sin(j*34.87));
      this.spark.add(x+r*Math.sin(j*52+f*1.7),y+size*f*1.73,z+r*Math.cos(j*13+f*3),d,d*2.15,hot,(1-f)*1.47,.38*Math.sin(i+j+f*4));
    }
  }
  end(){this.list.forEach(layer=>layer.end());}
}
