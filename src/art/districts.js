// District-specific architecture. Only traversable flush surfaces occur inside
// the fighting ring. Tall works sit on the far side of the existing rail.
import {Batch,tone,tint,WOOD,LEAF,IRON,BRASS,CLOTH,STONE,GLOW,COAL,WATER,MOLTEN} from './mesh.js';
import {brass,copper,darkGold,bark,ironDark,gold,black,ash} from './palette.js';
import {TAU,clamp} from '../math.js';
import {observatory} from './observatory.js';
import {harbor} from './harbor.js';
import {chain} from './carving.js';

function wreath(m,theme,down=true){
  const r=m.rand,n=7;
  const green=theme.leaf;
  for(let j=0;j<n;j++){
    const len=r.range(.59,2.06),x0=r.range(-.16,.16),z0=r.range(-.19,.19),a=r.range(0,TAU);
    const d=r.range(.287,.81),s=down?-1:1;
    const at=f=>[x0+(f*d+.128*Math.sin(f*6+a))*Math.cos(a),s*len*f,z0+(f*d+.109*Math.sin(f*9+a))*Math.sin(a)];
    m.tube([at(0),at(.37),at(.71),at(1)],[.021,.016,.012,.003],tone(green,.65),WOOD,4,false);
    m.sway=.239;
    for(let i=0;i<14;i++){
      const f=i/15,[x,y,z]=at(f),b=i*2.47+a,t=r.range(.093,.249);
      const u=t*Math.cos(b),w=t*Math.sin(b),dy=t*r.range(-1,.47);
      const tip=[x+u,y+dy,z+w],mid=[x+u*.52,y+dy*.57+.036,z+w*.5];
      const c=tone(green,r.range(.74,1.66));
      for(let side of [-1,1])m.face([[x,y,z],[x+u*.37+w*.39*side,y+dy*.37,z+w*.36-u*.39*side],tip,mid],tone(c,side===1?1.16:.86),LEAF);
    }
    if(j%3===1)m.ball(...at(.92),.054,.077,.054,0xc9ae69,COAL,6,3);
    m.sway=0;
  }
}
function hangingLamp(m,x,y,z){
  m.line([x,y+.57,z],[x,y+1.21,z],.017,copper,IRON,4);
  m.lathe(x,y,z,[[0,-.27],[.068,-.138],[.197,-.053],[.209,.027],[.192,.301],[.237,.348],[.126,.458],[.051,.601],[0,.621]],
    [brass,copper,gold,0xffb634,copper,brass,darkGold,brass],BRASS,6);
  m.cyl(x,y+.172,z,.177,.341,0xffc569,GLOW,8);
  for(let j=0;j<6;j++){
    const a=j*TAU/6,px=x+.197*Math.sin(a),pz=z+.197*Math.cos(a);
    m.line([px,y-.036,pz],[px,y+.349,pz],.016,ironDark,IRON,4);
  }
}
function rill(m,room,theme,scene){
  const {left:L,right:R,back:B,front:F}=room;
  m.tag=1;
  for(const [j,bay] of scene.bays.entries()){
    const {x,z,yaw,span}=bay;
    m.local(x,0,z,yaw,()=>{
      for(const s of [-1,1]){
        m.local(s*(span*.5-.68),m.rand.range(1.711,3.22),.422,0,()=>wreath(m,theme));
        m.tube([[s*span*.35,.126,.71],[s*span*.39,1.451,.74],[s*span*.33,2.452,.61],[0,4.849,.552]],
          [.135,.082,.062,.021],0x403c38,WOOD,6);
      }
      if(bay.open){
        const w=(span-1.626)*.5;
        for(let k=0;k<7;k++){
          const left=-w+2*w*k/7,right=left+2*w/7;
          m.face([[left,4.02,-.49],[left,-7.81,-1.02],[right,-7.81,-1.02],[right,4.02,-.49]],tone(0x487e89,.86+m.rand()*.25),WATER);
        }
        m.box(0,3.923,-.429,2*w+.4,.43,.472,theme.trim,STONE,.043,.017);
      }
      if(j%2===1)hangingLamp(m,0,2.204,.657);
    });
    if(j%2===1)scene.lanterns.push({x:x+Math.sin(yaw)*.657,z:z+Math.cos(yaw)*.657,y:2.341});
  }
  for(let j=0;j<14;j++){
    const left=j%3===0;
    const x=left?L-.39:m.rand.range(L,R),z=left?m.rand.range(B,F):F+.398;
    m.local(x,.302,z,0,()=>wreath(m,theme));
  }
  // Rosette of tarnished metal and shallow water at the heart of the garden.
  if(!room.bell)m.local(0,0,0,0,()=>{
    m.cyl(0,.014,0,1.553,.022,0x307478,WATER,40);
    m.cyl(0,.024,0,.359,.02,copper,BRASS,12);
    for(let i=0;i<12;i++)m.local(0,0,0,i*TAU/12,()=>{
      const y=.036;
      m.tube([[0,y,.346],[-.153,y,.735],[0,y,1.33],[.153,y,.735],[0,y,.346]],.023,tone(theme.gilt,1.131),BRASS,4,false);
      m.line([0,y,.401],[0,y,1.027],.019,theme.trim,STONE,5,.003);
    });
    m.hoop(0,.036,0,1.55,.028,theme.gilt,BRASS,47,5);
  });
  m.tag=0;
}
function castings(m,room,theme,scene) {
  m.tag=1;
  for(const [j,bay] of scene.bays.entries()){
    const {x,z,yaw,span}=bay;
    m.local(x,0,z,yaw,()=>{
      if(bay.open){
        const w=Math.max(.417,span*.5-.847);
        m.box(0,-.518,-.63,w*2.292,10.04,.79,tone(theme.wall,.731),STONE);
        m.box(0,1.825,-.08,w*1.53,2.774,.211,0xff650e,MOLTEN);
        m.box(0,3.194,.14,w*1.81,.377,.633,ironDark,IRON,.056);
        for(let k=-3;k<=3;k++){
          const u=k*.242*w;
          m.box(u,1.807,.154,.071,2.792,.104,ironDark,IRON,.01);
          m.box(u,.697,.126,.121,1.148,.148,black,IRON,.015);
        }
        for(const s of [-1,1])m.cyl(s*w,1.883,.064,.126,3.66,copper,BRASS,10);
      }
      if(j%2===1){
        chain(m,[-span*.39,3.821,.737],[-.132,2.74,.761],12,.613,.13);
        chain(m,[span*.39,3.821,.737],[.132,2.74,.761],12,.613,.13);
        m.lathe(0,2.036,.751,[[.212,0],[.14,.239],[.151,.371],[.074,.467],[.046,.791],[0,.81]], [copper,brass,darkGold,ironDark,brass],BRASS,9);
      }
    });
  }
  m.tag=0;
  // Riveted smelting channels are part of the pavement, flush with the stone.
  for(const sign of [-1,1]){
    for(let i=0;i<2;i++){
      const a=sign*Math.PI*.5+i*.61*sign;
      const len=i===0?(room.right-room.radius-1.58):2.76;
      if(len<.5)continue;
      m.local(0,0,0,a,()=>{
        const z=room.radius+len*.5;
        m.box(0,.013,z,.481,.016,len,black,IRON);
        m.box(0,.024,z,.306,.011,len,0xf5550c,MOLTEN);
        for(const s of [-1,1])m.box(s*.212,.021,z,.104,.028,len,darkGold,BRASS,.006);
        const n=Math.ceil(len/.229);
        for(let j=0;j<n;j++){
          const t=z+len*((j+.5)/n-.5);
          m.box(0,.032,t,.451,.019,.115,tone(ironDark,.963+m.rand()*.229),IRON,.004);
          if(j%2===0)for(const s of [-1,1])m.cyl(s*.184,.042,t,.027,.031,brass,BRASS,5,.026);
        }
      });
    }
  }
  if(!room.bell){
    m.cyl(0,.01,0,1.416,.029,0xca430f,MOLTEN,38);
    for(let i=0;i<3;i++)m.hoop(0,.035,0,.383+i*.519,.042,copper,BRASS,36,6);
    m.cyl(0,.019,0,.364,.045,ironDark,IRON,16);
    for(let i=0;i<16;i++)m.local(0,0,0,i*TAU/16,()=>{
      m.box(0,.032,.841,.117,.034,1.146,black,IRON,.009);
      m.box(0,.042,1.437,.213,.029,.21,darkGold,BRASS,.007);
    });
  }
}
export function districtWorks(m,room,theme,scene){
  if(room.act===4)observatory(m,room,theme,scene);
  if(room.act===3)harbor(m,room,theme,scene);
  if(room.act===1)rill(m,room,theme,scene);
  if(room.act===2)castings(m,room,theme,scene);
}
