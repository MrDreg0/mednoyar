// The river district. Its water, ships and window tracery are scene geometry,
// with a separate animated model for the little escorted ferry.
import * as T from 'three';
import {STONE,BRASS,IRON,CLOTH,WOOD,GLOW,WATER,COAL,tone} from './mesh.js';
import {brass,bark,black,ironDark,leather,gold,darkGold} from './palette.js';
import {TAU} from '../math.js';
import {chain} from './carving.js';

const shell=0x99c3cc,gunmetal=0x24324b,indigo=0x292041,oil=0xff9c39,pearl=0x9aeaff;

function oilLamp(m,on=true){
  m.lathe(0,0,0,[[0,-.247],[.191,-.157],[.192,-.094],[.143,-.073],[.175,.224],[.214,.239],[.177,.314],[.066,.421],[0,.468]],[darkGold,brass,gold,black,brass,gold,gunmetal,brass],BRASS,7);
  m.cyl(0,.068,0,.176,.304,on?oil:0x2c6179,on?GLOW:IRON,7,.192);
  for(let i=0;i<7;i++){
    const x=Math.cos(i*TAU/7),z=Math.sin(i*TAU/7);
    m.line([.164*x,-.114,.164*z],[.202*x,.252,.202*z],.016,gunmetal,IRON,5);
  }
  m.hoop(0,.487,0,.064,.018,brass,BRASS,8,5,true);
}
export function capstan(m){
  m.cyl(0,.094,0,.686,.188,gunmetal,IRON,10);
  m.lathe(0,0,0,[[.582,.187],[.444,.329],[.326,.408],[.369,.776],[.489,.859],[.392,1.117],[0,1.142]],[bark,darkGold,gunmetal,brass,bark,gold],WOOD,10);
  for(let j=0;j<5;j++)m.hoop(0,.381+j*.097,0,.386,.049,0xc28b56,WOOD,12);
  for(let j=0;j<3;j++)m.local(0,.974,0,j*Math.PI/3,()=>{
    m.cyl(0,.116,0,.082,.073,brass,BRASS,7);
    m.line([-.841,0,0],[.841,0,0],.052,0x7f5135,WOOD,7);
    for(const s of [-1,1])m.line([s*.718,0,0],[s*.85,0,0],.066,gold,BRASS,7);
  });
}
export function lighthouse(m,theme){
  m.lathe(0,0,0,[[.833,0],[.762,.216],[.683,.27],[.617,.48],[.583,.538],[.453,1.716],[.602,1.852],[.58,2.012],[0,2.012]],
    [theme.wall,theme.trim,gunmetal,brass,0x536278,theme.trim,darkGold,black],STONE,8);
  m.hoop(0,.558,0,.59,.041,brass,BRASS,8);
  m.hoop(0,1.83,0,.642,.052,brass,BRASS,8);
  m.cyl(0,2.364,0,.406,.706,0xffb04a,GLOW,8);
  m.cyl(0,2.724,0,.707,.135,brass,BRASS,8,.65);
  m.lathe(0,2.78,0,[[.731,0],[.468,.159],[.214,.472],[.086,.93],[0,1.145]],[gunmetal,0x335c65,0x468994,gold],BRASS,8);
  for(let i=0;i<8;i++)m.local(0,0,0,i*TAU/8,()=>{
    m.line([0,1.863,.539],[0,2.735,.517],.036,ironDark,IRON,6);
    m.line([0,2.782,.69],[0,3.468,.129],.021,brass,BRASS);
    m.box(0,1.067,.511,.126,.473,.089,deepColor(i),i%2?IRON:COAL,.021);
    m.cyl(0,2.011,.814,.041,.487,brass,BRASS,6);
  });
  m.hoop(0,2.183,0,.815,.031,brass,BRASS,8);
  m.ball(0,3.742,0,.131,.141,.131,gold,BRASS);
  function deepColor(i){return i%2?black:0xeb6033;}
}
function ship(m,big=false){
  const planks=big?0x422a24:0x522f33;
  const w=big?1.025:.427,len=big?3.769:1.274,top=big?.82:.423;
  const side=(u,f,s)=>{
    const q=Math.sin(Math.PI*u);
    return [s*w*(.022+.978*q**.712)*(.396+.604*f),f*top+top*.431*(1-q)**2,(u-.5)*2*len*(.88+.12*f)];
  };
  for(const sign of [-1,1]){
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const left=i/12,right=(i+1)/12;
      m.face([side(left,j/4,sign),side(left,(j+1)/4,sign),side(right,(j+1)/4,sign),side(right,j/4,sign)],
        j===3?brass:tone(planks,.81+.26*j),j===3?BRASS:WOOD);
    }
    m.tube(Array.from({length:13},(_,i)=>side(i/12,1,sign)),big?.071:.037,gold,BRASS,6);
    for(let i=0;i<6;i++){
      const u=.12+.152*i;
      m.line(side(u,.12,sign),side(u,1,sign),big?.045:.021,gunmetal,IRON,5);
    }
    for(const j of [-1,1]){
      m.line([0,.047,j*len*.883],[0,top*1.719,j*len*1.036],big?.105:.056,brass,BRASS,6,.034);
    }
  }
  for(let i=1;i<8;i++){
    const u=i/8;
    m.box(0,top*.707,(u-.5)*len*1.744,w*1.628*Math.sin(Math.PI*u)**.711,.052,len*.197,0x724838,WOOD,.009);
  }
  m.line([0,top*.265,len*.53],[0,top+.984,len*.53],.036,gunmetal,IRON,7);
  m.local(0,top+.921,len*.53,0,()=>oilLamp(m));
  if(!big){
    m.box(0,.428,0,.779,.076,.225,brass,BRASS,.013);
    m.tube([[0,.517,-1.219],[0,.963,-1.358],[0,1.17,-1.014],[0,1.12,-.897]],[.066,.075,.042,.019],brass,BRASS,6);
    return;
  }
  m.cyl(0,3.344,0,.095,6.413,bark,WOOD,7,.046);
  m.line([-2.29,5.612,0],[2.29,5.612,0],.067,leather,WOOD,7);
  for(const z of [-len,len])m.line([0,6.249,0],[0,top*1.31,z],.018,leather,WOOD,5);
  const sail=(x,y)=>[x*(1.692+y*.497),1.922+y*3.602,.041+.736*(1-x*x)*Math.sin(Math.PI*y)];
  for(let i=0;i<10;i++)for(let j=0;j<6;j++){
    const x=i*.2-1,y=j/6;
    const last=i===0||i===9;
    m.sway=.441;
    m.face([sail(x,y),sail(x+.2,y),sail(x+.2,y+1/6),sail(x,y+1/6)],last?0xb66c43:i%2?0x5c3448:0x7f3650,CLOTH);
  }
  m.sway=0;
}

