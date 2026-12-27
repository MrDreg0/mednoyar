import * as T from 'three';
import {BRASS,IRON,CLOTH,COAL,GLOW,BONE,WOOD,tone} from './mesh.js';
import {gold,brass,ironDark,darkGold,leather,black,bark} from './palette.js';
import {TAU} from '../math.js';

const dusk=0x222544,aqua=0x62eacd,sun=0xffbc36,fire=0xff7025;
function cage(m){
  m.cyl(0,.157,0,.789,.314,ironDark,IRON,12);
  for(const y of [.143,.304,1.61])m.hoop(0,y,0,.714,.057,gold,BRASS,12,6);
  for(let i=0;i<12;i++){
    const a=i*TAU/12,x=Math.sin(a),z=Math.cos(a);
    m.tube([[x*.69,.31,z*.69],[x*.69,1.624,z*.69],[x*.511,1.844,z*.511],[0,2.038,0]],[.031,.044,.039,.02],[brass,gold,brass],BRASS,6);
    m.ball(.712*x,1.591,.712*z,.062,.074,.061,gold,BRASS,7,4);
  }
  m.hoop(0,1.815,0,.53,.036,darkGold,BRASS,12,6);
  m.hoop(0,2.181,0,.141,.044,gold,BRASS,10,6,true);
  m.ball(0,1.032,0,.212,.438,.212,0x98eed3,GLOW,8,4);
  for(const s of [-1,1]){
    m.hoop(0,1.129,s*.722,.11,.035,gold,BRASS,10,5,true);
    m.box(0,.914,s*.723,.361,.321,.113,gold,BRASS,.041);
    m.ball(0,.932,s*.791,.048,.075,.032,black,IRON,6,4);
  }
}
function keyShape(m){
  m.hoop(0,.252,0,.171,.043,gold,BRASS,12,6,true);
  m.hoop(0,.252,0,.094,.013,sun,GLOW,10,4,true);
  m.line([0,.119,0],[0,-.386,0],.044,gold,BRASS,8);
  for(const y of [-.341,-.211])m.box(.096,y,0,.203,.072,.081,gold,BRASS,.014);
}
function bird(m){
  m.ball(0,0,0,.182,.185,.346,dusk,CLOTH,10,6);
  m.ball(0,.11,.256,.156,.158,.178,0x313054,CLOTH,10,6);
  m.line([0,.091,.372],[0,.061,.604],.078,gold,BRASS,7,.003);
  for(const s of [-1,1]){
    m.ball(s*.114,.141,.343,.035,.035,.035,sun,GLOW,6,4);
    m.tube([[0,.172,.277],[s*.136,.187,.326],[s*.185,.229,.133]],[.022,.031,.004],gold,BRASS,5);
    m.line([s*.062,.023,-.159],[s*.183,-.059,-.671],.079,dusk,CLOTH,5,.007);
  }
  m.hoop(0,.028,.177,.181,.027,gold,BRASS,11,5,true);
  m.ball(0,-.119,.231,.043,.058,.043,sun,GLOW,6,4);
}
function birdWing(m,s){
  for(let i=0;i<7;i++){
    const z=.157-i*.059,x=.686-i*.038;
    m.tube([[0,0,z*.47],[s*.302,.097,z],[s*x,.081,z-.136-i*.045],[s*(x+.134),.122,z-.291-i*.045]],
      [.089,.087,.063,.004],[0x494667,dusk,i===0||i===5?gold:0x8a91b5],CLOTH,5);
  }
  m.tube([[0,.042,.142],[s*.324,.164,.166],[s*.732,.106,.041]],[.036,.043,.006],brass,BRASS,5);
}
function moth(m){
  m.ball(0,0,0,.096,.096,.281,gold,BRASS,8,5);
  m.ball(0,.027,.191,.093,.104,.117,0xaffffa,GLOW,7,4);
  for(const s of [-1,1]){
    m.tube([[s*.05,.05,.241],[s*.121,.141,.31],[s*.21,.155,.349]],[.015,.013,.006],brass,BRASS,5);
    m.ball(s*.21,.155,.349,.026,.026,.026,aqua,GLOW,5,3);
    m.tube([[s*.027,0,-.161],[s*.153,-.139,-.436],[s*.361,-.254,-.607]],[.037,.024,.006],aqua,CLOTH,5);
  }
}
function mothWing(m,s){
  for(const j of [-1,1]){
    const dx=j===1?.671:.488;
    m.tube([[0,0,0],[s*.258,.046,j*.151],[s*dx,.129,j*.289],[s*(dx+.062),.173,j*.396]],[.033,.19,.111,.003],[0x198881,0x75e8cf,0xd3ffff],CLOTH,7);
    m.line([s*.08,.042,0],[s*dx,.189,j*.281],.017,gold,BRASS,5);
    m.ball(s*dx*.72,.183,j*.214,.073,.041,.076,aqua,GLOW,8,4);
  }
}
function newt(m){
  m.ball(0,0,0,.17,.124,.373,0x9f3216,BONE,10,6);
  m.ball(0,.036,.273,.215,.159,.216,0xd96b27,BONE,10,6);
  for(let i=0;i<5;i++)m.line([0,.082,.156-i*.102],[0,.279-i*.017,.069-i*.114],.049,fire,GLOW,5,.002);
  for(const s of [-1,1]){
    m.ball(s*.119,.121,.395,.052,.052,.042,ironDark,IRON,7,4);
    m.ball(s*.124,.123,.429,.029,.029,.019,sun,GLOW,6,4);
    for(const j of [-1,1])m.tube([[s*.099,0,.143*j],[s*.29,-.051,.08*j],[s*.251,-.152,.206*j]],[.059,.049,.026],0xc96827,BONE,6);
  }
}
function tail(m){
  m.tube([[0,0,0],[.104,.039,-.373],[.051,.117,-.625],[-.046,.181,-.73]],[.118,.071,.042,.007],[0x9f3216,0xe5771a,fire],BONE,7);
  m.ball(.026,.147,-.646,.049,.085,.068,fire,GLOW,7,4);
}
export function familiarModel(type,mat,part){
  const shape={cage,keyShape,rook:bird,moth,newt}[type];
  if(!shape)return null;
  const root=new T.Group(),body=part(root,mat,'companion-'+type,shape);
  const wings=[];
  if(type==='rook'||type==='moth')for(const s of [-1,1])
    wings.push(part(body,mat,'wing-'+type+s,m=>type==='rook'?birdWing(m,s):mothWing(m,s),s*.082,0,0));
  if(type==='newt')wings.push(part(body,mat,'salamander-tail',tail,0,0,-.242));
  return {type,root,body,wings};
}
export function updateFamiliars(stage,g,t,dt){
  const use=(id,type,p,y)=>{
    const old=stage.puppets.get(id);
    const rig=old&&old.type===type?old:stage.make(id,type);
    rig.visited=true;
    rig.root.position.set(p.x,y,p.z);
    return rig;
  };
  const rescue=!g.duel&&g.trial;
  if(rescue&&['active','ready'].includes(rescue.status)){
    const r=use('cage','cage',rescue,0);
    r.root.rotation.y=.36;
    for(const key of rescue.keys){
      const item=use('rescue-key-'+key.id,'keyShape',key,.881+.1*Math.cos(t*4.321));
      item.root.rotation.set(.13,1.36*t,.47);
    }
  }
  const p=g.hero.pet;
  if(!p)return;
  const crawling=p.type==='newt',flying=p.type==='rook';
  const y=crawling?.201+Math.abs(Math.sin(t*10))*.041:(flying?1.861:1.37)+Math.sin(t*3.171)*.107-p.blink*.99;
  const rig=use('companion',p.type,p,y);
  const a=p.facing-rig.root.rotation.y;
  rig.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*12));
  const beat=Math.sin(t*(flying?8.69:14.52));
  rig.root.scale.setScalar(1+.071*(g.hero.friends[p.type]-1));
  if(crawling)rig.wings[0].rotation.y=beat*.63;
  else for(let i=0;i<2;i++)rig.wings[i].rotation.z=(i?1:-1)*(.26+beat*.819);
}
export function snarePole(m){
  m.line([0,0,-.586],[0,0,1.04],.044,bark,WOOD,8);
  for(const s of [-1,1]){
    m.tube([[0,0,.877],[s*.374,0,1.118],[s*.368,0,1.485],[s*.139,0,1.743]],[.061,.051,.064,.004],[darkGold,brass,gold],BRASS,6);
    for(let j=0;j<=3;j++)m.line([s*.33,0,1.127+j*.09],[-s*.296,0,1.304+j*.092],.009,leather,WOOD,4);
  }
  m.ball(0,0,.928,.068,.068,.085,sun,GLOW,7,4);
}
