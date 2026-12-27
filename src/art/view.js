import * as T from 'three';
import {LowerCity,nightSky,weather,stormFlash} from './nightfall.js';
import {Batch,v} from './mesh.js';
import {themes} from './palette.js';
import {makeBell} from './carving.js';
import {belfry,pavement,buildWalls,skyline} from './masonry.js';
import {uniforms,metalAndStone,N_LIGHTS,DYNAMIC} from './material.js';
import {relics} from './garden.js';
import {features} from './landmarks.js';
import {movingWorks} from './observatory.js';
import {districtWorks} from './districts.js';
import {Embers,rgb} from './particles.js';
import {DX,DZ,RX,RZ,TILT,UP,clamp,dist,mix} from '../math.js';

function makePost(target,mask,shared) {
  const scene=new T.Scene();
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{hero:{value:mask.texture},outline:{value:mask.depthTexture},box:{value:new T.Vector4(-1,-1,1,1)},tex:{value:target.texture},depths:{value:target.depthTexture},pixel:{value:new T.Vector2()},factor:{value:1},pain:{value:0},sky:shared.mist,time:shared.time,rock:shared.stone,region:shared.region,dawn:shared.dawn,thunder:shared.thunder,night:shared.night},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=vec4(position,1.);}`,
    fragmentShader:`
    varying vec2 p;
    uniform sampler2D tex,depths,rock,hero,outline;
    uniform vec4 box;
    uniform float time;
    uniform vec2 pixel;
    uniform vec3 sky;
    uniform float factor,pain,region,dawn,thunder,night;
    ${nightSky}
    float grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.0058388))));}
    void main(){
      vec3 col=texture2D(tex,p).rgb;
      // Use the luma gradient to filter along high-contrast contours. Flat
      // texels and low-contrast mineral grain keep their native sharpness.
      vec3 lum=vec3(.31,.58,.11);
      vec2 delta=pixel*.82;
      float nw=dot(texture2D(tex,p+delta*vec2(-1.,1.)).rgb,lum);
      float ne=dot(texture2D(tex,p+delta).rgb,lum);
      float sw=dot(texture2D(tex,p-delta).rgb,lum);
      float se=dot(texture2D(tex,p+delta*vec2(1.,-1.)).rgb,lum);
      float hi=max(max(nw,ne),max(sw,se));
      float lo=min(min(nw,ne),min(sw,se));
      vec2 grad=vec2(nw+ne-sw-se,ne+se-nw-sw);
      float contrast=hi-lo;
      if(contrast>max(.074,hi*.18)){
        vec2 along=clamp(grad/(min(abs(grad.x),abs(grad.y))+.054),vec2(-4.),vec2(4.))*pixel*.31;
        vec3 aa=.5*(texture2D(tex,p+along).rgb+texture2D(tex,p-along).rgb);
        float k=smoothstep(.07,.24,contrast);
        col=mix(col,aa,k*.51);
      }
      float d=texture2D(depths,p).x;
      float rand=grain(gl_FragCoord.xy);
      if(d>.9999){
        col=nightSky(p,sky,region,dawn,thunder);
      }
      float occlude=0.;
      vec3 light=vec3(0.);
      vec2 dir=vec2(cos(rand*6.28),sin(rand*6.28));
      for(int i=0;i<10;i++){
        float a=float(i);
        float rad=(1.+a*a*.175)*factor;
        vec2 o=dir*rad*pixel;
        float delta=(d-texture2D(depths,p+o).x)*120.;
        occlude+=smoothstep(.01+.029*rad,.044+.05*rad,delta)*(1.-smoothstep(.18,1.45,delta));
        vec3 c=texture2D(tex,p+o).rgb;
        light+=c*smoothstep(.67,1.,max(c.g,c.r));
        dir=mat2(-.737,.676,-.676,-.737)*dir;
      }
      col*=1.-.038*occlude;
      col+=light*(.016+night*.009);
      // A small second orthographic pass contains only the player, with
      // identical near/far planes. Reveal just the parts behind a nearer mesh.
      vec2 h=(p-box.xy)/box.zw+.5;
      if(min(h.x,h.y)>.009&&max(h.x,h.y)<.991){
        float hd=texture2D(outline,h).x;
        float blocked=smoothstep(.035,.21,(hd-d)*120.);
        if(hd<.999&&blocked>.001){
          vec2 dx=vec2(.0061,0.);
          float nb=max(max(texture2D(outline,h+dx).x,texture2D(outline,h-dx).x),
                       max(texture2D(outline,h+dx.yx).x,texture2D(outline,h-dx.yx).x));
          vec3 back=texture2D(hero,h).rgb;
          vec3 lit=back*vec3(.93,.91,.93)+vec3(.17,.093,.016);
          lit=mix(lit,vec3(1.,.83,.45),smoothstep(.992,.999,nb));
          col=mix(col,lit,blocked*.76);
        }
      }
      vec2 uv=p-.5;
      float edge=dot(uv,uv);
      col*=1.00-.712*edge;
      col=(col-.26)*1.043+.26;
      col+=vec3(.013,.01,.021);
      col+=vec3(.55,.015,.0)*pain*edge*2.;
      col+=(rand-.5)*.021;
      gl_FragColor=vec4(col,1.);
    }`
  }));
  // This plane is already in clip space. Its world-space bounds sit at the
  // origin, which can be outside the moving camera at the edge of a bridge.
  screen.frustumCulled=false;
  scene.add(screen);
  return {scene,uniforms:screen.material.uniforms};
}

const forward=v(DX*UP,TILT,DZ*UP);
const dispose=g=>{g.traverse(m=>{if(m.isMesh)m.geometry.dispose()});g.removeFromParent();};

export class View {
  constructor(canvas){
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
    renderer.info.autoReset=false;
    const cam=this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,120.1);
    this.target=new T.WebGLRenderTarget(4,4,{depthTexture:new T.DepthTexture(4,4)});
    const u=this.u=uniforms();
    this.mask=new T.WebGLRenderTarget(320,320,{depthTexture:new T.DepthTexture(320,320)});
    this.heroCam=new T.OrthographicCamera();
    this.post=makePost(this.target,this.mask,u);
    this.shadeTarget=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)});
    this.depthMaterial=new T.MeshDepthMaterial({side:T.DoubleSide});
    this.lightCam=new T.OrthographicCamera(-17,17,17,-17,1,76);
    u.shadow.value=this.shadeTarget.depthTexture;
    u.viewDir.value.copy(forward);
    this.material=metalAndStone(u);
    this.scene=new T.Scene();
    this.world=new T.Group();
    this.scene.add(this.world);
    this.city=new LowerCity(this.scene,u);
    this.flakes=new Embers(this.scene);
    this.focus=v(.948,.747,2.68);
    this.zoom=1;
    this.quality=1;
    this.resize();
  }
  resize() {
    const w=this.w=Math.max(1,window.innerWidth),h=this.h=Math.max(1,window.innerHeight);
    const ratio=Math.min(devicePixelRatio,this.quality===1?1.55:1,Math.sqrt((this.quality===1?1820000:920000)/(w*h)));
    const width=Math.max(1,Math.floor(w*ratio)),height=Math.max(1,Math.floor(h*ratio));
    this.renderer.setSize(width,height,false);
    this.target.setSize(width,height);
    this.post.uniforms.pixel.value.set(1/width,1/height);
    this.post.uniforms.factor.value=height/830;
    this.updateCamera();
  }
  updateCamera(){
    const cam=this.camera;
    this.height=Math.max(12.64,19.71*this.h/this.w)/this.zoom;
    this.width=this.height*this.w/this.h;
    cam.left=-this.width/2;cam.right=this.width/2;
    cam.top=this.height/2;cam.bottom=-this.height/2;
    this.tilt=TILT-.186*(this.prologue||0);this.elevation=Math.sqrt(1-this.tilt*this.tilt);
    this.u.viewDir.value.set(DX*this.elevation,this.tilt,DZ*this.elevation);
    cam.position.copy(this.focus).addScaledVector(this.u.viewDir.value,43);
    cam.lookAt(this.focus);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    this.ppm=this.w/this.width;
  }
  project(x,z,y=0) {
    const u=x-this.focus.x,j=z-this.focus.z;
    return {x:this.w*.5+(u*RX+j*RZ)*this.ppm,y:this.h*.5+((u*DX+j*DZ)*this.tilt-(y-this.focus.y)*this.elevation)*this.ppm};
  }
  ground(sx,sy) {
    const u=(sx-this.w*.5)/this.ppm,j=((sy-this.h*.5)/this.ppm-this.focus.y*this.elevation)/this.tilt;
    return {x:this.focus.x+u*RX+j*DX,z:this.focus.z+u*RZ+j*DZ};
  }
  build(room){
    if(this.stage)dispose(this.stage.group);
    const group=new T.Group(),theme=themes[room.act],mat=this.material;
    const stage=this.stage={room,group,theme,lamps:[],runes:[],shadows:[],bays:[],lanterns:[]};
    this.world.add(group);
    const add=(fn,seed=0)=>{
      const m=new Batch(room.seed+seed);
      fn(m,room,theme,stage);
      const mesh=m.mesh(mat);
      group.add(mesh);
      return mesh;
    };
    add(pavement);
    add(buildWalls,48);
    add(skyline,73);
    add(relics,294);
    add(features,1063);
    if(room.act)add(districtWorks,1459);
    if(room.act===4)movingWorks(stage,add);
    if(room.bell) {
      const {x,z,yaw}=room.bell;
      add(m=>belfry(m,x,z,yaw,theme,stage),72);
      Object.assign(stage,makeBell(mat));
      stage.bell.position.set(x,4.294,z);
      stage.bell.rotation.order='YXZ';stage.bell.rotation.y=yaw;
      group.add(stage.bell);
    }
    this.lightGrid(stage.lamps);
    this.scene.background=rgb(theme.void);
    this.u.sky.value.set(...theme.sky);
    this.u.mist.value.set(...theme.mist);
    this.u.region.value=room.act;
    const cam=this.lightCam;
    cam.position.copy(this.u.lightDir.value).multiplyScalar(38);
    cam.position.x+=room.centre.x;cam.position.z+=room.centre.z;
    cam.lookAt(room.centre.x,0,room.centre.z);
    cam.updateMatrixWorld();cam.updateProjectionMatrix();
    this.u.lightVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    this.cast();
  }
  cast(){
    const r=this.renderer;
    this.scene.overrideMaterial=this.depthMaterial;
    const hidden=this.scene.children.filter(m=>m!==this.world&&m.visible);
    for(const obj of hidden)obj.visible=false;
    for(const b of this.flakes.list)b.mesh.visible=false;
    r.setRenderTarget(this.shadeTarget);
    r.render(this.scene,this.lightCam);
    r.setRenderTarget(null);
    this.scene.overrideMaterial=null;
    for(const obj of hidden)obj.visible=true;
    for(const b of this.flakes.list)b.mesh.visible=true;
  }
  point(index,x,y,z,radius,color,strength) {
    if(index>=N_LIGHTS)return index;
    const l=this.u.lamp.value[index];
    l.set(x,y,z,1/(radius*radius));
    const pow=this.u.power.value[index];
    pow.set((color>>16&255)/255,(color>>8&255)/255,(color&255)/255).multiplyScalar(strength);
    return index+1;
  }
  lightGrid(lamps){
    const grid=this.u.grid.value,data=grid.image.data;
    data.fill(255);
    const near=[];
    // The fixture positions never change. Build this table only on entry.
    for(let i=0;i<64*64;i++){
      const x=i%64-31.5,z=(i>>6)-31.5;near.length=0;
      for(let j=0;j<lamps.length&&j+DYNAMIC<N_LIGHTS;j++){
        const l=lamps[j],d2=(l.x-x)**2+(l.z-z)**2;
        if(d2<48.43)near.push({id:j+DYNAMIC,d:d2/l.size});
      }
      near.sort((a,b)=>a.d-b.d);
      for(let k=0;k<4&&k<near.length;k++)data[i*4+k]=near[k].id;
    }
    grid.needsUpdate=true;
  }
  lights(time,fx=[]){
    let i=0;
    const stage=this.stage;
    if(stage.room.bell){
      const b=stage.room.bell;
      i=this.point(i,b.x-1.42,2.07,b.z+2.6,6.81,0xff9d50,1.913);
      i=this.point(i,b.x+2.08,2.01,b.z+.68,5.64,0xff9e56,1.06);
    }
    for(const p of fx.slice(0,DYNAMIC-i))i=this.point(i,p.x,p.y,p.z,p.r,p.color,p.intensity);
    while(i<DYNAMIC)this.u.lamp.value[i++].w=0;
    for(const l of stage.lamps){
      if(i>=N_LIGHTS)break;
      const a=1+.071*Math.sin(6.3*time+l.x*4)+.061*Math.sin(time*11+l.z);
      i=this.point(i,l.x,l.y+.345,l.z,6.15,l.color,a*l.size*4.28);
    }
    while(i<N_LIGHTS)this.u.lamp.value[i++].w=0;
  }
  renderHero(h,enabled){
    const box=this.post.uniforms.box.value;
    if(!enabled){box.set(-1,-1,1,1);return;}
    const p=this.project(h.x,h.z,.97),half=2.98;
    const u=(p.x-this.w*.5)/this.ppm,v=(this.h*.5-p.y)/this.ppm;
    const cam=this.heroCam;
    cam.copy(this.camera);
    cam.layers.set(1);
    cam.left=u-half;cam.right=u+half;
    cam.top=v+half;cam.bottom=v-half;
    cam.updateProjectionMatrix();
    box.set(p.x/this.w,1-p.y/this.h,2*half/this.width,2*half/this.height);
    this.renderer.setRenderTarget(this.mask);
    this.renderer.render(this.scene,cam);
  }
  render(time,{gaze={x:-2.78,z:5.23},pulse=0,bell=0,fx=[],pain=0,decorate,fade=1}={}){
    const r=this.renderer,stage=this.stage;
    const dawn=this.u.dawn.value,act=stage.room.act;
    this.u.time.value=time;
    this.u.night.value=(this.settings?.bright ? .23 : 1)*(1-dawn);
    this.u.rain.value=this.settings?.weather?1:0;
    this.u.thunder.value=this.settings?.weather&&this.settings.shake?stormFlash(time,act)*(1-dawn):0;
    this.u.pulse.value=pulse;
    this.u.gaze.value.set(gaze.x,.98,gaze.z);
    this.u.fade.value=fade;
    if(stage.bell){
      stage.bell.rotation.x=bell;
      stage.tongue.rotation.x=-1.5*bell;
    }
    this.updateCamera();
    this.city.update(this.camera,this.focus,this.height,stage.room.opening,act===4);
    this.lights(time,fx);
    this.flakes.begin(stage,time,1+pulse);
    if(decorate)decorate(this.flakes);
    if(this.settings?.weather)weather(this.flakes,stage.room,time,dawn,this.quality,this.focus);
    this.flakes.end();
    this.post.uniforms.pain.value=pain;
    r.info.reset();
    this.renderHero(gaze,fade>.52);
    r.setRenderTarget(this.target);
    r.render(this.scene,this.camera);
    r.setRenderTarget(null);
    r.render(this.post.scene,this.camera);
  }
}
