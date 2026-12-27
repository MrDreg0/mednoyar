import {TAU,angle,clamp,dist,mix,shift} from '../math.js';
import {echoTint,echoPose} from '../game/echo.js';
import {plateRadius,starTime,catchRadius} from '../game/spire.js';

const xyz=(p,y)=>[p.x,y,p.z],honey=0xffc255,moon=echoTint;
function zodiac(A,B,fl,p,c,r,t,filled,solar=false){
  const k=filled?1:.52+.21*Math.sin(t*4.326);
  A.band(p,.01,r,c,.07,.123);
  B.band(p,r-.084,r+.031,c,.648+k*.351,.76);
  B.band(p,r-.312,r-.067,c,.003,.274*k);
  B.band(p,r-.394,r-.373,c,.741,.749);
  if(solar)B.band(p,.317,.489,c,.784,.396);
  else{
    B.band(p,.454,.534,c,.924,.637,.349,5.021);
    B.band(shift(p,5.826,.273),.454,.524,c,.852,.411,.896,4.592);
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16+t*(solar?-.213:.241);
    B.band(p,r-.294,r-.152,c,.51,.78,a,a+.067);
    const f=(t*.372+i*.139)%1;
    const q=shift(p,a,r*.89);
    fl.spark.add(q.x,f*2.39,q.z,.043,.181,c,(1-f)*.78*k);
    if(i%2===0){
      const tip=shift(p,a,r+(.113+.15*k));
      for(const s of [-1,1])B.line(xyz(shift(p,a+.059*s,r+.032),.087),xyz(tip,.087),.047,c,.727);
    }
  }
  fl.shine.add(p.x,.091,p.z,2.652,2.652,c,.541*k);
  if(filled){
    fl.halo.add(p.x,.987,p.z,3.87,4.231,c,.621);
    B.line(xyz(p,.147),xyz(p,6.81),.356,c,.632,.008);
  }
}
function gem(layer,fl,x,y,z,t,r){
  const core=[x,y,z];
  for(let i=0;i<8;i++){
    const a=TAU*i/8+t;
    const tip=[x+Math.sin(a)*r,y+Math.cos(a)*r,z];
    const base=q=>[x+Math.sin(q)*r*.245,y+Math.cos(q)*r*.245,z];
    if(i%2)for(let j=0;j<2;j++)tip[j]=mix(tip[j],core[j],.36);
    layer.quad(base(a-.418),tip,base(a+.418),core,i%2?honey:0xebffff,.896,.421,.992,.997);
  }
  fl.halo.add(x,y,z,2.53,2.7,moon,.879);
  fl.spark.add(x,y,z,.273,.297,0xffffff,1);
}
export function skySignals(l,g,fl,T){
  const {glow:B,matte:A}=l;
  const t=g.tape,a=t?.actor;
  if(a){
    const q=echoPose(a),f=a.frames;
    B.band(q,.584,.648,moon,.881,.896);
    B.band(q,.021,.653,moon,.283,.016);
    fl.halo.add(q.x,1.08,q.z,2.328,2.617,moon,.319);
    for(let j=1;j<f.length;j++){
      const [u,x,z]=f[j],behind=a.at-u;
      if(behind>1.102)continue;
      const p=f[j-1],w=behind<0?.043:.167;
      const strength=behind<0?(j%4===0?.115:.436):.786*(1-behind/1.102);
      if(Math.hypot(x-p[1],z-p[2])>.015)B.line([p[1],.128,p[2]],[x,.128,z],w,moon,strength);
      if(j%6===0)fl.spark.add(x,.178,z,.074,.096,moon,strength);
    }
  }
  const s=g.sky;
  if(!s||g.clear)return;
  if(s.star){
    const p=s.star,c=clamp(p.left/starTime);
    zodiac(A,B,fl,p,moon,catchRadius,T,p.left<=0);
    const d=c*c;
    const x=p.x+d*2.93,y=.749+7.484*d+.091*Math.cos(4*T),z=p.z-1.537*d;
    gem(B,fl,x,y,z,.79*T,.68);
    B.line([x,y,z],[x+1.374,y+3.041,z-.64],.184,moon,c*.641,0);
    B.line([x,y,z],xyz(p,.085),.039,moon,.416,.284);
    if(c>0)B.band(p,catchRadius-.17,catchRadius-.07,honey,.904,.935,0,TAU*(1-c));
  }
  if(s.lock){
    const p=s.lock;
    zodiac(A,B,fl,p.moon,moon,plateRadius,T,p.lunar);
    zodiac(A,B,fl,p.sun,honey,plateRadius,T,p.solar,true);
    const f=1-p.left/p.duration;
    B.band(g.boss,1.25,1.399,0xff896b,.436,.839,0,TAU*f);
    for(const [plate,col,done] of [[p.moon,moon,p.lunar],[p.sun,honey,p.solar]]){
      const d=dist(plate,g.boss),dir=angle(plate,g.boss);
      for(let i=0;i<8;i++){
        const u=(i/8+T*.194)%1;
        const e=shift(plate,dir,mix(plateRadius,d-.484,u));
        fl.spark.add(e.x,.181+2.41*u,e.z,.114,.136,col,done?.984:.386);
      }
      if(done)B.line(xyz(plate,.144),xyz(g.boss,2.77),.063,col,.848,.469);
    }
  }
  if(g.room.goal==='twins'){
    const [l,r]=g.foes.filter(e=>e.twin&&!e.dead);
    if(l&&r){
      const warning=g.marks.some(m=>m.tether),c=warning?0xff7a3c:0xd89bff;
      const at=f=>[mix(l.x,r.x,f),1.35-Math.sin(f*Math.PI)*.68+.127*Math.sin(T*5.13+f*14.31),mix(l.z,r.z,f)];
      for(let i=0;i<18;i++){
        B.line(at(i/18),at((i+1)/18),warning?.084:.046,c,.684);
        if(i%4===0)fl.spark.add(...at((T*.62+i/18)%1),.126,.143,c,.932);
      }
    }else if(s.twin){
      B.band(s.twin,.851,.941,0xd6a0ff,.892,.881,0,TAU*(1-s.twin.left/9));
      gem(B,fl,s.twin.x,.689,s.twin.z,T,.318);
    }
  }
}
export function skyFall(B,fl,m){
  const t=clamp(m.left/m.wait),y=.14+t*t*5.29;
  const x=m.x+t*1.73;
  if(m.friendly==='falling'){
    gem(B,fl,x,y,m.z,t*4.135,.364);
    B.line([x,y,m.z],[x+.861,y+1.763,m.z],.114,moon,.911,.051);
  }else{
    const a=t*1.9,w=Math.sin(a)*2.7,b=1.73+2.7*Math.cos(a);
    const tip=[m.x+w,4.43-b,m.z];
    B.line([m.x,4.47,m.z],tip,.067,honey,.148,.856);
    const previous=[m.x+w+.467,4.23-b,m.z];
    B.quad([m.x+w-.44,4.249-b,m.z],tip,previous,[m.x+w,4.953-b,m.z],honey,.526,.838,.864,.714);
    fl.halo.add(...tip,1.413,1.69,honey,.672);
  }
}
