import {Batch,v,tone,tint,LEAF,STONE,IRON,BRASS,COAL,WOOD,CLOTH} from './mesh.js';
import {stone,bark,copper,gold,brass,ironDark} from './palette.js';
import {TAU,rng,clamp} from '../math.js';

// Wind-torn vegetation gathers at joints and overhangs, away from the fighting surface.
function shrub(m,x,y,z,len,c,down=0) {
  const r=m.rand,a=r.range(0,TAU),dx=Math.cos(a),dz=Math.sin(a);
  for(let k=0;k<5;k++){
    const xx=x+r.range(-.1,.1),zz=z+r.range(-.1,.1);
    const tx=dx*(r()-.31),tz=dz*(r()-.31),h=len*r.range(.4,1.2);
    const at=f=>[xx+(tx*f+Math.cos(6*f+a)*.08)*h,y+(down?-1:.67)*h*f,zz+(tz*f+.07*Math.sin(7*f))*h];
    m.tube([at(0),at(.5),at(1)],[.014,.01,.004],tone(bark,.66),WOOD,4,false);
    for(let i=0;i<9;i++){
      const f=r.range(.1,1),[px,py,pz]=at(f);
      const d=r.range(.055,.192),a=r()*TAU,u=Math.cos(a)*d,w=Math.sin(a)*d;
      const t=r.range(-.86,.83)*d;
      const color=tone(c,r.range(.51,1.32));
      const mid=[px+u*.48,py+t*.413+.023,pz+w*.51];
      const tip=[px+u,py+t,pz+w];
      m.sway=.18;
      for(let s of [-1,1])m.face([[px,py,pz],[px+u*.42+s*w*.31,py+t*.4,pz+w*.47-s*u*.32],tip,mid],tone(color,s===-1?.83:1.26),LEAF);
      m.sway=0;
    }
  }
}
function cluster(m,x,z,radius,theme) {
  const r=m.rand;
  for(let j=0;j<10;j++){
    const d=r.range(.13,1.1)*radius,a=r.range(0,TAU);
    const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
    const s=r.range(.035,.216);
    const {left:L,back:B,right:R,front:F}=m.extent;
    // Chips around open arches must rest on the deck.
    const cx=clamp(px,L+s,R-s),cz=clamp(pz,B+s,F-s);
    m.local(cx,.01,cz,m.rand()*TAU,()=>{
      m.box(0,s*.148,0,s*1.45,s*.45,s,tone(theme.stone,r.range(.57,1.07)),STONE,s*.114,.022,false);
    },r.range(-.13,.14),r.range(-.11,.14));
  }
}
function fir(m,x,y,z,height,color) {
  m.cyl(x,y+height*.46,z,height*.023,height*.89,color,WOOD,5,.016);
  for(let i=0;i<8;i++){
    const t=i/8;
    const h=height*(.221+t*.664),w=height*(.201-.168*t);
    for(let j=0;j<7;j++){
      const a=j*TAU/7+i*.672;
      const d=w*m.rand.range(.647,1.31);
      const end=[x+Math.sin(a)*d,y+h-height*.131,z+Math.cos(a)*d];
      const base=[x,y+h+height*.16,z];
      const tip=[x+Math.sin(a+.96)*d*.58,end[1]+height*.046,z+Math.cos(a+.96)*d*.58];
      m.face([base,end,tip],tone(color,m.rand.range(.62,1.1)),LEAF);
      const q=[x+Math.sin(a)*d*.38,y+h,z+Math.cos(a)*d*.38];
      for(let k=0;k<5;k++){
        const f=.25+k*.132,s=k%2?1:-1;
        const px=q[0]*(1-f)+end[0]*f,pz=q[2]*(1-f)+end[2]*f,py=q[1]*(1-f)+end[1]*f;
        const l=d*(1-f)*.573;
        m.face([[px,py+.042,pz],[px+Math.sin(a+s*.72)*l,py-.27*l,pz+Math.cos(a+s*.72)*l],[px+Math.sin(a)*l*.61,py-.23*l,pz+Math.cos(a)*l*.61]],color,LEAF);
      }
    }
  }
}
export function relics(m,room,theme,scene) {
  const {left:L,right:R,back:B,front:F}=room,r=m.rand;
  m.extent=room;
  for(let i=0;i<13;i++){
    const z=r.range(B+.13,F-.18);
    const x=r.range(L+.1,R-.15);
    const left=i%2===0;
    const px=left?L+.336:x,pz=left?z:F-.355;
    shrub(m,px,.036,pz,r.range(.346,.956),theme.leaf);
    if(i%3===0)shrub(m,px+(left?-.736:0),.226,pz+(left?0:.866),r.range(1,2.6),theme.leaf,1);
    cluster(m,px,pz,.624,theme);
  }
  for(let i=0;i<14;i++){
    const px=r.range(L+.093,R-.645);
    cluster(m,px,B+.6,.834,theme);
    if(r()<.5)shrub(m,px,.02,B+.49,r.range(.416,1.381),theme.leaf);
  }
  for(const l of scene.lamps){
    if(l.x>L&&l.z<F)cluster(m,l.x,l.z,.682,theme);
  }
  if(room.bell)for(const s of [-1,1])cluster(m,room.bell.x+s*2.86,room.bell.z,.96,theme);
  // Wet trails creep over the courses of stone on the outside of the bridge.
  for(let i=0;i<17;i++){
    const x=r.range(L+.38,R-.47);
    const z=r.range(B+.38,F-.35);
    const left=i%3===0;
    const px=left?L-.976:x,pz=left?z:F+.96;
    shrub(m,px,.134,pz,r.range(1.31,3.629),room.act===2?theme.leaf:0x64916b,1);
  }
  for(let j=0;j<31;j++){
    const left=j%3===0;
    const px=left?L+r.range(1.95,4.4):r.range(L-.2,R+3);
    const pz=left?r.range(B-1,F+2):F-r.range(1.593,5.71);
    const h=r.range(3.05,7.274);
    fir(m,px,r.range(-7.1,-3.931)-h,pz,h,tone(theme.wall,.315));
  }
}

