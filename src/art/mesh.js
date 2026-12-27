// Small geometry workshop. A Batch holds one static structure or one articulated part.
// Coordinates are metres. Y is up. Face winding is inferred for closed convex solids.
import * as T from 'three';
import {TAU, rng} from '../math.js';
export const STONE=0, IRON=1, BRASS=2, CLOTH=3, WOOD=4, SKIN=5, GLOW=6, COAL=7, LEAF=8, BONE=9, WATER=10, MOLTEN=11;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const vec=a=>a.isVector3?a:v(...a);
const sub=(a,b)=>v().subVectors(a,b);
const lerp=(a,b,t)=>v().lerpVectors(a,b,t);
const avg=ps=>ps.reduce((a,p)=>a.add(p),v()).multiplyScalar(1/ps.length);
const split=n=>[n>>16&255,n>>8&255,n&255];
export function tone(hex,gain) {
  const [r,g,b]=split(hex);
  const c=n=>Math.min(255,Math.round(n*gain));
  return (c(r)<<16)+(c(g)<<8)+c(b);
}
export function tint(a,b,f) {
  const aa=split(a),bb=split(b),c=i=>Math.round(aa[i]+(bb[i]-aa[i])*f);
  return (c(0)<<16)+(c(1)<<8)+c(2);
}
const identity=new T.Matrix4(), yAxis=v(0,1,0);
export class Batch {
  constructor(seed=1){
    this.rand=rng(seed);
    this.pos=[]; this.nor=[]; this.col=[]; this.meta=[]; this.indices=[];
    this.matrix=identity; this.sway=0; this.tag=0;
  }
  local(x,y,z,yaw,fn,rx=0,rz=0) {
    const old=this.matrix;
    const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,yaw,rz,'YXZ')).setPosition(x,y,z);
    this.matrix=old.clone().multiply(mat);
    fn(this);
    this.matrix=old;
  }
  point(p,n,color,kind,ao=1,edge=0,sway=this.sway) {
    if(typeof sway==='function')sway=sway(p);
    if(this.matrix!==identity) {
      p=p.clone().applyMatrix4(this.matrix);
      n=n.clone().transformDirection(this.matrix);
    }
    const i=this.pos.length/3;
    this.pos.push(p.x,p.y,p.z);
    this.nor.push(n.x,n.y,n.z);
    this.col.push((color>>16&255)*ao/255,(color>>8&255)*ao/255,(color&255)*ao/255);
    this.meta.push(kind,edge,sway,this.tag);
    return i;
  }
  face(ps,color,kind=STONE,ao=1,edge=0,centre) {
    const pp=ps.map(vec);
    const n=sub(pp[1],pp[0]).cross(sub(pp[2],pp[0])).normalize();
    if(centre && pp.length>=4){
      n.set(0,0,0);
      for(let j=0;j<pp.length;j++)n.add(sub(pp[j],centre).cross(sub(pp[(j+1)%pp.length],centre)));
      n.normalize();
    }
    const flip=centre && sub(pp[0],centre).dot(n)<0;
    if(flip)n.negate();
    const i=this.pos.length/3;
    pp.forEach((p,j)=>this.point(p,n,color,kind,typeof ao==='number'?ao:ao[j],typeof edge==='number'?edge:edge[j]));
    for(let j=1;j<pp.length-1;j++)this.indices.push(i,i+j+(flip?1:0),i+j+(flip?0:1));
  }
  // Extrude a horizontal footprint. The inset top catches light along every join.
  slab(points,y,h,color,bevel=.03,kind=STONE,rough=0,bottom=false) {
    const n=points.length;
    const b=Math.min(bevel,h*.38), r=this.rand;
    const base=points.map(([x,z])=>v(x,y,z));
    const top=base.map(p=>v(p.x+r.range(-rough,rough)*.4,y+h+r.range(-rough,rough),p.z+r.range(-rough,rough)*.4));
    const centre=avg(base);centre.y+=h*.5;
    const a=top.map((p,i)=>{
      const inward=(j)=>sub(top[j],p).setY(0).normalize();
      const a=(i+1)%n,c=(i+n-1)%n;
      const off=Math.min(b*r.range(.78,1.2),top[a].distanceTo(p)*.295,top[c].distanceTo(p)*.295);
      return p.clone().addScaledVector(inward(a).add(inward(c)),off);
    });
    const rim=top.map(p=>v(p.x,p.y-b,p.z));
    this.face(a,color,kind,1,0,centre);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(b>0)this.face([a[i],a[j],rim[j],rim[i]],color,kind,[1.08,1.08,.91,.91],[1,1,.36,.36],centre);
      this.face([rim[i],rim[j],base[j],base[i]],color,kind,[.96,.96,.74,.74],0,centre);
    }
    if(bottom)this.face(base,color,kind,.68,0,centre);
  }
  box(x,y,z,w,h,d,color,kind=STONE,bevel=0,rough=0,bottom=true) {
    const l=x-w*.5,r=x+w*.5,f=z-d*.5,b=z+d*.5;
    this.slab([[l,f],[r,f],[r,b],[l,b]],y-h*.5,h,color,bevel,kind,rough,bottom);
  }
  // Irregular blocks with vertical bevels and occasional knocked-off corners.
  block(x,y,z,w,h,d,color,b=.035,rough=.014,kind=STONE,bottom=false) {
    const l=x-w*.5,r=x+w*.5,f=z-d*.5,t=z+d*.5;
    const nick=()=>Math.min(Math.min(w,d)*.27,b*this.rand.range(.55,this.rand()<.13?3.8:1.45));
    const a=nick(),c=nick(),e=nick(),g=nick();
    this.slab([[l+a,f],[r-c,f],[r,f+c],[r,t-e],[r-e,t],[l+g,t],[l,t-g],[l,f+a]],y-h*.5,h,color,b*.82,kind,rough,bottom);
  }
  // Horizontal rings, turned bronze, mouldings and bodies. Each row holds
  // [radius, height, depth radius, x offset, z offset, vertex shade].
  lathe(x,y,z,rows,color,kind=IRON,segments=12,smooth=false,phase=0) {
    const p=(row,i)=>{
      const [rad,H,rz=rad,ox=0,oz=0]=row,a=TAU*i/segments+phase;
      return v(x+Math.sin(a)*rad+ox,y+H,z+Math.cos(a)*rz+oz);
    };
    for(let j=1;j<rows.length;j++){
      const lo=rows[j-1],hi=rows[j];
      const hue=Array.isArray(color)?color[(j-1)%color.length]:color;
      const C=v(x+(lo[3]||0),y+(lo[1]+hi[1])*.5,z+(lo[4]||0));
      const aoLo=lo[5]??1,aoHi=hi[5]??1;
      if(!smooth && hi[0]!==0 && lo[0]!==0){
        for(let i=0;i<segments;i++)this.face([p(lo,i),p(lo,i+1),p(hi,i+1),p(hi,i)],hue,kind,[aoLo,aoLo,aoHi,aoHi]);
        continue;
      }
      const base=this.pos.length/3;
      for(let i=0;i<segments;i++){
        const bot=p(lo,i),up=p(hi,i);
        const mid=lo[0]>hi[0]?lo:hi;
        const n=sub(p(mid,i+1),p(mid,i-1)).cross(sub(up,bot)).normalize();
        this.point(bot,n,hue,kind,aoLo);
        this.point(up,n,hue,kind,aoHi);
      }
      for(let i=0;i<segments;i++){
        const a=base+i*2,b=base+((i+1)%segments)*2;
        this.indices.push(a,b,b+1,a,b+1,a+1);
      }
    }
  }
  cyl(x,y,z,r,h,color,kind=IRON,n=12,rtop=r,smooth=false){
    const a=-h*.5,b=h*.5;
    this.lathe(x,y,z,[[0,a],[r,a],[rtop,b],[0,b]],color,kind,n,smooth);
  }
  ball(x,y,z,rx,ry,rz,color,kind=IRON,n=10,m=6,smooth=false) {
    const rows=[];
    for(let i=0;i<=m;i++) {
      const a=Math.PI*(i/m-.5),s=(i===0||i===m)?0:Math.cos(a);
      rows.push([rx*s,ry*Math.sin(a),rz*s]);
    }
    this.lathe(x,y,z,rows,color,kind,n,smooth);
  }
  // A continuous tapered tube along a line or hand-drawn spline.
  tube(path,radii,color,kind=IRON,n=7,caps=true) {
    const ps=path.map(vec), rings=[];
    let axis=Math.abs(sub(ps[1],ps[0]).normalize().y)>.92?v(0,0,1):v(0,1,0);
    for(let j=0;j<ps.length;j++){
      const tangent=sub(ps[Math.min(ps.length-1,j+1)],ps[Math.max(0,j-1)]).normalize();
      const side=tangent.clone().cross(axis).normalize();
      axis=side.clone().cross(tangent).normalize();
      const r=typeof radii==='number'?radii:radii[j];
      const ring=[];
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        ring.push(ps[j].clone().addScaledVector(axis,Math.cos(a)*r).addScaledVector(side,Math.sin(a)*r));
      }
      rings.push(ring);
    }
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j],c=lerp(ps[j-1],ps[j],.5);
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        this.face([a[i],a[k],b[k],b[i]],Array.isArray(color)?color[(j-1)%color.length]:color,kind,1,0,c);
      }
    }
    if(caps){this.face(rings[0],Array.isArray(color)?color[0]:color,kind,1,0,ps[1]);this.face(rings.at(-1),Array.isArray(color)?color.at(-1):color,kind,1,0,ps.at(-2));}
  }
  line(a,b,r,c,k=IRON,n=6,rt=r){
    this.tube([a,b],[r,rt],c,k,n);
  }
  hoop(x,y,z,r,d,c,k=IRON,n=20,m=5,vertical=false,stretch=1) {
    const pts=[];
    for(let i=0;i<=n;i++){
      const a=TAU*i/n;
      pts.push(vertical?v(x+Math.cos(a)*r,y+Math.sin(a)*r*stretch,z):v(x+Math.cos(a)*r,y,z+Math.sin(a)*r*stretch));
    }
    this.tube(pts,d,c,k,m,false);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3));
    g.setAttribute('pigment',new T.Float32BufferAttribute(this.col,3));
    g.setAttribute('details',new T.Float32BufferAttribute(this.meta,4));
    g.setIndex(this.indices);
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat) {return new T.Mesh(this.geometry(),mat);}
}
