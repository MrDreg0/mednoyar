import * as T from 'three';
import {Batch,BRASS,IRON,COAL,STONE} from './mesh.js';
import {brass,darkGold,lead,black,gold} from './palette.js';
import {figure,pose} from './figures.js';
import {maskKeys} from '../game/masks.js';
import {vows} from '../game/catalog.js';
import {TAU} from '../math.js';

// Render the actual articulated combat meshes on a common turntable. One
// small oversampled target serves all five recesses in the existing context.
const hues={
  boar:[1,.31,.091],owl:[.3,.777,1],kite:[.823,.38,1],
  pilgrim:[1,.365,.14],mage:[.271,.626,1],lance:[.195,.872,.791],
  scout:[.68,.87,.302],monk:[1,.68,.187]
};
const planeVertex=`
  varying vec2 st;
  void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}
`;
const glass=`
  uniform vec3 dye;
  uniform float ratio,clock,focus;
  varying vec2 st;
  float line(float n,float width){return 1.-smoothstep(width,width+.005,abs(n));}
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.54,313.17)))*963.15);}
  void main(){
    vec2 p=vec2((st.x-.5)*ratio,st.y-.51);
    float x=abs(p.x);
    // Two-centred stone arch and concentric gilding.
    float arch=length(vec2(x+.149,max(p.y+.035,0.)))-.505;
    float halo=length(vec2(p.x,p.y-.086));
    float cut=1.-smoothstep(-.013,.0,arch);
    vec3 bronze=vec3(.81,.531,.23);
    vec3 c=vec3(.052,.046,.078);
    c+=cut*dye*(.049+.134*focus)*smoothstep(-.42,.15,p.y);
    c+=dye*(.33+.25*focus)*exp(-halo*4.3);
    vec2 k=vec2(p.x,p.y-.086);
    float a=atan(k.y,k.x);
    float ray=pow(abs(cos(a*19.)),14.);
    c+=dye*(.086+.074*focus)*cut*ray*(1.-smoothstep(.181,.392,halo));
    float seam=line(arch,.0021)*.48+line(arch+.015,.0009)*.23+line(arch-.033,.003)*.24;
    seam+=line(halo-.271,.001)*.23+line(halo-.289,.001)*.17;
    seam+=ray*line(halo-.282,.015)*.32;
    c+=bronze*seam*(.73+.45*focus)*smoothstep(-.37,.02,p.y);
    // Soft eddies and embers drift independently in each window.
    for(int j=0;j<2;j++){
      vec2 u=(p+vec2(float(j)*.271,-clock*(.023+.017*float(j))))*vec2(13.,9.);
      vec2 cell=floor(u);
      float id=hash(cell);
      vec2 d=fract(u)-vec2(.5+.23*sin(id*62.+clock),.26+.48*id);
      c+=vec3(1.,.695,.315)*smoothstep(.75,1.,id)*exp(-length(d)*28.)*(.77+.4*sin(clock+id*32.));
    }
    c+=dye*.16*exp(-length(vec2(p.x,p.y+.384)*vec2(4.,21.)));
    c+=.014*(hash(floor(st*vec2(530.,611.)))-.5);
    c*=.48+.52*smoothstep(.0,.13,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    gl_FragColor=vec4(c,1.);
  }
`;
const vertex=`
  attribute vec3 pigment;
  attribute vec4 details;
  uniform float clock;
  varying vec3 n,hue,local,world;
  varying float kind;
  void main(){
    vec3 p=position;
    p.x+=sin(clock*2.14+position.y*5.)*details.z*.047;
    n=normalMatrix*normal;hue=pigment;kind=details.x;
    local=p;world=(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
const portrait=`
  varying vec3 n,hue,local,world;
  varying float kind;
  uniform vec3 dye;
  uniform float focus,ground;
  uniform sampler2D patina;
  void main(){
    vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 key=normalize(vec3(-.72,.81,.75));
    float nv=max(0.,N.z);
    float metal=step(.5,kind)*step(kind,2.5);
    float nl=max(0.,dot(N,key));
    float rim=pow(1.-nv,2.)*(.23+.77*max(N.y,0.));
    float back=max(0.,dot(N,normalize(vec3(.92,.54,-.51))));
    float h=pow(max(dot(N,normalize(key+vec3(0.,0.,1.))),0.),mix(13.,42.,metal));
    vec3 c=hue*(vec3(.38,.39,.52)+vec3(1.03,.94,.76)*nl+back*dye*.79);
    vec3 grain=texture2D(patina,(local.xy+vec2(.437,.778)*local.z)*.42).rgb;
    c*=.847+.18*grain.r+.14*grain.g;
    c*=.91+.09*smoothstep(-.6,.59,N.y);
    c+=h*mix(.094,.558,metal)*vec3(1.,.89,.71)*(.5+grain.g);
    float shade=1.-smoothstep(.01,.67,length(world.xz));
    c*=1.-.82*shade*(1.-smoothstep(.002,.039,world.y-ground));
    c+=rim*mix(vec3(.65,.76,1.),dye,.5)*(.31+.29*focus);
    if(kind>5.5&&kind<7.5)c=hue*(kind<6.5?1.71:1.21)+.069;
    gl_FragColor=vec4(c,1.);
  }
