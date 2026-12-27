import * as T from 'three';
import {Batch,STONE,COAL,IRON,tone} from './mesh.js';
import {DX,DZ,RX,RZ,rng} from '../math.js';

// The view looks across three ridges of the submerged city. Each is a
// separate band of spatial geometry, with its own travel rate and haze.
const wall=0x282d42,roof=0x181e32,edge=0x515970;
function lancet(m,x,y,z,w,h,glow){
  const b=w/2,t=h*.5;
  m.face([[x-b,y-t,z],[x+b,y-t,z],[x+b,y+t*.46,z],[x,y+t,z],[x-b,y+t*.46,z]],glow?0xffa340:0x070e19,glow?COAL:STONE);
  if(w>.126){
    m.box(x,y-.049,z+.009,w*.125,h*.823,.023,roof,IRON);
    m.box(x,y-.117,z+.012,w,h*.059,.029,roof,IRON);
  }
}
function needle(m,x,y,z,r,h){
  m.cyl(x,y,z,r,.14,edge,STONE,7);
  m.cyl(x,y+h*.46,z,r,h,roof,STONE,7,.012);
  m.cyl(x,y+h*1.06,z,.034,h*.31,wall,IRON,5,.001);
}
function tower(m,x,y,z,r,level,shape){
  const b=level===0;
  const height=15+y;
  const main=tone(wall,m.rand.range(.69,1.36));
  // Crown, cornice and long rain-streaked shaft.
  m.cyl(x,y-height*.5,z,r*.94,height,main,STONE,8,r*.92);
  m.cyl(x,y-.119,z,r*1.049,.241,edge,STONE,8);
  const apex=shape===0?r*3.61:shape===1?r*1.79:r*.96;
  needle(m,x,y,z,r*1.07,apex);
  for(let j=0;j<(b?3:5);j++){
    const a=(j-(b?1:2))*Math.PI/4;
    m.local(x,y,z,a,()=>{
      if(!b){
        m.box(0,-4.117,r*.846,.163,8.273,.209,main,STONE);
        m.box(0,.037,r*.912,.223,.36,.217,edge,STONE);
        needle(m,0,.208,r*.871,.184,.927);
      }
      const o=.353*r;
      m.local(0,0,0,Math.PI/8,()=>{
        for(let row=0;row<(b?3:5);row++){
          const py=-.722-row*(b?.692:1.19);
          for(const s of [-1,1]){
            if(b&&s<0)continue;
            lancet(m,s*o*.487,py,.878*r,Math.min(.158,r*.287),b?.356:.716,m.rand()<.22);
          }
          if(!b)m.box(0,py-.418,r*.875,r*.756,.054,.097,edge,STONE);
        }
      });
    });
  }
  if(!b&&shape===0)for(const s of [-1,1]){
    m.box(x+s*r*.619,y-.43,z+.333,.343,3.584,.359,main,STONE);
    needle(m,x+s*r*.619,y+1.36,z+.333,.312,1.789);
  }
}
function aqueduct(m,x,y,z,width,n){
  // Pointed negative spaces between the piers. Faces behind the arch stay
  // empty, so more distant tiers remain visible through the rain.
  const unit=width/n;
  m.local(x,y,z,.141,()=>{
    for(let i=0;i<=n;i++){
      const u=unit*(i-n*.5);
      m.box(u,-6,0,.714,12,.659,wall,STONE);
      m.box(u,-4.99,.35,.301,10.534,.226,edge,STONE);
      m.box(u,.29,0,.427,.721,.521,wall,STONE);
      needle(m,u,.681,0,.234,.876);
      if(i===n)break;
      m.box(u+unit*.5,0,0,unit,.265,.698,wall,STONE);
      for(let j=0;j<9;j++){
        const k=u+unit*((j+.5)/9);
        m.box(k,.172,0,.036,j%2?.326:.471,.045,roof,IRON);
      }
      m.box(u+unit*.5,.273,0,unit,.052,.047,wall,IRON);
      for(const s of [-1,1]){
        const mid=u+unit*.5;
        const below=a=>[mid+s*(.5*unit-.324)*Math.sin(a),-.384-unit*.812*(1-Math.cos(a)+.346*Math.sin(a)),.32];
        for(let j=0;j<7;j++){
          const a=below(j*Math.PI/14),b=below((j+1)*Math.PI/14);
          m.face([a,b,[b[0],-.08,.32],[a[0],-.08,.32]],wall,STONE);
          m.face([a,b,[b[0],b[1],-.32],[a[0],a[1],-.32]],roof,STONE);
          m.line(a,b,.071,edge,STONE,4);
        }
      }
    }
  });
}
export function ridge(layer){
  const m=new Batch(7142+layer*3811);
  const random=m.rand;
  if(layer===0){
    for(let i=-24;i<=24;i++){
      const x=i*1.381+random.range(-.18,.18);
      const center=Math.abs(x+1.21)<1.72;
      const y=random.range(-1.87,-.016)-(center?1.42:0);
      tower(m,x,y,random.range(-3,0),random.range(.346,.677),0,center?2:random.int(0,2));
    }
  }else if(layer===1){
    for(const [x,y,w,id] of [[-21,1.29,1.25,0],[-16,1.2,1.18,0],[-12,-2.9,.98,1],[-9,.28,1.24,0],
      [-6.73,.46,.762,1],[-4.62,.87,.734,0],[-3.67,1.661,.413,0],[.884,.98,.578,0],[3.891,-.147,.755,1],[6.312,.77,1.106,0],[10,-1.843,.88,0],
      [13.29,1.111,1.416,1],[16.64,-.147,1.18,0],[20,1.86,.87,1]]){
      tower(m,x,y,random.range(-2,.812),w,layer,id);
    }
    aqueduct(m,0,-.838,1.45,42,10);
    for(let i=0;i<6;i++)m.local((i-2.5)*4.7,.194+Math.sin(i*83)*.451,-3,.091,()=>{
      const h=i%2?1.163:.638;
      m.box(0,-.914,0,3.42,2.195,1.046,wall,STONE);
      for(const sign of [-1,1]){
        m.face([[-1.812,.141,.677*sign],[1.812,.141,.677*sign],[1.524,h,0],[-1.524,h,0]],roof,STONE);
        m.face([[1.715*sign,.148,-.623],[1.715*sign,.148,.623],[1.533*sign,h,.002]],wall,STONE);
      }
      for(let j=0;j<8;j++)lancet(m,-1.418+j*.412,-.488,.55,.131,.77,m.rand()<.381);
      for(const sign of [-1,1])needle(m,1.526*sign,h,0,.12,.43);
    });
  }else{
    for(const [x,y,w,id] of [[-18,.631,1.56,0],[-12.2,2.25,1.22,0],[-8.6,-1.23,1.41,1],
      [-3.1,-3.77,1.416,0],[3.4,-4.1,1.21,1],[8.22,1.224,1.708,0],[12.4,.53,1.22,1],[17.69,1.67,1.36,0]]){
      tower(m,x,y,-.492,w,layer,id);
    }
    aqueduct(m,.6,-1.75,1.364,41,6);
  }
  return m.geometry();
}

