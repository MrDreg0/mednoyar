import {IRON,BRASS,CLOTH,WOOD,GLOW,BONE,tone} from './mesh.js';
import {black,brass,white,lead,leather,gold} from './palette.js';

// Each mask is a metal shell over a cloth coif. A pronounced crown and a
// projecting muzzle/beak preserve the animal shape from the high game camera.
export const masksOfOffice={
  boar:{metal:0x663c37,edge:0xe39547,cloth:0xb4311b,skin:0x543125,eye:0xff610d},
  owl:{metal:0x47789c,edge:0xede1b6,cloth:0x116b84,skin:0x31566b,eye:0x59f8ff},
  kite:{metal:0x594673,edge:0xe1b472,cloth:0x611d61,skin:0x4f334c,eye:0xdf82ff}
};

function plume(m,x,y,z,w,l,c,lean,rx=0){
  m.local(x,y,z,0,()=>{
    const a=[0,0,0],b=[-w,l*.51,.018],d=[w,l*.58,.018],tip=[0,l,-.054],mid=[0,l*.53,.057];
    for(const [l,r,t] of [[a,mid,b],[b,mid,tip],[mid,d,tip],[a,d,mid]])m.face([l,r,t],c,CLOTH);
    m.line(a,mid,.01,tone(c,1.36),IRON,4,.005);
    m.line(mid,tip,.005,brass,BRASS,4,.002);
  },rx,lean);
}

export function animalMask(m,p,type){
  const boar=type==='boar',owl=type==='owl',plumage=owl?0xcde4f7:0xa589cd;
  const visor=boar?0xb75726:owl?0xd7e6e5:0x382d55;
  m.ball(0,.065,-.027,.248,.283,.222,p.cloth,CLOTH,12,7);
  m.ball(0,.056,.064,.239,.252,.212,visor,IRON,12,7);
  for(const s of [-1,1]){
    if(boar){
      m.line([s*.159,.215,.028],[s*.292,.379,-.062],.086,p.edge,BRASS,5,.008);
      m.tube([[s*.102,-.099,.201],[s*.226,-.065,.362],[s*.268,.001,.372],[s*.295,.173,.324]],
        [.067,.061,.047,.001],white,BONE,7);
      m.box(s*.078,-.028,.337,.144,.158,.154,visor,BRASS,.025);
      m.ball(s*.065,-.011,.418,.032,.039,.022,black,IRON,7,4);
      for(let i=0;i<3;i++){
        m.line([s*.064,.222-i*.113,.142],[s*(.307-i*.042),.144-i*.119,.045],.065,p.metal,IRON,6,.013);
      }
    }else{
      for(let j=0;j<5;j++)plume(m,s*(.163-j*.027),.124-j*.046,.079,.078,
        (owl?.366:.492)-.032*j,j%2?visor:plumage,-s*(.623+j*.521),-.3);
      m.hoop(s*.119,.091,.237,owl?.105:.079,.019,p.edge,BRASS,14,5,true,owl?1:.831);
    }
    const eye=owl?.098:.071;
    m.ball(s*.121,.092,.239,eye,eye*(owl?1:.719),.043,black,IRON,9,5);
    m.ball(s*.121,.096,.283,eye*.57,eye*.411,.021,p.eye,GLOW,8,5);
    if(owl)m.ball(s*.123,.097,.302,.013,.024,.008,lead,IRON,6,4);
    m.line([s*.015,.119,.289],[s*.251,owl?.238:.186,.146],.041,p.edge,BRASS,5,.018);
    m.line([s*.013,.128,.29],[s*.197,.287,.064],.025,visor,IRON,6,.009);
    m.ball(s*.241,.057,.019,.047,.049,.044,p.edge,BRASS,8,4);
  }
  if(boar){
    for(let j=0;j<7;j++)plume(m,0,.273,-.182+j*.05,.039,.236-.021*j,j%2?0xe24016:0x9e281d,0,-.49);
    m.line([0,.218,.207],[0,-.032,.434],.044,p.edge,BRASS,6,.014);
  }else{
    m.tube([[0,.126,.226],[0,.035,.32],[0,-.044,owl?.328:.415],[0,owl?-.108:-.181,.326]],
      [.062,.081,.051,.003],owl?brass:gold,BRASS,5);
    m.ball(0,.244,.168,.044,.073,.041,p.eye,GLOW,6,4);
    if(owl)for(const s of [-1,1])m.line([s*.166,.215,.091],[s*.27,.435,-.106],.068,white,BONE,5,.005);
  }
}

