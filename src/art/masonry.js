import {Batch,STONE,BRASS,IRON,GLOW,COAL,CLOTH,LEAF,WOOD,tone,tint} from './mesh.js';
import {stone,ash,brass, gold, bark,copper,slate, darkGold,ironDark,black,flame,leather} from './palette.js';
import {chain,standard,rune,crest} from './carving.js';
import {TAU,clamp,mix} from '../math.js';

const variety=(m,c,n=.15)=>tone(c,m.rand.range(1-n,1+n));

export function arch(m,x,y,z,span,rise,depth,band,c,n=13,point=.0) {
  const w=span*.5;
  m.local(x,y,z,0,()=>{
    const coord=(t,b)=>[Math.cos(t)*(w+b),Math.sin(t)*(rise+b)*(1-point*Math.sqrt(Math.abs(Math.cos(t))))];
    for(let i=0;i<n;i++){
      const a=i*Math.PI/n+.003,b=(i+1)*Math.PI/n-.003;
      const key=i===Math.floor(n/2);
      const inner=key?-.077:0,outer=band+(key?.11:0),d=depth+(key?.11:0);
      m.slab([coord(a,inner),coord(a,outer),coord(b,outer),coord(b,inner)],-d*.5,d,variety(m,tone(c,key?1.24:1)),.026,STONE,.012,true);
    }
  },-Math.PI*.5);
}
export function pillar(m,x,z,y,h,w,c,detail=1,cap=true) {
  const base=detail?.24:.06,top=detail?.23:.07;
  if(detail) {
    m.block(x,y+.102,z,w*1.38,.207,w*1.38,variety(m,c),.048,.006);
    m.block(x,y+.275,z,w*1.25,.13,w*1.25,variety(m,c),.03,.004);
  }
  const count=Math.max(1,Math.round((h-base-top)/.49)),step=(h-base-top)/count;
  for(let i=0;i<count;i++){
    const s=w*m.rand.range(.979,1.018);
    const sy=y+base+step*(i+.5);
    m.block(x,sy,z,s,step-.015,s,variety(m,c),detail?.044:.025,.009,STONE,true);
    if(detail===2&&i>0&&i<count-1){
      for(const sign of [-1,1]){
        m.box(x+sign*w*.37,sy,z+.499*w,.089*w,step-.018,.057*w,tone(c,.88),STONE,.012);
        m.box(x-.499*w,sy,z+sign*w*.37,.057*w,step-.018,.089*w,tone(c,.91),STONE,.012);
      }
    }
  }
  if(cap){
    if(detail)m.block(x,y+h-.258,z,w*1.13,.132,w*1.13,variety(m,c),.023,.006,STONE,true);
    m.block(x,y+h-top*.5,z,w*(detail?1.34:1.09),top,w*(detail?1.34:1.09),variety(m,tone(c,1.08)),.043,.008,STONE,true);
  }
}
function wall(m,x,y,z,len,h,d,c) {
  const n=Math.round(h/.56),dy=h/n;
  m.box(x,y+h/2,z-.05,len,h,d*.77,tone(c,.38),STONE);
  for(let j=0;j<n;j++){
    let u=-len*.5;
    while(u<len*.5-.015){
      let w=j%2&&u===-len*.5?m.rand.range(.47,.81):m.rand.range(.86,1.51);
      if(u+w+.41>len*.5)w=len*.5-u;
      m.box(x+u+w*.5,y+dy*(j+.5),z+m.rand.range(-.035,.035),w-.022,dy-.02,d,variety(m,c,.17),STONE,.028,.01,false);
      u+=w;
    }
  }
}
export function pavement(m,room,theme,scene) {
  const {left:L,right:R,back:B,front:F}=room;
  const {x:cx,z:cz}=room.centre,r0=room.radius;
  const c=theme.stone;
  m.box((R+L)*.5,-.48,(F+B)*.5,R-L,.88,F-B,tone(c,.38));
  // Cartesian courses give way to circular courses around the casting pit.
  const pitch=.815,half=Math.floor(r0/pitch)*pitch;
  const steps=Math.ceil((F-B)/pitch),dy=(F-B)/steps;
  const within=r=>Math.max(0,r0*r0-r*r);
  function row(x1,x2,z0,z1,offset) {
    if(x2-x1<.07)return;
    let x=x1;
    while(x<x2-.095){
      let w=x===x1&&offset?m.rand.range(.42,.74):m.rand.range(.78,1.24);
      if(x+w+.48>x2)w=x2-x;
      // Slightly irregular seams with small chips in the oldest slabs.
      const col=variety(m,c,.16);
      const h=m.rand.range(.192,.213);
      if(m.rand()<.41)m.block(x+w*.5,-.2+h*.5,(z0+z1)*.5,w-.018,h,z1-z0-.02,col,.033,.01);
      else m.box(x+w*.5,-.2+h*.5,(z0+z1)*.5,w-.017,h,z1-z0-.019,col,STONE,.025,.011,false);
      x+=w;
    }
  }
  for(let j=0;j<steps;j++){
    const z0=B+j*dy,z1=B+(j+1)*dy;
    const hw=Math.sqrt(Math.max(within(z0-cz),within(z1-cz)));
    if(hw<=0){row(L,R,z0,z1,j%2);continue;}
    row(L,cx-hw,z0,z1,j%2);row(cx+hw,R,z0,z1,j%2);
    // Triangles fill the boundary of the two laying patterns.
    const arc=z=>Math.sqrt(within(z-cz));
    for(const s of [-1,1]){
      const zs=[z0,z1];
      if(z0<cz-r0&&z1>cz-r0)zs.splice(1,0,cz-r0);
      if(z0<cz+r0&&z1>cz+r0)zs.splice(1,0,cz+r0);
      for(let i=1;i<zs.length;i++){
        const a=zs[i-1],b=zs[i];
        if(b-a<.02)continue;
        const points=[[cx+s*hw,a],[cx+s*hw,b],[cx+s*arc(b),b],[cx+s*arc(a),a]];
        const poly=points.filter(([x,z],k)=>points.findIndex(([xx,zz])=>xx===x&&zz===z)===k);
        if(poly.length>2)m.slab(poly,-.185,.175,tone(c,.9),.01);
      }
    }
  }
  m.local(cx,0,cz,0,()=>{
    const rr=r0/5;
    let r=.57;
    m.cyl(0,-.041,0,.566,.098,tone(c,.79),STONE,16);
    m.cyl(0,-.04,0,r0,.064,tone(c,.698),STONE,72);
    const rings=[1.06,1.64,2.28,2.89,3.48,3.62,4.55,4.7,5];
    for(let i=0;i<rings.length;i++){
      const end=rings[i]*rr, band=i===5||i===7, etched=i===6;
      const n=etched?16:band?48:Math.max(10,Math.round((r+end)*Math.PI/(i===8?.81:.89)));
      const offset=(i%3)*.087;
      for(let j=0;j<n;j++){
        const a=TAU*j/n+offset,b=TAU*(j+1)/n+offset;
        const coord=(t,r)=>[Math.sin(t)*r,Math.cos(t)*r];
        const arc=(r,inset)=>[coord(a+inset,r),coord(b-inset,r)];
        const inner=r+.009,outer=end-.008;
        const points=[...arc(inner,.008/inner),...arc(outer,.008/outer).reverse()];
        const hue=band?tone(theme.trim,1.12):etched?tint(theme.wall,c,.47):c;
        m.slab(points,-.18,.19+m.rand.range(-.004,.006),variety(m,hue,etched?.08:.135),band?.014:.023,STONE,.005);
        if(etched){
          const ang=(a+b)*.5;
          m.local(0,0,0,ang,()=>{
            rune(m,j,(inner+outer)*.5,rr*.74,.033,theme.rune);
            for(let sign of [-1,1])m.box(sign*.52*rr,.029,(inner+outer)*.5,.045,.01,.043,theme.rune,GLOW);
          });
          scene.runes.push({x:cx+Math.sin(ang)*(inner+outer)*.5,z:cz+Math.cos(ang)*(inner+outer)*.5,y:.07});
        }
      }
      r=end;
    }
  });
  // Hairline fractures, flakes of brick, charcoal flecks and fallen leaves.
  for(let i=0;i<180;i++){
    const x=m.rand.range(L+.2,R-.2),z=m.rand.range(B+.2,F-.2);
    if(Math.hypot(x-cx,z-cz)<r0+.25&&m.rand()<.89)continue;
    const dark=tone(c,.57);
    if(m.rand()<.48){
      const a=m.rand()*TAU;
      const pts=Array.from({length:5},(_,j)=>[x+.116*j*Math.sin(a)+m.rand.range(-.072,.072),.019,z+.116*j*Math.cos(a)+m.rand.range(-.072,.072)]);
      m.tube(pts,[.003,.012,.018,.009,.003],dark,STONE,3,false);
    }else{
      for(let j=0;j<5;j++){
        const d=m.rand.range(.02,.078);
        const col=m.rand()<.34?theme.leaf:variety(m,ash,.48);
        const x1=x+m.rand.range(-.33,.33),z1=z+m.rand.range(-.3,.3);
        m.face([[x1,.015,z1],[x1+d,.02,z1+d*.35],[x1+d*.31,.023+d*.41,z1+d],[x1-d*.32,.019,z1+d*.62]],col,LEAF);
      }
    }
  }
}
export function belfry(m,x,z,yaw,theme,scene) {
  const c=tone(theme.trim,.97);
  m.tag=1;
  m.local(x,0,z,yaw,()=>{
    const center=2.87;
    for(let s of [-1,1]){
      const a=s*center;
      m.block(a,.13,0,1.44,.23,1.53,c,.047,.01);
      for(let j of [-1,1]){
        m.block(a+j*.342,.41,0,.668,.318,1.35,variety(m,c),.04,.014);
        m.block(a,.704,.329*j,1.32,.253,.644,variety(m,c),.043,.009);
      }
      m.block(a,.886,0,1.37,.142,1.39,tint(c,brass,.18),.023,.003);
      pillar(m,a,0,.927,3.77,.817,c,2);
      m.box(a,4.632,0,.956,.135,.95,tone(darkGold,.84),BRASS,.02);
      m.block(a,4.844,0,.985,.319,1.08,variety(m,c),.041,.01,STONE,true);
      m.block(a,5.137,0,1.071,.266,1.21,c,.045,.01,STONE,true);
      m.box(a,1.491,0,.856,.111,.859,darkGold,BRASS,.024);
      m.box(a,4.232,0,.866,.085,.866,brass,BRASS,.016);
      for(const sy of [1.48,4.24]){
        for(const k of [-1,1])m.ball(a+k*.29,sy,.433,.037,.039,.022,gold,BRASS,6,3);
      }
    }
    // Band the upper pier with a votive plate and three inset golden tears.
    for(const s of [-1,1]){
      const a=s*center;
      m.box(a,3.063,.428,.353,1.926,.031,ironDark,IRON,.015);
      for(const side of [-1,1])m.line([a+side*.174,2.096,.451],[a+side*.174,4.011,.451],.016,brass,BRASS,5);
      for(let i=0;i<3;i++){
        const y=2.454+.587*i;
        m.tube([[a,y-.233,.472],[a+.105,y,.469],[a,y+.233,.472],[a-.105,y,.469],[a,y-.233,.472]],.017,darkGold,BRASS,5,false);
        m.ball(a,y,.471,.046,.119,.021,i===1?0xe88934:brass,i===1?COAL:BRASS,7,4);
      }
      m.box(a,5.482,.005,1.076,.103,1.197,darkGold,BRASS,.015);
      m.box(a,5.536,.002,.926,.074,1.044,tone(c,1.3),STONE,.021);
      for(const k of [-1,1]){
        m.line([a+k*.43,4.724,.601],[a+k*.43,5.436,.601],.028,darkGold,BRASS,6);
        m.ball(a+k*.43,5.393,.626,.06,.06,.035,brass,BRASS,6,4);
      }
      crest(m,a,5.178,.62,.325,brass,BRASS,.042);
    }
    // Two shoulders support a cantilevered headstone and an iron yoke.
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const a=Math.PI*.5*j/5+.011,b=Math.PI*.5*(j+1)/5-.011;
        const p=(t,r)=>[s*(1.21+Math.cos(t)*r),3.53+Math.sin(t)*r];
        m.local(0,0,0,0,()=>{
          m.slab([p(a,1.24),p(b,1.24),p(b,1.61),p(a,1.61)],-.312,.628,variety(m,c),.022,STONE,.006,true);
        },-Math.PI*.5);
      }
      m.box(2.135*s,4.765,0,.832,.5,.605,tone(c,.71),STONE,.037);
    }
    m.box(0,4.955,0,5.17,.35,.664,tone(c,.77),STONE,.027);
    for(let j=0;j<6;j++)m.block((j-2.5)*.914,5.284,0,.906,.329,.934,variety(m,c),.039,.012,STONE,true);
    for(const s of [-1,1])m.block(s*center,5.347,.0,1.213,.246,1.222,c,.029,.014,STONE,true);
    m.box(0,4.705,0,2.41,.24,.34,bark,WOOD,.025);
    for(const s of [-1,1]){
      m.box(s*1.36,5.417,.461,2.053,.081,.034,brass,BRASS,.009);
      for(let i=0;i<6;i++){
        const a=s*(.424+i*.346);
        m.ball(a,5.196,.471,.039,.053,.02,gold,BRASS,5,3);
      }
    }
    for(let s of [-1,1]){
      m.box(s*1.08,4.7,0,.177,.295,.434,ironDark,IRON,.036);
      m.box(s*.226,5.097,0,.092,.873,.992,ironDark,IRON,.02);
      m.ball(s*.226,5.22,.524,.038,.046,.025,gold,BRASS,6,4);
    }
    for(let i=0;i<4;i++){
      m.local(0,5.5-i*.308,.523,(i%2)*Math.PI*.5,()=>{
        m.hoop(0,0,0,.123,.044,i%2?darkGold:brass,BRASS,12,6,true,1.63);
      });
    }
    m.box(0,4.317,0,.67,.161,.53,ironDark,IRON,.033);
    m.line([0,4.32,.59],[0,4.32,-.41],.109,brass,BRASS,10);
  });
  scene.shadows.push([x,z,1.79,1.71,.78]);
  for(let s of [-1,1])scene.shadows.push([x+2.87*s*Math.cos(yaw),z-2.87*s*Math.sin(yaw),1.52,1.46,.84]);
  m.tag=0;
}
export function brazier(m,x,z,y,theme,scene,size=1,mode=0) {
  const c=theme.trim;
  const r=.314*size;
  const color=mode===1?flame:theme.fire;
  m.local(x,y,z,0,()=>{
    if(size>=1)pillar(m,0,0,0,1.1,.52,c,1);
    else m.block(0,.075,0,.513,.19,.55,c,.032,.008);
    const bottom=size>=1?1.085:.162;
    m.lathe(0,bottom,0,[[r*.56,0],[r*.43,.096],[r*.86,.174],[r,.23],[r*1.11,.305],[r*1.07,.344],[0,.355]],[ironDark,copper,ironDark,darkGold,brass,black],BRASS,10);
    for(let j=0;j<7;j++){
      const a=TAU*j/7;
      m.line([Math.sin(a)*r*.65,bottom+.13,Math.cos(a)*r*.65],[Math.sin(a)*r*1.04,bottom+.417,Math.cos(a)*r*1.04],.031,ironDark,IRON,5,.013);
    }
    m.cyl(0,bottom+.362,0,.891*r,.024,color,GLOW,11);
    scene.lamps.push({x,y:y+bottom+.391,z,color,size});
  });
  scene.shadows.push([x,z,.97,.98,.76]);
}
function viaduct(m,x,z,angle,length,theme,mode=0) {
  const c=tone(theme.wall,.75);
  const count=Math.max(1,Math.round(length/5.5)),stride=length/count,w=stride-1.16;
  m.local(x,0,z,angle,()=>{
    m.box(0,-.882,0,length,1.529,1.09,c,STONE);
    for(let j=0;j<=count;j++){
      const u=-length*.5+j*stride;
      if(!mode){
        m.box(u,-7.46,.0,1.22,12.9,1.46,tone(c,.83),STONE);
        pillar(m,u,.51,-8.77,5.22,.93,c,1);
        m.block(u,-3.61,.49,1.31,.36,1.01,tone(c,1.19));
      }else m.box(u,-7.8,.0,1.22,12.6,1.46,c,STONE);
      if(j===count)break;
      const x1=u+stride*.5;
      arch(m,x1,-3.73,0,w,2.29,1.3,.39,c,11,.066);
      m.box(x1,-.79,0,stride,1.35,1.315,tone(c,.91),STONE,.028);
      m.local(x1,-3.73,0,0,()=>{
        const pt=a=>[Math.cos(a)*w*.5,Math.sin(a)*2.29*(1-.066*Math.sqrt(Math.abs(Math.cos(a))))];
        for(let k=0;k<11;k++){
          const a=pt(k*Math.PI/11),b=pt((k+1)*Math.PI/11);
          m.slab([a,b,[b[0],2.65],[a[0],2.65]],-.538,1.076,variety(m,c),.019,STONE,.009,true);
        }
      },-Math.PI*.5);
    }
    if(!mode)for(let j=0;j<=count;j++){
      const a=j*stride-length*.5;
      // Iron moorings tie each span to the masonry. Ragged pennants fall
      // outside the fighting surface and cannot obscure a telegraph.
      m.box(a,-.775,.762,.416,.841,.112,ironDark,IRON,.036);
      m.hoop(a,-.792,.874,.181,.046,copper,BRASS,12,5,true);
      if(j%2===1&&j<count){
        standard(m,a,-1.124,.916,0,.949,1.769,theme);
        chain(m,[a,-.772,.875],[a+stride,-.772,.875],19,1.031,.103);
      }
    }
    const n=Math.ceil(length/1.28);
    for(let j=0;j<n;j++){
      const u=length*((j+.5)/n-.5);
      m.box(u,-.413,.18,length/n-.017,.621,1.21,variety(m,c),STONE,.041);
      m.box(u,-.113,.17,length/n-.016,.208,1.344,variety(m,theme.wall),STONE,.024);
    }
  });
}
function parapet(m,x,z,angle,len,theme,scene,pattern=0) {
  viaduct(m,x,z,angle,len,theme);
  const c=theme.wall;
  m.tag=1;
  const count=Math.round(len/.84),step=len/count;
  m.local(x,0,z,angle,()=>{
    for(let j=0;j<count;j++){
      const u=step*(j+.5)-len*.5;
      m.block(u,.209,0,step-.011,.433,.687,variety(m,c),.039,.012);
      if(j%2===pattern)m.block(u,.59,0,step*.81,m.rand.range(.29,.46),.642,variety(m,theme.trim),.037,.019);
    }
  });
  const at=(u)=>[x+Math.cos(angle)*u,z-Math.sin(angle)*u];
  const n=Math.max(2,Math.round(len/5.0));
  for(let i=0;i<=n;i++){
    const u=(i/n-.5)*(len-.74);
    let [px,pz]=at(u);
    const tall=(i+pattern)%3===1||(pattern===0&&i===n-1);
    const h=tall?m.rand.range(2.29,3.63):m.rand.range(.82,1.4);
    pillar(m,px,pz,0,h,.733,c,tall?1:0);
    if(i>0&&i<n){
      [px,pz]=at(u-(tall?.956:.84));
      brazier(m,px,pz,.369,theme,scene,.84);
    }
  }
  m.tag=0;
}