const ridgeVertex=`
  attribute vec3 pigment;
  attribute vec4 details;
  varying vec3 colorStone,N,q;
  varying vec2 screenUv;
  varying float kind;
  void main(){
    colorStone=pigment;N=normal;q=position;kind=details.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    screenUv=gl_Position.xy*.5+.5;
  }
`;
const ridgeFragment=`
  varying vec3 colorStone,N,q;
  varying vec2 screenUv;
  varying float kind;
  uniform vec3 mist;
  uniform float time,dawn,level,thunder;
  uniform sampler2D stone;
  void main(){
    vec3 n=normalize(N);
    vec2 st=q.xy*vec2(.096,.052)+vec2(.004*time,0.);
    float wrack=texture2D(stone,st).b*.72+texture2D(stone,st*1.869-vec2(time*.009,0.)).x*.28;
    float lit=max(0.,dot(n,normalize(vec3(-.875,.41,-.39))));
    float veil=(.493-.202*level)+.21*wrack;
    float cold=smoothstep(.13,8.,-q.y-.6+2.63*wrack);
    vec3 grey=mist*vec3(.512,.674,.882);
    vec3 col=colorStone*(.271+lit*.638+wrack*.102+thunder*.409);
    col=mix(col,grey,veil);
    float cloud=(.39+.64*wrack)*cold;
    col=mix(col,mist*(.79+.37*wrack),cloud);
    float veilLine=texture2D(stone,screenUv*vec2(.71,1.43)+vec2(time*.005,0.)).b;
    float mistBand=1.-smoothstep(.0,.26,abs(screenUv.y-.681+.097*(veilLine-.5)));
    col+=mist*mistBand*(.117+.348*veilLine)*(.89-.282*level);
    col+=thunder*vec3(.061,.132,.227)*(.5+.49*lit);
    if(kind>6.5){
      float key=fract(sin(23.*floor(q.x*3.)+12.*floor(q.y*2.))*38.);
      float on=smoothstep(.08,.46,dawn-.533*key);
      float wick=.59+.24*sin(q.x*7.+q.y*4.+time*1.07)+.078*sin(3.*time+q.x);
      col=mix(col,colorStone*vec3(1.,1.,.91),(.255+.679*on+.16*level+.09*wick)*(1.-.776*cloud));
    }
    gl_FragColor=vec4(col,1.);
  }
`;