export function courtTrain(m,p,type){
  if(type==='boar'){
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)m.line([s*.369,.452,-.19+j*.146],[s*(.658-j*.049),.808-j*.063,-.316+j*.163],
        .089,p.edge,BRASS,6,.008);
      m.line([s*.148,.139,.286],[s*.328,.54,.155],.023,p.edge,BRASS,6);
    }
    return;
  }
  const owl=type==='owl';
  m.sway=.316;
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      const lift=.574-.023*j;
      plume(m,s*.143,lift,-.301-j*.013,.126,(owl?.881:.997)+(owl?.116:.197)*Math.cos(j*.84),
        tone(owl?(j%3?0xc3d8e2:0x6696b9):(j%3?0x784586:0xe2bf8d),1-j*.042),-s*((owl?1.228:.542)+j*(owl?.263:.293)),-.224);
    }
    for(let j=0;j<4;j++)plume(m,.317*s,.508,-.037+j*.062,.107,.446-j*.021,
      j%2?p.metal:p.edge,-s*(2.112+j*.234));
    m.tube([[.248*s,.461,.138],[.133*s,.34,.258],[0,.283,.274]],.018,p.edge,BRASS,5);
  }
  m.sway=0;
  m.ball(0,.297,.272,.078,.097,.055,p.edge,BRASS,7,4);
  m.ball(0,.297,.318,.046,.057,.041,p.eye,GLOW,7,4);
}

export function maskArm(m,p,type,bow){
  if(type==='kite'){
    bow(m,p.metal,p.edge);
    for(const s of [-1,1]){
      m.tube([[0,0,.423],[s*.395,.017,.374],[s*.765,.062,.184],[s*.876,.181,.276]],
        [.042,.065,.038,.006],p.edge,BRASS,6);
      m.line([s*.763,.063,.182],[0,.098,-.302],.009,p.eye,GLOW,4);
      for(let j=0;j<3;j++)plume(m,s*(.427+.111*j),.027,.343-.053*j,.065,.274-j*.017,
        j%2?p.edge:0xc788e2,-s*.712,.938);
    }
    return;
  }
  const owl=type==='owl';
  m.line([0,-.761,0],[0,1.164,0],.037,leather,WOOD,9);
  for(let i=0;i<5;i++)m.cyl(0,[-.71,-.192,.149,.71,1.04][i],0,.058,.09,p.edge,BRASS,9);
  if(owl){
    for(let j=0;j<2;j++)m.hoop(0,1.174,0,.217+.052*j,.021,j?brass:p.edge,BRASS,19,5,true);
    m.ball(0,1.173,0,.104,.159,.105,p.eye,GLOW,8,5);
    for(const s of [-1,1]){
      m.line([0,.768,0],[s*.254,1.104,0],.053,p.edge,IRON,6,.009);
      plume(m,s*.184,1.143,0,.046,.438,white,-s*.514);
    }
  }else{
    for(const s of [-1,1]){
      const root=[0,.906,0],top=[s*.342,1.273,0],end=[s*.413,.552,0],outside=[s*.49,.946,0];
      for(const d of [-1,1]){
        const mid=[s*.233,.914,d*.088];
        for(const [a,b] of [[root,top],[top,outside],[outside,end],[end,root]])m.face([a,mid,b],d<0?0x865042:0x955631,IRON);
        m.tube([top,outside,end],[.014,.053,.014],p.edge,BRASS,5);
        m.line([s*.096,.927,d*.052],mid,.023,p.eye,GLOW,4,.016);
      }
    }
    m.ball(0,.929,0,.126,.14,.111,p.edge,BRASS,8,5);
    m.ball(0,.929,.098,.067,.087,.026,p.eye,GLOW,6,4);
  }
}
