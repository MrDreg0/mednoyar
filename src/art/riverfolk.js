import * as T from 'three';
import {BRASS,IRON,BONE,CLOTH,WOOD,GLOW,tone} from './mesh.js';
import {black,leather,brass,gold,darkGold,ironDark,bone,bark} from './palette.js';
import {TAU} from '../math.js';

const salt=0xb8dcd8,deep=0x202239,azure=0x75edff,carmine=0x8e2750;
export const maritime={
  pilot:{metal:0x376376,edge:0xe4b36f,cloth:0x461b38,skin:0x725146,eye:azure},
  boatman:{metal:0x367183,edge:0xe2a957,cloth:0x633456,skin:0x86aebd,eye:0xff954a},
  mourner:{metal:0x699baa,edge:0xffcb80,cloth:0x3e3970,skin:0xd9babc,eye:0x85eaff}
};

export function seaHead(m,p,type){
  if(type==='pilot'){
    // Riveted salvage helmet, with a barred luminous porthole.
    m.lathe(0,0,0,[[.32,-.247],[.366,-.186],[.29,-.13],[.336,.015],[.296,.195],[.184,.319],[.091,.337],[0,.336]],
      [darkGold,p.edge,0x623c26,0xaf6538,brass,p.edge,darkGold],BRASS,14);
    m.hoop(0,-.123,0,.307,.018,brass,BRASS,16);
    m.hoop(0,.193,0,.295,.027,gold,BRASS,16);
    m.ball(0,.033,.286,.208,.211,.059,0x142133,IRON,12,6);
    m.ball(0,.034,.325,.172,.171,.041,azure,GLOW,10,6);
    m.hoop(0,.033,.348,.191,.032,p.edge,BRASS,16,6,true);
    for(let i=-1;i<=1;i++)m.line([.081*i,-.127,.36],[.081*i,.19,.36],.013,ironDark,IRON,5);
    for(const s of [-1,1]){
      m.line([s*.24,.034,0],[s*.384,.034,0],.133,p.edge,BRASS,9,.092);
      m.tube([[s*.371,.042,-.022],[s*.404,-.142,-.079],[s*.337,-.257,-.23],[s*.17,-.337,-.229]],.049,black,IRON,7);
      for(let i=0;i<5;i++){
        const a=i*1.257;
        m.ball(s*.385,.032+.064*Math.sin(a),.061*Math.cos(a),.023,.018,.018,gold,BRASS,5,3);
      }
    }
    m.hoop(0,.408,0,.087,.022,gold,BRASS,10,5,true);
  }else if(type==='boatman'){
    m.lathe(0,.192,-.019,[[.451,-.076],[.467,-.048],[.234,.052],[.167,.136],[0,.232]],[p.cloth,0x683a2a,p.edge,bark],WOOD,12);
    m.hoop(0,.151,-.019,.442,.014,brass,BRASS,14);
    m.hoop(0,.248,-.019,.243,.021,carmine,CLOTH,14);
    for(const s of [-1,1])m.tube([[s*.376,.15,.091],[s*.211,-.119,.172],[s*.067,-.211,.171]],.012,p.edge,CLOTH,5);
  }else{
    m.hoop(0,.102,-.114,.513,.026,p.edge,BRASS,21,6,true);
    m.hoop(0,.102,-.114,.46,.009,azure,GLOW,21,5,true);
    for(let i=0;i<11;i++){
      const a=(i-5)*.369,x=Math.sin(a),y=Math.cos(a);
      m.line([.51*x,.102+.51*y,-.115],[.66*x,.102+.66*y,-.115],.027,p.edge,BRASS,5,.005);
      m.ball(.615*x,.102+.615*y,-.115,.024,.024,.026,azure,GLOW,6,3);
    }
    m.sway=.83;
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*(.223+j*.044);
      m.tube([[x,.11,-.072],[x*1.46,-.25,.012],[x*1.63,-.64,-.232],[x*2.032,-1.04-j*.12,-.43]],[.053,.086,.065,.004],j===1?salt:0x377998,CLOTH,6);
    }
    m.sway=0;
  }
}
export function shipsWheel(m){
  m.hoop(0,0,0,.81,.058,brass,BRASS,28,7,true);
  m.hoop(0,0,.014,.724,.026,darkGold,BRASS,28,5,true);
  m.hoop(0,0,.018,.787,.014,azure,GLOW,28,5,true);
  for(let i=0;i<12;i++){
    const a=i*TAU/12,point=r=>[r*Math.sin(a),r*Math.cos(a),0];
    m.line(point(.093),point(.986),.038,brass,BRASS,7,.03);
    m.line(point(.852),point(.979),.066,bark,WOOD,7,.037);
    m.ball(...point(1.013),.056,.056,.056,gold,BRASS,6,4);
    if(!(i%2))m.ball(...point(.786),.046,.046,.082,azure,GLOW,6,4);
  }
  m.line([0,0,-.096],[0,0,.111],.148,brass,BRASS,10);
}
export function riverWeapon(m,p,type){
  if(type==='boatman'){
    m.line([0,0,-.881],[0,0,1.548],.045,bark,WOOD,8);
    m.line([0,0,1.395],[0,0,1.86],.078,p.edge,BRASS,7,.006);
    m.tube([[0,0,1.405],[-.26,.05,1.274],[-.312,.046,.991],[-.194,.021,.868]],[.066,.052,.037,.003],salt,IRON,7);
    for(let i=0;i<5;i++)m.line([0,0,-.548+i*.096],[0,0,-.502+i*.096],.058,brass,BRASS,6);
  }else if(type==='pilot'){
    m.line([0,-.667,0],[0,1.12,0],.071,ironDark,IRON,9,.086);
    m.hoop(0,1.258,0,.143,.038,gold,BRASS,12,6,true);
    m.box(0,.765,0,.751,.143,.14,brass,BRASS,.023);
    m.line([0,.105,0],[0,.43,0],.095,leather,WOOD,7);
    for(const s of [-1,1]){
      m.tube([[0,-.738,0],[s*.394,-.623,0],[s*.662,-.337,0],[s*.716,-.042,0]],[.139,.09,.105,.011],[brass,p.metal,gold],BRASS,6);
      m.line([s*.664,-.336,0],[s*.492,-.195,0],.075,p.edge,BRASS,5,.003);
      m.ball(s*.322,.774,0,.075,.075,.085,azure,GLOW,7,4);
    }
    m.ball(0,-.661,.121,.106,.106,.064,azure,GLOW,8,5);
  }else{
    m.line([0,-.681,0],[0,.473,0],.039,p.edge,BRASS,8);
    m.hoop(0,.663,0,.237,.029,p.edge,BRASS,12,6,true);
    m.lathe(0,.568,0,[[0,-.099],[.17,-.083],[.174,-.042],[.097,.051],[.088,.156],[0,.207]],[darkGold,gold,brass,p.metal,azure],BRASS,8);
    m.ball(0,.502,0,.066,.083,.058,azure,GLOW,6,4);
  }
}