export class LowerCity {
  constructor(scene,shared){
    this.strata=Array.from({length:3},(_,i)=>{
      const material=new T.ShaderMaterial({
        uniforms:{...shared,level:{value:i}},side:T.DoubleSide,
        vertexShader:ridgeVertex,fragmentShader:ridgeFragment
      });
      const mesh=new T.Mesh(ridge(i),material);
      mesh.renderOrder=7;
      scene.add(mesh);return mesh;
    });
  }
  update(camera,eye,height,opening,tower=false){
    const x=eye.x*RX+eye.z*RZ,z=eye.x*DX+eye.z*DZ;
    const depth=[96,82,68];
    for(const [i,mesh] of this.strata.entries()){
      const parallax=[.093,.158,.412][i];
      const ridgeHeight=[.254,.116,-.079][i]+(opening?.043:0)-(tower?.195:0);
      mesh.position.set(-x*parallax,height*ridgeHeight-z*.298*parallax,-depth[i]);
      mesh.position.applyQuaternion(camera.quaternion).add(camera.position);
      mesh.quaternion.copy(camera.quaternion);
      mesh.rotateX(.087+.069*i);
    }
  }
}

// The moon and cloud strata occupy only pixels beyond the modeled city.
// Days end with the existing sunrise after each final encounter.
export const nightSky=`
  vec3 nightSky(vec2 uv,vec3 haze,float region,float daylight,float lightning){
    bool tower=region>3.5;
    vec2 a=(uv-vec2(.5,tower?.836:.914))*vec2(pixel.y/pixel.x,1.)+vec2(tower?.069:.107,0.);
    if(tower)a*=.644;
    float d=length(a);
    vec2 cloud=uv*vec2(.406,.717)+vec2(.0059*time,.00041*time);
    float low=texture2D(rock,cloud).b;
    float high=texture2D(rock,cloud*1.616-vec2(.013*time,.21)+.062*low).b;
    float vapour=.577*low+.423*high;
    vec3 icy=vec3(.529,.757,1.);
    if(region>.5&&region<1.5)icy=vec3(.553,1.,.861);
    else if(region>1.5&&region<2.5)icy=vec3(1.,.497,.319);
    vec3 color=haze*mix(1.225,.288,uv.y)*(.415+vapour*1.05);
    color+=icy*exp(-d*10.6)*(.526+.241*high);
    color+=icy*exp(-d*5.6)*.277;
    color+=icy*.054*(1.-smoothstep(.0,.15,abs(uv.y-.712)));
    vec2 moonTex=a*vec2(2.94,3.17)+.324;
    vec3 minerals=texture2D(rock,moonTex).rgb;
    float face=.676+.294*minerals.b+.103*minerals.r+.116*(1.-smoothstep(.019,.047,d));
    float body=1.-smoothstep(.042,.044,d);
    float stratus=smoothstep(.46,.856,vapour);
    vec3 disc=icy*face+vec3(.215,.181,.116);
    color=mix(color,disc,body);
    color=mix(color,haze*(.214+.711*vapour),stratus*.47);
    if(tower){
      vec2 p=uv*vec2(pixel.y/pixel.x,1.)*112.;
      float id=fract(sin(dot(floor(p),vec2(45.27,391.219)))*813.9);
      float star=length(fract(p)-vec2(.42,.56));
      float tail=max(0.,.36-star);
      color=mix(color,vec3(.049,.034,.133)+vec3(.104,.047,.193)*vapour,.55*smoothstep(.063,.171,d));
      if(id>.935)color+=vec3(.659,.814,1.)*(1.-body)*(.691+.211*cos(time*id*4.+id*216.))*(exp(-19.*star)+tail*.347);
      color+=icy*.091*exp(-553.*abs(d-.073));
    }
    float stroke=0.;
    if(lightning>.012){
      // A long, soft discharge behind the far roofs. No screen-wide flash.
      vec2 bolt=vec2(uv.x-.725,uv.y-.739)*vec2(pixel.y/pixel.x,1.);
      float u=bolt.y;
      vec2 w=texture2D(rock,vec2(.02,u*.713)).rb-.5;
      float delta=abs(bolt.x-.317*u-.065*w.y-.017*w.x);
      float fork=abs(bolt.x+.756*u-.196+.012*w.x-.053*w.y);
      float line=exp(-delta*492.)+.19*exp(-delta*64.);
      line+=smoothstep(.014,.132,u)*(1.-smoothstep(.177,.193,u))*exp(-fork*598.);
      stroke=line*smoothstep(.01,.082,u);
      color+=lightning*(stroke*vec3(.76,.89,1.)+vec3(.063,.142,.239)*(.319+high));
    }
    return mix(color,haze*(.88+.391*vapour)+vec3(.18,.122,.04)*exp(-d*3.),daylight);
  }
`;

