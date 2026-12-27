import * as T from 'three';
import {TAU} from '../math.js';
import {tone,IRON,BRASS,CLOTH,GLOW} from './mesh.js';
import {black,brass,gold,copper,lead,silver,white,ironDark} from './palette.js';

// The clockmaker's family. Cold enamel, chased brass, polished bone white.
// Bright slit eyes and a warm core distinguish them from the player's echo.
export const celestial={
  midnight:{metal:0x8fa0cc,edge:0xffc96f,cloth:0x502477,skin:0x1a1939,eye:0xff686d},
  astrologer:{metal:0x645286,edge:0xe4ba76,cloth:0x361754,skin:0x342446,eye:0xf683ea},
  armiger:{metal:0x413f65,edge:0xe4a853,cloth:0x922036,skin:0x292339,eye:0xff732d}
};
const enamel=0x333b7a,sapphire=0x738fe9,ivory=0xffe7b6,glass=0xa8dfff;
export function horologe(m,r,n,base=brass,lights=true){
  m.hoop(0,0,0,r,r*.052,base,BRASS,n*2,6,true);
  m.hoop(0,0,-.017,r*.81,r*.023,ivory,BRASS,n*2,5,true);
  for(let j=0;j<n;j++){
    m.local(0,0,0,0,()=>{
      m.box(0,r*1.052,0,.11*r,.146*r,.12*r,j%3?base:gold,BRASS,.009);
      if(j%3===0){
        m.line([0,.18*r,0],[0,1.33*r,0],r*.034,base,BRASS,6,r*.011);
        m.ball(0,r*.927,.027,.044*r,.093*r,.032*r,lights?glass:ivory,lights?GLOW:IRON,6,4);
      }
    },0,j*TAU/n);
  }
}
function feather(m,length,width,color,edge,spark=true){
  const root=[0,0,0],top=[width,length*.381,.012],tip=[-width*.45,length,0],
    bottom=[-width,length*.472,0];
  const ridge=[width*.157,length*.504,.062],back=[0,length*.48,-.049];
  for(const [a,b,k] of [[root,top,.81],[top,tip,1.14],[tip,bottom,1],[bottom,root,.65]]){
    m.face([a,b,ridge],tone(color,k),IRON);m.face([b,a,back],tone(color,.89*k),IRON);
  }
  m.line(root,ridge,.017,edge,BRASS,5,.012);
  m.line(ridge,tip,.012,edge,BRASS,5,.003);
  m.line(top,tip,.017,edge,BRASS,5,.004);
  if(spark)m.ball(0,.728*length,.046,.015,.087,.018,glass,GLOW,5,4);
}
function brassPinion(m,s,outer){
  if(!outer){
    for(let i=0;i<5;i++)m.local(s*.091*i,i*.097,-.023*i,0,()=>{
      feather(m,.666+i*.094,.111,i%2?enamel:sapphire,brass,false);
    },-.113,-s*(2.47-i*.323));
    m.tube([[0,0,0],[s*.341,.39,-.086],[s*.688,.579,-.12]],[.124,.109,.077],gold,BRASS,7);
    m.ball(s*.66,.562,-.123,.128,.128,.098,brass,BRASS,10,5);
    m.ball(s*.66,.562,-.029,.067,.067,.034,glass,GLOW,8,5);
    m.line([s*.169,.228,.057],[s*.619,.613,-.042],.021,ivory,IRON,6);
    return;
  }
  for(let i=0;i<8;i++){
    const l=1.353-i*.069;
    m.local(s*(.147+.042*i),.124-i*.046,-.027*i,0,()=>{
      feather(m,l,.134,[ivory,silver,0x8c9dce,enamel][i%4],i%2?gold:brass,i%2===0);
    },-.116-i*.061,-s*(.635+i*.244));
  }
  m.tube([[0,0,0],[s*.446,.398,-.08],[s*.856,.879,-.29],[s*1.053,1.152,-.279]],
    [.095,.076,.043,.004],brass,BRASS,7);
  for(let j=0;j<5;j++)m.local(s*.102*j,.08*j,.047-j*.018,0,()=>{
    feather(m,.39,.085,j%2?sapphire:enamel,gold,false);
  },-.196,-s*(2.216-j*.168));
}
export function visor(m,p,type){
  const queen=type==='midnight',lance=type==='armiger';
  const face=queen?0xe0ddec:lance?p.metal:0x8574a7;
  m.lathe(0,.042,0,[[0,-.209],[.132,-.192,.183],[.193,-.051,.229],[.209,.074,.236],
    [.185,.215,.189],[.102,.284,.126],[0,.313]],[lead,face,black,face,p.edge,ironDark],IRON,12);
  for(const s of [-1,1]){
    m.line([s*.026,.023,.244],[s*.138,.069,.181],.027,p.eye,GLOW,6,.018);
    m.line([s*.024,.087,.246],[s*.214,.167,.074],.039,p.edge,BRASS,6,.027);
    m.tube([[s*.112,-.106,.178],[s*.183,.048,.211],[s*.238,.27,-.039],
      [s*(queen?.327:.204),queen?.551:.373,-.146]],[.031,.042,.051,.005],p.edge,BRASS,6);
    m.ball(s*.217,.085,-.047,.054,.067,.078,brass,BRASS,8,4);
    if(queen){
      m.hoop(s*.217,-.041,-.034,.061,.012,brass,BRASS,10,4,true,1.674);
      m.line([s*.213,-.129,-.038],[s*.221,-.246,-.052],.032,p.eye,GLOW,5,.005);
    }
  }
  m.line([0,.208,.201],[0,-.133,.293],.044,p.edge,BRASS,6,.007);
  if(lance){
    m.sway=.719;
    m.tube([[0,.262,.043],[0,.509,.011],[0,.562,-.208],[0,.436,-.344],[0,.322,-.428]],
      [.039,.074,.093,.071,.005],p.cloth,CLOTH,7);m.sway=0;
  }else{
    m.ball(0,.202,.206,.042,.07,.041,p.eye,GLOW,7,4);
    m.line([0,.271,0],[0,.558,-.122],.073,p.edge,BRASS,5,.002);
    if(!queen){
      m.cyl(0,.221,0,.394,.048,p.edge,BRASS,12,.377);
      m.cyl(0,.351,-.013,.371,.247,p.cloth,CLOTH,12,.093);
      m.hoop(0,.32,0,.26,.018,gold,BRASS,16,4);
    }
  }
}
export function bodyClock(m,p,type){
  const queen=type==='midnight';
  if(type!=='armiger'){
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)m.local(s*.214,.413,.017-i*.074,0,()=>{
        feather(m,.381+i*.111,.108,i%2?p.metal:p.edge,brass,false);
      },-.268,-s*(1.862-i*.539));
      for(let j=0;j<3;j++){
        m.tube([[0,.292,.268],[s*.148,.232-j*.086,.23],[s*.311,.428-j*.053,.079]],.013,p.edge,BRASS,5);
      }
    }
    m.hoop(0,.302,.268,.121,.026,p.edge,BRASS,12,5,true);
    m.ball(0,.291,.284,.076,.076,.058,p.eye,GLOW,6,5);
    if(queen)for(let j=0;j<8;j++)m.local(0,0,0,TAU*j/8,()=>{
      m.line([0,-.116,.291],[0,-.96,.545],.031,p.edge,BRASS,5,.007);
      m.ball(0,-.973,.551,.035,.067,.038,glass,GLOW,6,4);
    });
  }else for(const s of [-1,1]){
    m.line([s*.396,.627,-.056],[s*.431,.968,-.247],.077,p.edge,BRASS,6,.007);
    m.sway=.76;
    m.face([[s*.114,.394,-.219],[s*.352,.347,-.164],[s*.267,-.654,-.45],[s*.092,-.487,-.393]],p.cloth,CLOTH);
    m.sway=0;
  }
}
export function spindle(m,p,type){
  const queen=type==='midnight',lance=type==='armiger';
  m.line([0,-.854,0],[0,1.142,0],.033,ironDark,IRON,9,.039);
  for(const y of [-.79,-.168,.141,.823,1.078])m.cyl(0,y,0,.059,.074,p.edge,BRASS,9);
  if(lance){
    m.local(0,1.031,0,0,()=>feather(m,.948,.119,silver,gold));
    for(const s of [-1,1])m.line([0,.942,0],[s*.192,1.267,.066],.036,brass,BRASS,6,.003);
  }else if(queen){
    m.tube([[-.146,.927,0],[0,1.27,0],[.383,1.243,0],[.67,.926,0],[.782,.401,0]],
      [.033,.136,.139,.091,.001],p.edge,BRASS,7);
    for(const s of [-1,1]){
      m.face([[0,1.26,s*.083],[.315,1.208,s*.114],[.666,.818,s*.054],[.741,.51,0],[.342,.94,0]],silver,IRON);
      m.line([.293,1.011,s*.091],[.701,.632,s*.044],.016,glass,GLOW,5,.003);
    }
    m.hoop(0,1.16,0,.16,.032,gold,BRASS,15,5,true);
    m.ball(0,1.16,0,.083,.094,.112,p.eye,GLOW,8,5);
  }else m.local(0,1.06,0,0,()=>{
    horologe(m,.257,12,p.edge);
    m.ball(0,0,0,.11,.117,.106,p.eye,GLOW,8,5);
  });
}
export function addClockwork(rig,p,add){
  const {torso,type}=rig;
  if(type==='armiger'){
    rig.guard=add(rig.arms[1],'buckler',m=>{
      m.ball(0,0,0,.323,.424,.078,enamel,IRON,12,6);
      horologe(m,.314,12,brass,false);
      m.ball(0,0,.083,.096,.151,.038,p.eye,GLOW,7,5);
    },.109,-.382,.441);
    return;
  }
  rig.dial=add(torso,'dial',m=>horologe(m,type==='midnight'?.697:.427,24,p.edge),0,.78,-.445);
  if(type==='midnight'){
    rig.wings=[-1,1].map(s=>{
      const arm=add(torso,'fan'+s,m=>brassPinion(m,s,false),s*.184,.442,-.35);
      const tip=add(arm,'pinion'+s,m=>brassPinion(m,s,true),s*.664,.573,-.12);
      return {arm,tip,s};
    });
  }
}
export function poseClockwork(r,f,t){
  const {slash=0,windup=0,speed=0,charging,locked=false,step=0}=f;
  const hit=Math.sin(slash*Math.PI),gait=Math.sin(step)*speed,up=locked?1:windup;
  if(r.guard){
    r.arms[0].rotation.set(-.269+.262*gait-.694*up-.712*hit,-.32,-.293-.371*up);
    r.arms[1].rotation.x=-.568+.168*gait+.389*hit;
    r.guard.rotation.set(.343,-.385,.133);
    r.weapon.rotation.set(.781+.951*up+.618*hit+(charging?.842:0),.129,.278-.246*hit);
    return;
  }
  const wave=Math.sin(2.746*t);
  r.body.position.y=.176+.121*wave+.084*up-.128*hit;
  r.torso.rotation.y*=.53;
  r.dial.rotation.z=.22*t+windup*.633+hit*.873;
  r.arms[0].rotation.x=-.638-.71*up-.391*hit;
  r.arms[0].rotation.z=-.462-.718*up;
  r.arms[1].rotation.z=.581+1.019*up+.107*wave;
  r.arms[1].rotation.x=-.214-.723*hit;
  r.weapon.rotation.set(.56-.381*up+1.146*hit,-.171+.773*hit,1.189-.317*up-.281*hit);
  for(const {arm,tip,s} of r.wings||[]){
    const sweep=.365*Math.sin(t*2.746-.82);
    arm.rotation.set(-.246+.174*wave,s*(.39+.105*wave-.366*up),s*(-.36+.251*wave+.62*up-.66*hit));
    tip.rotation.set(-.164+.119*wave,s*(.224+sweep*.613+.491*hit),s*(sweep+.246*up-.426*hit));
  }
}

