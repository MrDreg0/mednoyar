import {TAU,clamp} from '../math.js';
import {IRON,BRASS,STONE,GLOW,COAL,tone} from './mesh.js';
import {gold,brass,black,copper,silver,ironDark,darkGold} from './palette.js';
import {pillar} from './masonry.js';
import {horologe} from './clockwork.js';

const cobalt=0x303964,quartz=0xbbdcff,arc=0x7ca6ff,blue=0x8099bc;
function candle(m,h){
  m.cyl(0,h,0,.164,.258,ironDark,IRON,7);
  m.cyl(0,h+.19,0,.196,.171,brass,BRASS,7,.276);
  m.ball(0,h+.317,0,.146,.142,.146,0xffb14a,COAL,8,5);
  m.line([0,h+.276,0],[0,h+.692,-.058],.127,0xffc258,GLOW,6,.004);
}
function steeple(m,w,h,theme){
  m.cyl(0,h*.5,0,w,h,theme.wall,STONE,8,w*.83);
  for(const [y,r,d,c] of [[.07,1.12,.211,theme.trim],[.127,1.03,.061,brass],
      [.44,1,.117,theme.trim],[.88,1,.146,brass],[.963,1.069,.263,theme.trim]]){
    m.cyl(0,h*y,0,w*r,d,c,c===brass?BRASS:STONE,8);
  }
  for(let i=0;i<8;i++)m.local(0,0,0,(i+.5)*TAU/8,()=>{
    const y=h*.672,z=w*.852;
    m.box(0,y,z,w*.411,h*.238,.062,black,IRON,.033);
    for(const s of [-1,1]){
      const x=w*s*.073;
      m.face([[x-w*.045,y-.1*h,z+.034],[x+w*.045,y-.1*h,z+.034],[x+.045*w,y+.07*h,z+.034],
        [x,y+.119*h,z+.034],[x-.045*w,y+.07*h,z+.034]],i%2?0xffab36:arc,COAL);
      m.line([x,y+.133*h,z+.062],[s*w*.222,y+.041*h,z+.055],w*.023,brass,BRASS,4);
    }
    m.cyl(w*.357,h*.641,w*.898,.094*w,h*.714,theme.trim,STONE,6,.064*w);
    m.cyl(w*.357,h*1.091,w*.898,.13*w,h*.352,cobalt,IRON,6,.006);
  });
  m.lathe(0,h,0,[[1.032*w,0],[1.173*w,.151],[.835*w,.334],[.483*w,w*1.386],
    [.395*w,w*1.557],[.071*w,w*3.336],[0,w*3.718]],[darkGold,brass,cobalt,brass,cobalt,brass],IRON,8);
  for(let i=0;i<8;i++)m.local(0,h,0,i*TAU/8,()=>{
    m.tube([[0,.171,w*1.178],[0,.328,w*.863],[0,w*1.424,w*.491],[0,w*3.33,w*.084]],
      [.025,.029,.023,.005],brass,BRASS,4);
  });
  m.ball(0,h+w*3.46,0,.081,.108,.081,quartz,GLOW,7,4);
}
const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
function roman(m,n){
  const word=numerals[n],width=word.length===4?.186:.242;
  for(let j=0;j<word.length;j++){
    const x=(j-(word.length-1)*.5)*width,letter=word[j];
    for(const s of [-1,1]){
      const w=letter==='I'?0:s*width*.395;
      if(!w&&s>0)break;
      m.line([x+(letter==='V'?0:-w),.041,-.292],[x+w,.042,.292],.032,0xeda95b,BRASS,5,.024);
    }
    m.box(x,.04,.302,width*.884,.031,.051,0xfec27d,BRASS);
    m.box(x,.04,-.294,width*.884,.031,.041,brass,BRASS);
  }
}
function dial(m,r,wide){
  m.cyl(0,.035,0,.51,.035,cobalt,IRON,24);
  m.hoop(0,.068,0,.498,.043,gold,BRASS,28,5);
  m.cyl(0,.124,0,.26,.156,brass,BRASS,12,.186);
  m.ball(0,.193,0,.128,.112,.128,quartz,GLOW,9,5);
  for(const [d,w,col] of [[r-.667,.025,copper],[r-.495,.033,gold],[r+.497,.038,gold],[r+.801,.021,brass]]){
    m.hoop(0,.036,0,d,w,col,BRASS,96,4);
  }
  for(let j=0;j<60;j++)m.local(0,0,0,Math.PI-j*TAU/60,()=>{
    const major=j%5===0;
    m.box(0,.061,r+.681,major?.084:.035,.027,major?.336:.169,major?quartz:gold,major?COAL:BRASS);
    if(major){
      m.local(0,.016,r,0,()=>roman(m,j/5));
      if(wide){
        for(let s of [-1,1]){
          m.line([0,.035,r-.641],[s*.162,.035,r-.907],.021,brass,BRASS,4);
          m.line([s*.162,.035,r-.907],[0,.035,r-1.28],.02,gold,BRASS,4);
        }
      }
    }
  });
}
function inlay(m,points){
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],u=i===2?.114:.065;
    m.cyl(x,.037,z,u*1.525,.036,brass,BRASS,7);
    m.ball(x,.058,z,u,u*.557,u,quartz,COAL,6,4);
    if(i)m.line([points[i-1][0],.036,points[i-1][1]],[x,.036,z],.018,blue,IRON,4);
  }
}
export function observatory(m,room,theme,stage){
  // Stars are inlaid in the paving. Only the instruments on collision
  // plinths extend above the actors' ankles.
  const wide=room.goal==='boss'||room.goal==='hands';
  if(wide)dial(m,room.goal==='boss'?6.237:5.439,true);
  else for(let s of [-1,1])m.local(0,0,0,s===1?0:Math.PI,()=>{
    inlay(m,[[3.2,-3],[4.58,-1.65],[5.32,.793],[7.739,1.952],[7.492,3.482],[5.133,4.52]]);
    inlay(m,[[5.32,.793],[4.228,1.861],[4.997,2.711],[3.16,3.671]]);
    m.hoop(5.32,.046,.793,.418,.028,brass,BRASS,20,5);
  });
  m.tag=1;
  for(const f of room.features)if(f.type==='orrery'||f.type==='spire'){
    m.local(f.x,0,f.z,f.yaw,()=>{
      if(f.type==='spire'){
        steeple(m,.595,1.879,theme);
      }else{
        pillar(m,0,0,0,1.573,1.117,theme.wall,2);
        m.lathe(0,1.548,0,[[.774,-.04],[.822,.102],[.633,.209],[.567,.263],[0,.263]],
          [darkGold,gold,brass,black],BRASS,12);
        for(let i=0;i<4;i++)m.local(0,0,0,i*TAU/4,()=>{
          m.tube([[0,1.72,.576],[0,1.931,.89],[0,2.318,1.039],[0,2.876,1.091]],
            [.068,.051,.032,.011],brass,BRASS,6);
          m.ball(0,2.875,1.088,.055,.065,.055,gold,BRASS,6,4);
        });
        m.ball(0,2.814,0,.281,.281,.281,0xffb32c,GLOW,12,7);
        m.hoop(0,2.814,0,.404,.022,ivory,BRASS,18,4);
      }
    });
    if(f.type==='orrery')stage.lamps.push({x:f.x,z:f.z,y:2.614,size:1.467,color:0xff9529});
  }
  // Belfries below the bridge have their own shafts and escapement gears.
  for(let side of [-1,1]){
    const x=side*(room.right-2.92);
    m.local(x,-8.19,room.back-3.33,0,()=>steeple(m,1.71,8.1,theme));
    m.local(x-side*2.613,-4.312,room.back-3.387,0,()=>{
      pillar(m,0,0,0,4.67,.791,theme.wall,1);
      candle(m,.427);
    });
    m.local(room.left-1.04,-6.61,side*4.71,0,()=>{
      m.cyl(0,0,0,.586,11.934,ironDark,IRON,10);
      for(const y of [2.13,3.493,5.938])m.cyl(0,y,0,.724,.22,brass,BRASS,12);
    });
  }
  m.tag=0;
}
const ivory=0xf5e6bd;
function arm(m,short){
  const end=short?6.789:10.172,edge=short?silver:gold;
  m.local(0,short?.114:.181,0,short?Math.PI:0,()=>{
    const outline=[[0,-.918],[.161,-.682],[.086,.303],[.122,end*.63],[.294,end*.729],
      [.159,end*.788],[0,end],[-.159,end*.788],[-.294,end*.729],[-.121,end*.63],[-.079,.272],[-.165,-.688]];
    m.slab(outline,0,.039,edge,.008,BRASS,0,true);
    for(const s of [-1,1])m.tube([[0,.052,.34],[s*.041,.052,end*.62],[s*.208,.052,end*.73],
      [s*.072,.051,end*.782],[0,.043,end*.94]],[.024,.016,.019,.013,.004],short?arc:0xffb454,COAL,4);
    m.ball(0,.067,end*.731,.07,.052,.167,short?arc:0xffbe5b,GLOW,7,4);
  });
}
export function movingWorks(stage,add){
  const {room}=stage;
  stage.rotors=[];
  const rotor=(x,y,z,code,shape,speed=0,tilt=0)=>{
    const mesh=add(m=>{m.tag=1;shape(m);},3965+stage.rotors.length*31);
    mesh.position.set(x,y,z);mesh.rotation.order='YXZ';
    stage.rotors.push({mesh,code,speed,tilt});
    return mesh;
  };
  for(const f of room.features)if(f.type==='orrery'){
    for(let j=0;j<3;j++)rotor(f.x,2.812,f.z,'sphere',m=>{
      const r=.586+j*.173;
      m.hoop(0,0,0,r,.027,j===2?gold:brass,BRASS,26,5);
      m.ball(0,0,r,.084,.084,.084,j%2?quartz:gold,j?COAL:BRASS,10,6);
      if(j===2)for(let k=0;k<12;k++)m.local(0,0,0,k*TAU/12,()=>m.box(0,0,r,.086,.087,.073,silver,IRON));
    },(j+1)*.614*(j===1?-1:1),j*.932+.427);
  }
  for(let s of [-1,1]){
    const mesh=rotor(room.left-1.04,-.758,s*4.71,'axle',m=>horologe(m,2.09,36,brass,false),s*.218);
    mesh.rotation.x=Math.PI*.5;
  }
  const high=room.goal==='boss'||room.goal==='hands';
  const span=Math.max(2.717,room.right*.247);
  if(high){
    rotor(0,0,0,'minute',m=>arm(m,false));
    rotor(0,0,0,'hour',m=>arm(m,true));
  }
  for(let i=-1;i<=1;i++){
    const r=span*(i===0?1:.681);
    const mesh=rotor(i*span*1.839,i?-.217:.492,room.back-1.463,'gear',m=>horologe(m,r,i?24:36,
      i?copper:gold,i===0),i?-.207:.138);
    mesh.rotation.y=-.193;
  }
}
// Each seal frees a shadow from the dial. Its brass swift takes flight.
// The procession belongs to the epilogue only and never enters the enemy list.
export function procession(saved,time){
  return [0,1].map(i=>{
    const freed=i<saved,t=Math.max(0,time-.32-.78*i);
    const a=(freed?-.697:-.376)*t+Math.PI*i+.861;
    const radius=freed?5.636+.587*Math.sin(1.39*t):4.836;
    const lift=clamp(t/1.674);
    const y=freed?(.94+Math.sin(t*1.935)*.513)*lift:0;
    const f=clamp(t/.746);
    const scale=f*f*(3-2*f)*(freed?1.194:.953);
    const x=radius*Math.sin(a),z=radius*Math.cos(a);
    const bank=freed?.49+.174*Math.sin(t*1.39):0;
    return {id:'shade'+i,freed,x,z,y,scale,facing:a-Math.PI/2,step:t*6.445,speed:freed?.844:.71,bank};
  });
}
// In the fight both hands follow the actual danger lanes. On victory the
// movement winds forward to six o'clock plus the minutes you brought home.
// The short hand's mesh already faces the opposite direction.
export function wakeHands(turn,saved,t){
  const f=clamp(t/3.813),ease=f*f*(3-2*f);
  const clock=Math.max(0,t-3.813),tick=clamp((clock%1-.8)*5);
  const since=Math.floor(clock)+tick*tick*(3-2*tick);
  const wind=steps=>{
    const gap=((turn-Math.PI+saved*TAU/steps)%TAU+TAU)%TAU;
    return turn-ease*(gap+(gap<1.66?TAU:0))-since*TAU/steps;
  };
  return {minute:wind(60),hour:wind(720)};
}
export function turnWheels(stage,g,time,elapsed=0){
  if(!stage.rotors)return;
  const {turn,saved}=g.sky;
  const sunrise=g.clear&&g.room.goal==='boss'?wakeHands(turn,saved,elapsed):null;
  for(const {mesh,code,speed,tilt} of stage.rotors){
    if(code==='sphere'){
      mesh.rotation.y=time*speed;mesh.rotation.x=tilt;mesh.rotation.z=time*.317;
    }else if(code==='minute'||code==='hour'){
      mesh.visible=!!sunrise||code==='minute'||g.wave===2||g.boss?.phase===2;
      mesh.rotation.y=sunrise?.[code]??turn;
    }else mesh.rotation.z=(sunrise?turn+.68*elapsed:g.room.goal==='hands'||g.room.goal==='boss'?turn:time*.64)*speed;
  }
}
