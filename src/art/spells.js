import {RX,RZ,DX,DZ,UP,TILT,TAU,clamp,mix,rng,shift} from '../math.js';

// Bevel the discharge along its projected normal. Horizontal ground strips
// alone would disappear when a fork runs vertically on the screen.
function streak(B,a,b,r,color,from,to=from){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const u=x*RX+z*RZ,w=y*UP-TILT*(x*DX+z*DZ);
  const k=.5*r/(Math.hypot(u,w)||1),vx=k*(-w*RX-u*DX*TILT),vz=k*(-w*RZ-u*DZ*TILT),vy=k*u*UP;
  const p=(v,s)=>[v[0]+s*vx,v[1]+s*vy,v[2]+s*vz];
  B.quad(p(a,1),p(a,-1),p(b,-1),p(b,1),color,from,from,to,to);
}
function leader(B,a,b,seed,width,color,strength,fork=false){
  const n=fork?5:Math.min(28,Math.max(8,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*3.6)));
  const motion=seed.range(0,TAU),flick=seed.range(-1,1);
  let p=a;
  for(let i=1;i<=n;i++){
    const k=i/n,arc=Math.sin(Math.PI*k);
    const swell=(fork?.077:.146)*arc,displace=(fork?.057:.234)*arc;
    const q=i===n?b:[
      mix(a[0],b[0],k)+swell*seed.range(-1,1)+displace*Math.sin(12*k+motion),
      mix(a[1],b[1],k)+swell*seed.range(-1,1)+displace*(1.42+flick*.7),
      mix(a[2],b[2],k)+swell*seed.range(-1,1)+displace*Math.sin(10*k-motion)];
    const s=strength*(fork?1-k*.89:.93+.08*arc),c=width*seed.range(.77,1.16);
    streak(B,p,q,c*10,color,s*.102);
    streak(B,p,q,c*3.61,color,s*.457);
    streak(B,p,q,c,0xe9f9ff,s*1.286);
    if(!fork&&i%6===3&&k<.86){
      const l=seed.range(.41,1.145),theta=motion+i*3.172;
      const v=[q[0]+l*Math.sin(theta),q[1]+(b[1]-a[1])*.15+seed.range(-.41,.557),q[2]+l*Math.cos(theta)];
      leader(B,q,v,seed,width*.537,color,strength*.8,true);
    }
    p=q;
  }
}
export function lightning(B,fl,f,t){
  const seed=rng(f.id*15473+Math.floor(t*3)),a=[f.x,f.up||1,f.z],b=[f.x2,.72,f.z2];
  const sky=a[1]>4;
  const strength=(1-t**1.42)*(1-.29*Math.sin(14*t)**2);
  leader(B,a,b,seed,sky?.067:.041,0x8870ff,strength);
  fl.halo.add(f.x2,.756,f.z2,2.082,2.082,f.color,strength);
  if(!sky)return;
  const o=1-t;
  for(let j=0;j<6;j++){
    const q=shift(f,TAU*j/6+t*.57,.287+1.181*t);
    leader(B,b,[q.x,.119,q.z],seed,.026,f.color,o,true);
    fl.shine.add(q.x,.092,q.z,1.55,1.55,0x679cff,.34*o);
  }
}
// A hexagonal core, planes of blue glass and a thin hot edge. Individual
// shards rise and settle at different times as the shock crosses the floor.
function crystal(A,B,p,angle,h,r,alpha){
  const x=p.x,z=p.z;
  const apex=[x+Math.sin(angle)*h*.397,.081+h,z+Math.cos(angle)*h*.397];
  const base=[x,.047,z];
  const side=a=>[x+Math.sin(a)*r,.08+h*(.214+.111*Math.cos(a)),z+Math.cos(a)*r];
  let a=side(angle);
  for(let i=1;i<=5;i++){
    const b=side(angle+TAU*i/5),even=i%2===0;
    A.quad(base,a,apex,b,even?0x168ec4:0x1372a4,.19*alpha,.661*alpha,.75*alpha,.627*alpha);
    B.quad(base,a,apex,b,even?0x5aeaff:0xb7efff,0,(even?.127:.38)*alpha,alpha,.117*alpha);
    if(i===1||i===4)streak(B,a,apex,.024,0xe9ffff,alpha*.77,alpha);
    a=b;
  }
}
export function chorus(A,B,fl,f,t){
  const seed=rng(f.id+30176),c=0x78e7ff;
  const r=f.size,fold=1-(1-clamp(t*1.345))**2;
  B.band(f,r*fold-.617,r*fold,c,0,.484*(1-t));
  B.band(f,r*fold,r*fold+.049,0xdffaff,.882*(1-t));
  for(let i=0;i<48;i++){
    const a=TAU*i/48+seed.range(-.027,.029),d=r*seed.range(.67,1);
    const p=shift(f,a,d),size=seed.range(.547,1.621);
    const lag=.072+.376*(d/r)**3,phase=clamp((t-lag)/(.994-lag));
    const power=Math.sin(phase*Math.PI)**.7;
    if(phase<=0||phase>=1)continue;
    if(p.x<B.boundary.x||p.x>B.boundary.y||p.z<B.boundary.z||p.z>B.boundary.w)continue;
    const h=size*power;
    crystal(A,B,p,a,h,.167*size*power,.79*power);
    fl.spark.add(p.x,h+.11+phase,p.z,.087,.127,0xdcffff,power,a-phase*3);
    fl.shine.add(p.x,.085,p.z,1.31,1.31,c,power*.318);
  }
  for(let j=0;j<6;j++){
    const fade=(1-t)**1.26;
    const a=j*TAU/6,v=d=>shift(f,a,d*r*fold);
    const at=p=>[p.x,.087,p.z];
    const u=v(.611);
    B.line(at(v(.17)),at(v(.934)),.046,c,0,.83*fade);
    for(const s of [-1,1])B.line(at(u),at(shift(u,a+.78*s,.801*fold)),.037,c,.895*fade,.2*fade);
  }
}
export function meteor(A,B,fl,m){
  const time=Math.max(0,m.left);
  if(time>.51)return;
  const y=time*(11.8+time*12.54),x=m.x+.41*y,z=m.z-.172*y;
  const a=[x,y,z],spin=(m.wait||1)*43-time*8;
  fl.shine.add(m.x,.09,m.z,3.97,3.97,0xff7021,.61*(1-time*2));
  fl.halo.add(x,y,z,2.51,2.514,0xff6322,1.019);
  for(let i=0;i<9;i++){
    const phase=TAU*i/9+spin;
    const pos=(dis,r,k)=>[x+dis*.41+Math.sin(k)*r,y+dis,z-dis*.172+Math.cos(k)*r];
    const a0=pos(0,.291,phase),a1=pos(0,.291,phase+TAU/9),tip=pos(2.191+.791*Math.sin(phase),.219,phase+.554);
    B.quad(a0,a1,tip,tip,i%2?0xff6331:0xffb421,.93,.86,0,0);
    A.quad(pos(-.298,0,0),a0,pos(.327,.139,phase+.512),a1,i%2?0x712218:0xe65819,.98);
    B.line(a0,a1,.061,0xffda6c,.96);
    streak(B,a0,tip,.057,0xff9736,.552,0);
    const e=pos((i*.471+time*5)%1*2.741,.421,phase+.572);
    fl.spark.add(...e,.073,.187,0xffab39,.877,.32);
  }
  streak(B,a,[x+.957,y+2.36,z-.459],.298,0xff9821,.88,.04);
  fl.flame.add(x+.197,y+.544,z-.091,.943,2.159,0xff7713,1.132,.418);
}
export function eruption(B,fl,f,t){
  const seed=rng(f.id*55),o=1-t;
  for(let i=0;i<14;i++){
    const a=i*TAU/14+seed.range(-.069,.069),radius=seed.range(.716,1.053)*f.size;
    const d=radius*(1-o**3.119),h=Math.sin(t*Math.PI)*seed.range(.652,1.82);
    const p=shift(f,a,d);
    fl.flame.add(p.x,h*.48+.091,p.z,.362+.177*o,h+.263,0xff741b,.72*o,a*.81);
    streak(B,[f.x,.155,f.z],[p.x,.166,p.z],.047,0xffb351,.05,.741*o);
    fl.spark.add(p.x,h+.139,p.z,.074,.193,0xffdb69,1.48*o,a-t);
  }
}