export function swallow(material,part){
  const root=new T.Group(),body=new T.Group();
  root.add(body);
  const base=part(body,material,'swift-hull',m=>{
    m.ball(0,0,0,.154,.176,.471,enamel,IRON,10,5);
    m.ball(0,.054,.26,.17,.161,.196,copper,BRASS,10,5);
    m.line([0,.027,.392],[0,-.057,.642],.107,ivory,IRON,5,.004);
    for(const s of [-1,1]){
      m.ball(s*.117,.112,.382,.035,.032,.058,0xff7d31,GLOW,6,4);
      m.tube([[0,0,-.267],[s*.177,-.015,-.574],[s*.364,.137,-.993]],[.089,.072,.003],gold,BRASS,5);
    }
  });
  const wings=[-1,1].map(s=>part(base,material,'swift-w'+s,m=>{
    for(let j=0;j<5;j++)m.local(s*.082*j,.015,j*.08-.251,0,()=>{
      feather(m,.417+j*.115,.097,j%2?brass:0x7a83b9,gold,j===4);
    },-.29,-s*(1.396-j*.052));
  },.105*s,.012,.054));
  return {root,body,hull:base,wings,type:'swift'};
}
export function fly(r,f,t){
  const {speed=0,windup=0,slash=0,injury=0}=f;
  const hit=Math.sin(slash*Math.PI),a=Math.sin(t*12.89+(f.step||0)*.412);
  r.body.position.y=1.029+a*.118+.451*windup-.388*hit;
  r.hull.rotation.set(.126*speed-.324*windup+.571*hit,0,.286*injury+.127*speed*Math.sin(t*3.591));
  r.wings.forEach((w,i)=>{
    w.rotation.set(-.084,(i?1:-1)*(.197+.442*windup+.621*hit),(i?1:-1)*(.562*a+.293*windup-.226*hit));
  });
}