function colonnade(m,x,z,angle,len,theme,scene,mode) {
  const c=theme.wall,segments=Math.max(1,Math.round(len/4.69)),span=len/segments;
  m.tag=1;
  const at=(u,w)=>[x+Math.cos(angle)*u+Math.sin(angle)*w,z-Math.sin(angle)*u+Math.cos(angle)*w];
  m.local(x,0,z,angle,()=>{
    for(let i=0;i<=segments;i++){
      const u=(i/segments-.5)*len;
      const tall=i%2===1;
      pillar(m,u,-.033,0,6.1+(tall?.54:0),1.044,tone(c,1.14),2);
      m.block(u,.22,.18,1.5,.437,1.38,c,.048,.009);
      if(i===segments)break;
      const mid=u+.5*span;
      const open=mode===2||mode===1&&i%3===1||mode===0&&i>=segments-1;
      const [bx,bz]=at(mid,0);
      if(scene.bays)scene.bays.push({x:bx,z:bz,yaw:angle,span,open});
      arch(m,mid,2.57,-.02,span-.967,2.34,.946,.406,tone(c,1.22),13,.179);
      if(!open) {
        wall(m,mid,0,-.36,span-.81,5.4,.75,c);
        m.block(mid,.221,.104,span-.84,.44,.634,tone(c,.97));
        if(i%2===0||i===segments-2||mode===0)standard(m,mid,4.402,.376,0,1.44,3.1,theme);
        else {
          m.box(mid,2.36,.054,1.13,3.17,.121,tone(c,.54),STONE,.041);
          arch(m,mid,3.5,.245,1.045,.898,.34,.136,c,9,.25);
          for(let s of [-1,1])m.box(mid+s*.58,2.12,.256,.155,2.78,.352,c,STONE,.02);
          m.box(mid,.738,.26,1.52,.207,.462,tone(c,1.29),STONE,.035);
          for(let j=-2;j<3;j++)m.line([mid+j*.204,.85,.27],[mid+j*.204,3.95,.27],.029,ironDark,IRON,5);
        }
      } else {
        for(let s of [-1,1]){
          m.box(mid+s*(span*.5-.655),1.32,0,.22,2.745,.87,c,STONE,.022);
          m.block(mid+s*(span*.5-.622),2.51,0,.406,.181,1.14,theme.trim,.023,.006);
        }
        // An arched sill and pierced iron rail frame the drop behind each bay.
        const width=span-1.276;
        m.block(mid,.134,-.057,width,.284,.924,variety(m,c),.029,.007);
        m.block(mid,.326,-.026,width+.037,.112,.995,variety(m,theme.trim),.019,.004);
        const rails=Math.max(2,Math.round(width/.438));
        for(let k=0;k<rails;k++){
          const q=mid+width*((k+.5)/rails-.5);
          const h=k%2?.82:.937;
          m.line([q,.343,.028],[q,h,.028],.027,ironDark,IRON,5);
          m.cyl(q,h+.052,.028,.062,.171,k%2?ironDark:copper,IRON,5,.006);
        }
        m.line([u+.43,.708,.028],[u+span-.43,.708,.028],.041,ironDark,IRON,5);
        if(i%2===1)chain(m,[u+.5,3.79,.45],[u+span-.5,4.06,.45],21,1.26,.135);
      }
      m.box(mid,5.832,-.121,span,1.674,.88,c,STONE,.022);
      if(!open)for(let j=0;j<4;j++)m.block(u+span*(j+.5)/4,5.538,.282,span/4-.021,.32,.626,variety(m,theme.trim));
    }
  });
  for(let i=0;i<=segments;i++){
    const u=(i/segments-.5)*len;
    const [px,pz]=at(u,1.029);
    if((i+mode)%2===1||i===1||(!mode&&i===2))brazier(m,px,pz,0,theme,scene);
    scene.shadows.push([px,pz,1.43,1.32,.54]);
  }
  m.tag=0;
}
export function gateway(m,x,z,angle,w,theme,scene) {
  m.tag=1;
  m.local(x,0,z,angle,()=>{
    const c=theme.trim;
    for(let s of [-1,1]){
      const a=s*(w+.855)*.5;
      pillar(m,a,0,0,4.72,.857,c,2);
      m.block(a,4.854,0,1.22,.385,1.24,c);
      m.cyl(a,5.66,0,.45,1.25,theme.wall,STONE,6,.02);
      m.cyl(a,6.29,0,.055,.51,brass,BRASS,6,.009);
      for(let j=0;j<3;j++){
        const u=s*(w*.5+.058*j);
        m.line([u,0,.36+j*.089],[u,2.69,.36+j*.089],.065,theme.wall,STONE,7);
      }
    }
    arch(m,0,2.49,0,w,2.641,1.185,.393,c,15,.184);
    arch(m,0,2.49,.595,w-.05,2.55,.264,.144,tone(c,.73),15,.209);
    m.block(0,5.48,.074,.81,.56,1.19,c);
    for(let i=0;i<6;i++)m.box(0,-.118+i*.069,-.577-i*.523,w+.02,.21,.581,variety(m,theme.stone),STONE,.021);
  });
  m.tag=0;
}
// A low stretch of openwork between the broken arcade and the gate.
function skyRail(m,start,end,z,theme,scene){
  viaduct(m,(start+end)*.5,z,0,end-start,theme,1);
  m.tag=1;
  const n=5,span=(end-start)/n,c=theme.wall;
  for(let i=0;i<n;i++){
    const x=start+i*span;
    for(let j=0;j<4;j++)m.block(x+span*(j+.5)/4,.153,z,span/4-.016,.31,.831,variety(m,c),.027,.013);
    m.line([x,.604,z],[x+span,.604,z],.039,ironDark,IRON,6);
    for(let j=0;j<7;j++){
      const q=x+span*(j+.5)/7;
      const tall=j%2===0;
      m.line([q,.298,z],[q,tall?.675:.824,z],.024,ironDark,IRON,5);
      m.cyl(q,tall?.716:.849,z,.053,.171,brass,BRASS,5,.004);
    }
    if(i>0){
      pillar(m,x,z,0,.713,.576,c,0);
      if(i===1||i===3)brazier(m,x,z,.716,theme,scene,.847);
      else m.block(x,.829,z,.759,.236,.77,theme.trim);
    }
  }
  m.tag=0;
}
export function buildWalls(m,room,theme,scene) {
  const {left:L,right:R,back:B,front:F}=room;
  const width=R-L,depth=F-B,x=(R+L)*.5,z=(B+F)*.5;
  parapet(m,x,F+.057,0,width+.73,theme,scene,0);
  parapet(m,L-.083,z,-Math.PI*.5,depth+.63,theme,scene,1);
  if(room.act===4)skyRail(m,L,R,B,theme,scene);
  else if(room.opening){
    const join=L+5.14;
    colonnade(m,(L+join)*.5,B,0,join-L+.4,theme,scene,0);
    skyRail(m,join,R,B,theme,scene);
  }else colonnade(m,x,B,0,width+.4,theme,scene,room.arcades);
  const gate=room.gates[0];
  if(gate) {
    const span=gate.width*.5+.988;
    for(const [a,b] of [[B,gate.z-span],[gate.z+span,F]]){
      if(b-a>2.06)colonnade(m,R,(a+b)*.5,-Math.PI*.5,b-a,theme,scene,2);
      else if(b>a)m.local(R,0,(a+b)*.5,-Math.PI*.5,()=>wall(m,0,0,0,b-a,4.6,.98,theme.wall));
    }
  }
  for(const g of room.gates)gateway(m,g.x,g.z,g.yaw,g.width,theme,scene);
}
// Distant masonry below the deck. Drawn with real depth, including open Gothic bays.
export function skyline(m,room,theme) {
  const {left:L,right:R,back:B,front:F}=room;
  const c=tone(theme.wall,.61), rnd=m.rand;
  function spire(x,z,h,r) {
    m.cyl(x,h-10,z,r,20,c,STONE,8,r*.91);
    m.cyl(x,h-.37,z,r*1.07,.408,c,STONE,8);
    m.cyl(x,h+1.6,z,r*1.11,3.4,tone(c,.79),STONE,8,.024);
    m.cyl(x,h+3.52,z,.047,.84,c,STONE,6,.012);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      const px=x+Math.cos(a)*r*.91,pz=z+Math.sin(a)*r*.91;
      m.cyl(px,h-4.01,pz,.195,8.23,c,STONE,6,.135);
      m.cyl(px,h+.76,pz,.218,1.32,tone(c,.87),STONE,6,.02);
      const lit=rnd()<.13;
      const front=a+.393;
      if(Math.cos(front)*-.652+Math.sin(front)*.758>.14){
        // Recessed lancet windows light one tower at a time on the final peal.
        const px=x+Math.cos(front)*r*.869,pz=z+Math.sin(front)*r*.869;
        for(let j=0;j<3;j++){
          const y=h-1.741-j*2.169;
          m.local(px,y,pz,Math.PI*.5-front,()=>{
            m.box(0,0,0,.249,.811,.069,tone(c,.36),STONE,.024);
            const k=lit&&j===0?COAL:12;
            m.face([[-.084,-.321,.043],[.084,-.321,.043],[.084,.19,.043],[0,.301,.043],[-.084,.19,.043]],tone(0xe69a47,.94+.055*Math.sin(x+j)),k);
            m.box(0,-.093,.056,.027,.508,.029,c,STONE);
          });
        }
      }
    }
  }
  for(let i=0;i<19;i++){
    const x=rnd.range(L-17,R+22),z=rnd.range(B-22,F+16);
    if(x>L-4&&x<R+4&&z>B-4&&z<F+4)continue;
    if(x>L&&z<F)continue;
    spire(x,z,rnd.range(-15,-9),rnd.range(.71,1.62));
  }
  for(let j=0;j<4;j++){
    m.local(j===0?L-7:j===1?R+7:0,j===0?-7:j===3?-9:-10.5,j===2?B-9:j===3?F+8:0,j<2?Math.PI*.5:0,()=>{
      for(let i=-3;i<=3;i++){
        const u=i*5.3;
        m.box(u,-8,0,1.26,16,1.66,c,STONE);
        m.box(u+2.64,-.61,0,5.3,1.24,1.43,c,STONE);
        m.box(u,.652,0,.71,1.45,.764,c,STONE,.035);
        arch(m,u+2.65,-3.74,0,4.087,2.86,1.342,.372,c,9,.18);
      }
    });
  }
}