function windowRose(m,span){
  const r=Math.min(1.495,(span-1.331)*.447);
  m.hoop(0,0,0,r+.107,.072,gunmetal,IRON,20,5,true);
  m.hoop(0,0,.031,r,.047,brass,BRASS,20,5,true);
  m.hoop(0,0,.024,r*.318,.039,gold,BRASS,14,5,true);
  const v=(a,k,z=.006)=>[Math.sin(a)*k*r,Math.cos(a)*k*r,z];
  for(let i=0;i<12;i++){
    const a=i*TAU/12,b=(i+.5)*TAU/12,c=(i+1)*TAU/12;
    const color=[0x425d9e,0x56869a,0x9a4869][i%3];
    m.face([v(a,.323),v(b,.897),v(c,.323),v(b,.26)],color,COAL);
    m.face([v(a,.35),v(b-.144,.948),v(a-.092,.94)],0x226a7a,COAL);
    m.tube([v(a,.318,.023),v(b,.913,.023),v(c,.318,.023)],.022,darkGold,BRASS,4);
    m.line(v(a,.328,.026),v(a,.97,.026),.017,brass,BRASS,5);
    m.ball(...v(a,.947,.066),.056,.059,.041,oil,GLOW,6,4);
    m.face([v(a,0),v(a,.297),v(c,.291)],i%2?0x9b693e:0xd78849,COAL);
  }
  m.ball(0,0,0,.128,.132,.138,oil,GLOW,7,5);
}
export function harbor(m,room,theme,scene){
  const {left:L,right:R,front:F,back:B}=room;
  m.face([[-40,-3.241,-40],[-40,-3.241,40],[40,-3.241,40],[40,-3.241,-40]],0x263f6d,WATER);
  m.tag=1;
  for(const [j,bay] of scene.bays.entries()){
    const {x,z,yaw,span}=bay;
    m.local(x,0,z,yaw,()=>{
      if(j%2===0){
        m.local(0,2.556,.564,0,()=>windowRose(m,span));
      }else{
        const w=Math.max(.65,span*.318);
        m.line([-w,3.749,.462],[w,3.749,.462],.052,brass,BRASS,7);
        for(const k of [-1,0,1]){
          const y=k?2.869:2.226;
          m.line([w*k*.633,3.76,.484],[w*k*.633,y+.47,.484],.02,brass,BRASS,5);
          m.local(w*k*.633,y,.484,0,()=>oilLamp(m));
        }
        if(bay.open){
          m.face([[-w,.461,-.384],[-w,-3.37,-.99],[w,-3.37,-.99],[w,.461,-.384]],0x438eaf,WATER);
        }
      }
    });
  }
  m.tag=0;
  // Signal towers trace the two half-submerged viaducts behind the quay.
  // Even from the receding end camera the line of lamps is visible.
  for(const [x,z,yaw] of [[R+7,0,Math.PI*.5],[0,B-9,0]]){
    m.local(x,-3,z,yaw,()=>{
      for(let i=-3;i<=3;i++){
        const u=i*5.3;
        m.cyl(u,.08,0,.737,.429,gunmetal,STONE,8,.542);
        m.cyl(u,1.28,0,.62,.243,brass,BRASS,8,.5);
        m.cyl(u,1.626,0,.36,.538,i%2?oil:pearl,GLOW,8);
        m.cyl(u,2.021,0,.591,.404,gunmetal,BRASS,8,.123);
        m.cyl(u,2.354,0,.069,.433,gold,BRASS,6,.016);
        for(let j=0;j<4;j++){
          const a=TAU*j*.25;
          m.cyl(u+.428*Math.sin(a),1.628,.428*Math.cos(a),.043,.64,black,IRON,5);
        }
        if(i<3)m.tube([[u,1.3,0],[u+1.385,.75,0],[u+2.65,.575,0],[u+3.915,.75,0],[u+5.3,1.3,0]],.041,brass,BRASS,5);
      }
    });
  }
  // Submerged piers, timber fenders and a pair of moored sailing barges.
  for(let j=0;j<4;j++){
    const x=L+1.146+(R-L-2.292)*j/3;
    const a=[x,-1.799,F+1.165],b=[x+1.077,-1.1,F+1.165];
    for(const p of [a,b]){
      m.cyl(p[0],-2.397,p[2],.194,3.634,bark,WOOD,8,.173);
      for(let k=0;k<2;k++)m.hoop(p[0],-.773-k*.136,p[2],.181,.03,brass,BRASS,9);
    }
    chain(m,a,b,9,.407,.096);
    m.local(x,-.262,F+1.165,0,()=>oilLamp(m));
    scene.lanterns.push({x,y:-.129,z:F+1.165});
  }
  for(const [x,z,a] of [[L-5.754,-.5,-.176],[3.869,F+7.34,1.401]]){
    m.local(x,-3.341,z,a,()=>ship(m,true));
  }
  if(room.goal==='ferry'){
    // Recessed channels meet the ferry's actual curved route.
    const span=R-L-8.08;
    const path=(v,s)=>[L+4.04+span*v,.027,room.reflection*1.658*Math.sin(TAU*v)+s];
    for(let i=0;i<44;i++){
      const u=i/44,v=(i+1)/44,w=1.396;
      m.face([path(u,-w),path(u,w),path(v,w),path(v,-w)],0x326686,WATER);
      for(const s of [-w,w])m.line(path(u,s),path(v,s),.024,brass,BRASS,5);
    }
  }
}
export function harborModel(type,mat,part){
  const root=new T.Group();
  const body=part(root,mat,'quay-'+type,m=>{
    if(type==='skiff')ship(m);
    else{
      m.lathe(0,0,0,[[.289,0],[.264,.17],[.111,.239],[.066,.668],[.192,.759],[0,.821]],[gunmetal,gold,brass,gunmetal,brass],BRASS,8);
      m.local(0,1.073,0,0,()=>oilLamp(m,type==='litLamp'));
      m.hoop(0,1.089,0,.498,.019,brass,BRASS,16,5,true);
    }
  });
  const oars=[];
  if(type==='skiff')for(const s of [-1,1]){
    oars.push(part(root,mat,'oar'+s,m=>{
      m.line([-.156*s,0,0],[s*.974,0,0],.029,bark,WOOD,6);
      m.box(s*.955,0,0,.442,.074,.14,gold,BRASS,.018);
    },.373*s,.411,-.223));
  }
  return {type,root,body,oars};
}
export function animateQuay(stage,g,t){
  if(!g.tide)return;
  const use=(id,type,p,yaw)=>{
    const old=stage.puppets.get(id);
    const rig=old?.type===type?old:stage.make(id,type);
    rig.visited=true;
    rig.root.position.set(p.x,.016,p.z);rig.root.rotation.y=yaw;
    return rig;
  };
  const row=(key,b,a)=>{
    const k=use(key,'skiff',b,a);
    k.root.position.y=.053+.037*Math.sin(t*2.618);
    k.root.rotation.x=.049*Math.cos(t*1.689);
    k.root.rotation.z=.068*Math.sin(t*2.61);
    k.oars.forEach((o,i)=>{
      const s=i?1:-1;
      o.rotation.set(0,s*(.12+.534*Math.sin(t*3.316)),s*(-.282+.182*Math.cos(t*3.316)));
    });
  };
  const b=g.tide.boat;
  if(b)row('ferry',b,b.a);
  for(const q of g.tide.convoy)row('escort'+q.id,q,q.id===1?1.196:-1.935);
  for(const [i,p] of g.tide.lanterns.entries())use('pier'+i,p.charge===1?'litLamp':'darkLamp',p,-.648);
  const c=g.boss?.cast;
  if(c?.skiff)row('escort'+c.skiff,c,c.skiff===1?1.196:-1.935);
  else if(c?.surge)use('haven','litLamp',c,-.648);
}