export function lamprey(mat,part){
  const root=new T.Group(),body=new T.Group();root.add(body);
  part(body,mat,'jaw',m=>{
    m.ball(0,0,0,.311,.268,.388,0x455175,BONE,11,7);
    m.ball(0,-.037,.301,.238,.228,.071,deep,BONE,10,6);
    m.hoop(0,-.034,.342,.224,.048,carmine,BONE,13,5,true);
    for(let i=0;i<12;i++){
      const a=TAU*i/12,x=Math.cos(a),y=Math.sin(a);
      m.line([x*.202,y*.196-.027,.355],[x*.114,y*.119-.027,.433],.037,bone,BONE,5,.005);
    }
    for(const s of [-1,1]){
      m.ball(.221*s,.091,.226,.081,.066,.065,black,IRON,7,4);
      m.ball(.242*s,.116,.259,.039,.042,.041,0xff9a38,GLOW,6,4);
      m.tube([[s*.222,0,0],[s*.382,.106,-.127],[s*.554,.169,-.329]],[.112,.077,.007],0x4e98a7,CLOTH,6);
    }
  });
  let parent=body;
  const joints=[];
  for(let i=0;i<5;i++){
    const r=.218-i*.035;
    parent=part(parent,mat,'eel'+i,m=>{
      m.ball(0,0,-.087,r,r,.23,tone(0x738baf,1-i*.13),BONE,8,5);
      m.line([0,r*.66,.015],[0,r+.22,-.192],.075,i%2?azure:0x498a9b,i%2?GLOW:CLOTH,5,.002);
      if(i===4){
        for(const s of [-1,1])m.line([0,0,-.109],[0,s*.242,-.567],.112,0x4a8199,CLOTH,5,.003);
      }
    },0,0,i===0?-.286:-.224);
    joints.push(parent);
  }
  return {root,body,joints,type:'lamprey',eel:true};
}
export function poseEel(r,f,t){
  const s=t*(5.17+3.3*f.speed),jump=Math.sin(f.slash*Math.PI);
  r.body.position.set(0,.553+.124*Math.sin(s)+.301*jump,.287*jump);
  r.body.rotation.set(-.53*f.windup+.11*Math.sin(s),.114*Math.cos(s),.19*Math.sin(s*.47));
  r.joints.forEach((bone,i)=>bone.rotation.set(.157*Math.cos(s-.76*i),.423*Math.sin(s-.818*i),0));
}