// Position and phase are deterministic. Visual weather never touches the
// random stream used by layouts, loot rolls or monster decisions.
const dropSeed=rng(41209);
const drops=Array.from({length:1060},()=>({
  x:dropSeed.range(-15,22),z:dropSeed.range(-16,19),phase:dropSeed(),
  speed:dropSeed.range(.81,1.27),scale:dropSeed.range(.331,1.)
}));
export function weather(flakes,room,time,dawn,quality,eye){
  const garden=room.act===1,forge=room.act===2,tower=room.act===4,rain=!garden&&!forge&&!tower;
  const count=(quality?1:.49)*(rain?1060:412);
  const gust=.24+.11*Math.sin(time*.67)+.04*Math.sin(time*1.471);
  const strength=(1.-dawn*.83)*(quality?1:.73);
  for(let i=0;i<count;i++){
    const d=drops[i];
    if(Math.abs(eye.x-d.x)>18||Math.abs(eye.z-d.z)>17)continue;
    const t=(time*d.speed*(rain?.919:.087)+d.phase)%1;
    const s=d.scale;
    if(tower){
      const a=time*d.speed*.62+d.phase*11.37;
      const x=d.x+Math.cos(a)*1.353,z=d.z+Math.sin(a)*1.623;
      const y=7.174*t,fade=Math.min(1,t*5,(1-t)*6)*strength;
      const c=i%4===0?0xffbf66:0xbcddff;
      flakes.spark.add(x,y,z,.058*s+.022,.189*s+.021,c,.48*fade,.317*Math.cos(a));
      if(i%8===0)flakes.halo.add(x,y,z,.53,.58,c,.16*fade);
    }else if(rain){
      const x=d.x+gust*7.71*t,z=d.z-.43*t;
      const y=(1-t)*8.15;
      flakes.spark.add(x,y,z,.019+s*.009,.391+s*.34,0xb3dbff,strength*(.08+.207*s)*Math.min(1,t*9),gust*.871);
      if(t>.964&&x>room.left+.34&&x<room.right-.34&&z>room.back+.4&&z<room.front-.4)
        flakes.spark.add(x,.073,z,.163,.046,0xaad6ff,.36*strength*(1-t)*28,.02);
    }else{
      const a=time*d.speed+35*d.phase;
      const x=d.x+2.34*Math.sin(.59*a)+t*1.71,z=d.z+Math.cos(a*.722);
      const y=(forge?t:1-t)*7.921+.042;
      const fade=Math.min(1,t*9,(1-t)*8)*strength;
      const hue=forge?(i%3?0xff8039:0xffb33a):(i%3?0x82deab:0xffdd83);
      flakes.spark.add(x,y,z,(.076+.086*s)*(.558+.332*Math.cos(5*a)),.13*s+.027,hue,.51*fade,a);
      if(i%9===0)flakes.halo.add(x,y,z,.682,.781,hue,.21*fade);
    }
  }
}
export function stormFlash(time,act){
  if(act===1||act===2)return 0;
  const cycle=(time+3.11)%17.73;
  const peak=cycle<8.2?4.628:14.273;
  const n=Math.max(0,1-Math.abs(cycle-peak)*1.19);
  return n*n*(3-2*n)*(act===3?.897:.796);
}
