import {Batch, BRASS,CLOTH,GLOW,IRON, STONE,WOOD,v,tone} from './mesh.js';
import {brass, gold, copper, darkGold, bark, ironDark,black,ash,leather} from './palette.js';
import {TAU, mix} from '../math.js';

// Chisel strokes shared by the bell, the pavement, banners and UI engraving.
export const tree=[
  [[0,-.72],[-.08,-.19],[.025,.06],[0,.6]],
  [[-.08,-.16],[-.36,.09],[-.41,.34]],
  [[.01,.26],[-.24,.48],[-.31,.69]],
  [[-.035,-.04],[.26,.16],[.4,.42]],
  [[0,.38],[.18,.55],[.17,.77]],
  [[-.34,.12],[-.54,.23]],[ [.29,.205],[.48,.26] ],
  [[-.135,-.34],[-.04,-.48],[.065,-.31]],
];
const seal=[
  [[0,-.61],[0,.65]], [[0,.63],[-.18,.34],[-.02,.12],[.19,.34],[0,.63]],
  [[0,.04],[-.26,.25],[-.46,.01],[-.31,-.21],[0,-.03],[.31,-.21],[.46,.01],[.26,.25],[0,.04]],
  [[-.27,-.17],[0,-.57],[.27,-.17]], [[-.23,-.23],[-.38,-.41]],[[.23,-.23],[.38,-.41]]
];
const glyphs=[
  [[[-.46,.39],[-.09,.13],[.09,-.16],[.01,-.5]],[[.5,.3],[-.06,.13]],[[.15,-.05],[.47,-.12]]],
  [[[-.39,-.32],[.33,.35]], [[-.4,.3],[.43,-.22]],[[0,.04],[.02,-.51]],[[-.35,-.45],[-.37,-.33]]],
  [[[-.3,.47],[.16,.3],[.01,-.44]],[[-.4,.05],[.46,.08]], [[.35,.35],[.46,.08],[.3,-.1]]],
  [[[.28,.37],[-.13,.22],[-.3,-.11],[-.03,-.3],[.4,-.05],[0,.21]],[[.11,-.21],[.14,-.53]]],
  [[[-.36,-.39],[-.35,.36],[.34,-.34],[.32,.44]],[[-.5,.23],[-.14,.37]],[[.14,-.36],[.48,-.25]]],
  [[[0,-.46],[-.01,.38]], [[-.45,.01],[0,.22],[.45,.02]],[[-.34,-.27],[0,-.14],[.34,-.29]]],
  [[[-.37,.3],[-.16,.11],[-.06,-.34],[.35,-.16],[.22,.15],[-.12,.13]],[[-.25,-.41],[.33,-.25]]],
  [[[-.38,.44],[-.19,-.12],[.24,-.25],[.33,.39]], [[0,-.47],[.03,.28]], [[-.44,.37],[.45,.36]]],
  [[[-.41,.18],[-.23,.41],[.16,.09],[.33,-.25]],[[.38,.25],[-.33,-.28]], [[0,-.24],[.07,-.51]]],
  [[[-.3,-.37],[.1,-.13],[.18,.37]], [[-.31,.31],[.16,.26],[.44,.06]], [[.06,-.12],[.42,-.42]]],
  [[[-.28,.42],[.15,.22],[-.22,-.05],[.16,-.38]], [[0,.3],[.25,.43]], [[-.44,.09],[.37,.1]]],
  [[[.31,.36],[-.19,.25],[-.34,.03],[-.03,-.17],[.33,.04],[.08,.27]],[[.07,-.41],[.0,.28]]]
];
export function rune(m,i,r,w,y,color=sizeDefault(),kind=GLOW) {
  for(const stroke of glyphs[i%glyphs.length]){
    const dots=stroke.map(([x,z])=>[x*w,y,r+z*w]);
    m.tube(dots,dots.map((_,j)=>j===0||j===dots.length-1?.019*w:.045*w),color,kind,5,false);
  }
}
function sizeDefault(){return 0xff9829;}
export function crest(m,x,y,z,scale,c=gold,kind=BRASS,thickness=.023) {
  for(const line of tree){
    const dots=line.map(([u,v])=>[x+u*scale,y+v*scale,z]);
    m.tube(dots,dots.map((_,j)=>scale*thickness*(j===0?.8:j===dots.length-1?.22:1.1)),c,kind,4,false);
  }
}
export function standard(m,x,y,z,yaw,w,h,theme) {
  m.local(x,y,z,yaw,()=>{
    m.line([-.72*w,.1,0],[.72*w,.1,0],.042,ironDark,IRON,8);
    for(let s of [-1,1]){
      m.ball(s*.7*w,.1,0,.075,.075,.075,brass,BRASS,7,4);
      m.box(s*.31*w,.027,0,.14,.29,.055,theme.banner,CLOTH);
      m.box(s*.31*w,.1,.08,.14,.043,.017,copper,BRASS);
    }
    const n=16;
    const fabric=[];
    for(let i=0;i<=n;i++){
      const u=i/n-.5,r=Math.abs(u);
      const rip=i===2||i===11||i===14?.34:m.rand.range(0,.12);
      const bottom=-h*(1-r*.43-rip);
      fabric.push([0,-h*.1,-h*.48,-h*.67,bottom].map((v,j)=>[u*w+.025*Math.sin(i*.31+j),v,.045+.068*Math.sin(1.47*i+j*.44)+.013*j]));
    }
    for(let i=0;i<n;i++){
      for(let j=0;j<4;j++){
        const a=fabric[i],b=fabric[i+1];
        m.sway=p=>Math.max(0,-p.y/h);
        const c=(i===0||i===n-1)?tone(theme.banner,1.17):tone(theme.banner,m.rand.range(.87,1.05));
        m.face([a[j],a[j+1],b[j+1],b[j]],c,CLOTH,[.93,1,1,.93]);
      }
    }
    m.sway=p=>Math.max(0,-p.y/h);
    crest(m,0,-h*.4,.163,w*.74,theme.gilt,CLOTH,.028);
    for(const sign of [-1,1]){
      m.line([sign*w*.43,-h*.16,.131],[sign*w*.43,-h*.66,.15],.009,tone(theme.gilt,.69),CLOTH,4);
    }
    m.sway=0;
  });
}
export function makeBell(mat){
  const m=new Batch(444);m.tag=1;
  // Pivot at the yoke. A dark inner shell, separate lip, moulded shoulders and relief.
  m.local(0,-3.1,0,0,()=>{
    const base=0xad7031;
    const profile=[
      [.095,1.14],[.76,1.05],[1.04,.65],[1.47,.12],[1.51,.035],[1.601,.05],
      [1.623,.117],[1.56,.182],[1.48,.31],[1.388,.44],[1.357,.53],[1.36,.615],
      [1.32,.66],[1.236,.73],[1.095,1.02],[1.,1.44],[.965,1.91],[.937,2.09],
      [.90,2.16],[.84,2.26],[.69,2.35],[.35,2.415],[0,2.43]];
    const shades=[.25,.31,.36,.43,1.12,1.32,1.04,.88,1.,1.19,.89,1.19,.81,1.,.89,.96,.94,1.22,.93,.91,.71,.6];
    m.lathe(0,0,0,profile,shades.map(k=>tone(base,k)),BRASS,48,true);
    for(const [height,radius,width] of [[.12,1.605,.033],[.273,1.501,.024],[.548,1.375,.056],[.675,1.306,.023],[1.88,.966,.025],[1.99,.969,.045],[2.21,.878,.018]]){
      m.lathe(0,0,0,[[radius-.024,height-width],[radius+.025,height-width*.6],[radius+.033,height+width*.46],[radius-.018,height+width]],[darkGold,gold,brass],BRASS,48,true);
    }
    for(let j=0;j<4;j++){
      m.local(0,0,0,-.30+Math.PI*j/2,()=>{
        for(const line of seal){
          const ps=line.map(([xx,yy])=>{
            const y=1.295+yy*.905, r=(y<1.02?1.095+(1.02-y)*.48:y<1.44?1.+(1.44-y)*.226:1.-(y-1.44)*.074);
            return [xx,y,Math.sqrt(r*r-xx*xx)+.035];
          });
          m.tube(ps,.047,darkGold,BRASS,6,false);
          m.tube(ps.map(([x,y,z])=>[x,y+.012,z+.028]),.031,gold,BRASS,6,false);
        }
      });
    }
    for(let j=0;j<36;j++){
      const a=TAU*j/36, x=Math.sin(a),z=Math.cos(a);
      m.ball(1.423*x,.405,1.423*z,.021,.025,.021,gold,BRASS,5,3);
      if(j%2===0)m.ball(.934*x,2.078,.934*z,.031,.031,.031,copper,BRASS,5,3);
    }
    m.lathe(0,2.31,0,[[.39,0],[.4,.13],[.32,.18],[.18,.2],[.18,.53],[.26,.64],[.24,.76],[0,.77]],[darkGold,gold,brass,copper,brass,brass,ironDark],BRASS,16);
    for(let s of [-1,1])m.tube([[.32*s,2.395,0],[.28*s,2.61,0],[0,2.92,0]],[.08,.06,.07],brass,BRASS,8);
  });
  const clapper=new Batch();clapper.tag=1;
  clapper.line([0,0,0],[0,-1.32,0],.068,darkGold,BRASS,10);
  clapper.ball(0,-1.34,0,.19,.24,.19,brass,BRASS,14,8);
  clapper.cyl(0,-1.54,0,.088,.16,ironDark,IRON,10,.13);
  const bell=m.mesh(mat),tongue=clapper.mesh(mat);
  tongue.position.y=-2.01;bell.add(tongue);
  return {bell,tongue};
}
export function chain(m,a,b,count,slack=0,size=.1){
  const step=(t)=>v(mix(a[0],b[0],t),mix(a[1],b[1],t)-Math.sin(t*Math.PI)*slack,mix(a[2],b[2],t));
  for(let i=0;i<count;i++){
    const p=step((i+.5)/count),t=step((i+1)/count).sub(step(i/count));
    m.local(p.x,p.y,p.z,Math.atan2(t.x,t.z),()=>{
      m.local(0,0,0,i%2?0:Math.PI*.5,()=>{
        m.hoop(0,0,0,size*.58,size*.225,i%3?ironDark:darkGold,IRON,8,4,true,2.12);
      });
    },Math.atan2(Math.hypot(t.x,t.z),t.y));
  }
}