`;
function dais(material){
  const m=new Batch(571);
  m.lathe(0,0,0,[[0,-.163],[.846,-.161],[.828,-.118],[.761,-.109],[.763,-.071],[.804,-.06],[.806,-.027],[.743,0],[0,.001]],
    [black,lead,darkGold,black,brass,lead,brass,0x413849],STONE,32);
  m.hoop(0,.005,0,.669,.013,brass,BRASS,32,4);
  m.hoop(0,.002,0,.482,.008,darkGold,BRASS,32,4);
  for(let j=0;j<24;j++)m.local(0,0,0,j*TAU/24,()=>{
    m.line([0,.005,.595],[0,.005,.652],.011,brass,BRASS,4,.004);
    m.ball(0,-.083,.77,.017,.022,.016,j%3===0?gold:brass,j%3===0?COAL:IRON,6,3);
  });
  return m.mesh(material);
}

export function present(r,time,yaw,selected,close=false){
  pose(r,{x:0,z:0,facing:yaw,portrait:true},time);
  r.head.rotation.y+=.047*Math.sin(time*1.432)-.147*yaw/(1+Math.abs(yaw));
  const hand=r.arms[0],weapon=r.weapon;
  const breath=.033*Math.cos(time*2.69);
  weapon.position.set(0,0,0);
  if(r.gear==='sword'||r.gear==='pike'){
    const pike=r.gear==='pike';
    hand.rotation.set(pike?-.091:-.082,pike?-.093:.039,-.16);
    weapon.rotation.set((pike?-.721:-1.272)-selected*.082+breath,pike?.079:-.211,.081);
    if(pike){
      if(close)weapon.rotation.set(-1.394+breath,.065,.081);
      weapon.position.add(new T.Vector3(0,0,close?.241:.091).applyEuler(weapon.rotation));
      if(close)r.root.position.y=-.51;
    }
    if(r.shield){
      r.arms[1].rotation.set(-.142+breath,-.104,.142);
      r.shield.rotation.y=.196;r.shield.rotation.x=.135;
    }
  }else if(r.gear==='staff'){
    hand.rotation.z=-.237;
    weapon.rotation.x=-1.147+breath;weapon.rotation.y=.16;
  }else{
    hand.rotation.set(-.31,.621,-.036);
    weapon.rotation.set(.27,.342,-.043+breath);
    r.arms[1].rotation.set(-.34,-.725,-.36);
  }
}
export function portraitAngle(vow,t,lift){
  return (vow==='scout'?-.32:vow==='mage'?.19:vow==='lance'?.092:.22)+.081*Math.sin(t*.82)-lift*.23;
}
export function aimPortrait(camera){
  camera.position.set(0,2.455,8);camera.lookAt(0,1.166,0);camera.updateMatrixWorld();
}
export function portraitSpan(r,ratio,equipped){
  if(!equipped)return Math.max(2.89,(r.gear==='crossbow'?2.36:r.gear==='pike'?2.56:2.04)/ratio);
  return Math.max(r.gear==='staff'?3.12:r.gear==='pike'?3.93:2.94,
    (r.gear==='crossbow'?2.95:2.77)/ratio);
}
export class Gallery {
  constructor(patina){
    this.target=new T.WebGLRenderTarget(4,4);
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
    aimPortrait(this.camera);
    this.uniforms={patina,ground:{value:0},clock:{value:0},dye:{value:new T.Vector3()},focus:{value:0},ratio:{value:1}};
    const material=this.material=new T.ShaderMaterial({uniforms:this.uniforms,
      vertexShader:vertex,fragmentShader:portrait,side:T.DoubleSide});
    this.scene=new T.Scene();
    const surface=this.surface=new T.PlaneGeometry(2,2);
    const quad=fragmentShader=>{
      const mat=new T.ShaderMaterial({vertexShader:planeVertex,fragmentShader,
        uniforms:{...this.uniforms,picture:{value:this.target.texture}},depthTest:false,depthWrite:false});
      const mesh=new T.Mesh(surface,mat);mesh.frustumCulled=false;return mesh;
    };
    this.back=quad(glass);
    this.blit=quad('uniform sampler2D picture; varying vec2 st; void main(){gl_FragColor=texture2D(picture,st);}');
    this.plinth=dais(material);this.scene.add(this.plinth);
    this.figures=new Map();
  }
  dispose(){
    for(const o of [this.surface,this.material,this.back.material,this.blit.material,this.target,this.plinth.geometry])o.dispose();
  }
  render(renderer,time,equipped,angle){
    const camera=this.camera,U=this.uniforms,target=this.target;
    const orig=renderer.getViewport(new T.Vector4()),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
    const width=renderer.domElement.width/innerWidth,height=renderer.domElement.height/innerHeight;
    const auto=renderer.autoClear;
    if(equipped)this.angle=angle===.17?.17:(this.angle??angle)+(angle-(this.angle??angle))*.37;
    renderer.info.reset();renderer.autoClear=false;renderer.setRenderTarget(null);
    renderer.setClearColor(0x0f0d15,1);renderer.clear();
    try{
      for(const cell of document.querySelectorAll('[data-portrait]')){
        const vow=cell.dataset.portrait;
        const rect=cell.getBoundingClientRect();
        if(!rect.width||!rect.height||rect.top>innerHeight||rect.bottom<0)continue;
        const x=Math.round(rect.x*width),y=Math.round((innerHeight-rect.bottom)*height);
        const w=Math.ceil(rect.width*width),h=Math.ceil(rect.height*height);
        const ratio=w/h;
        const masked=maskKeys.includes(vow),key=equipped?.key||vow,index=(masked?maskKeys:Object.keys(vows)).indexOf(vow);
        const active=cell.closest('.picked,button:hover')||equipped;
        if(!this.figures.has(key)){
          if(equipped&&this.previousKey)this.figures.delete(this.previousKey);
          if(equipped)this.previousKey=key;
          this.figures.set(key,masked?figure(vow,this.material):figure('hero',this.material,equipped||{vow,gear:vows[vow].gear}));
        }
        const r=this.figures.get(key),t=time+index*1.345;
        r.lift=(r.lift||0)+((active?1:0)-(r.lift||0))*.26;
        const turn=equipped?this.angle:portraitAngle(vow,t,r.lift);
        if(masked){
          pose(r,{x:0,z:0,facing:turn-.094,windup:r.lift*.186},t);
          r.head.rotation.y+=Math.sin(t*.941)*.092;
          if(vow==='boar'){
            r.weapon.rotation.z=.165;
            r.weapon.rotation.x=-.106;
            r.arms[0].rotation.z=-.193;
          }
          if(vow==='owl')r.weapon.rotation.z=.127;
          if(vow==='kite')r.torso.rotation.y+=.176;
        }else present(r,t,turn,r.lift,!!equipped);
        U.ground.value=this.plinth.position.y=r.root.position.y;
        this.scene.add(r.root);
        const span=masked?Math.max(2.94,2.92/ratio):portraitSpan(r,ratio,!!equipped);
        camera.left=-span*ratio*.5;camera.right=-camera.left;
        camera.top=span*.5;camera.bottom=-camera.top;camera.updateProjectionMatrix();
        U.clock.value=t;U.ratio.value=ratio;U.focus.value=r.lift;U.dye.value.fromArray(hues[vow]);
        const res=Math.min(equipped?1210:674,h*2);
        target.setSize(Math.round(ratio*res),res);
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(this.back,camera);
        renderer.render(this.scene,camera);
        r.root.removeFromParent();
        renderer.setRenderTarget(null);renderer.setViewport(x,y,w,h);
        renderer.render(this.blit,camera);
      }
    }finally{
      renderer.setRenderTarget(null);renderer.setViewport(orig);
      renderer.setClearColor(color,alpha);renderer.autoClear=auto;
    }
  }
}
