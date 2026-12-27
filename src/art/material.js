import * as T from 'three';
import {rng,clamp} from '../math.js';

// Tileable strata at four scales. Shared by masonry, pitted metal and fabric.
function minerals() {
  const n=512, count=n*n, random=rng(78590);
  const octave=size=>{
    const s=Array.from({length:size*size},()=>random()*2-1),a=new Float32Array(count);
    for(let y=0;y<n;y++){
      const v=y*size/n,j=v|0,j2=(j+1)%size;
      let b=v-j;b=b*b*(3-2*b);
      for(let x=0;x<n;x++){
        const u=x*size/n,i=u|0,i2=(i+1)%size;
        let f=u-i; f=f*f*(3-2*f);
        a[y*n+x]=(1-b)*(s[j*size+i]*(1-f)+s[j*size+i2]*f)+b*(s[j2*size+i]*(1-f)+s[j2*size+i2]*f);
      }
    }
    return a;
  };
  const [o1,o2,o3,o4,o5,o6,o7]=[4,9,19,41,85,171,383].map(octave);
  const b=new Uint8Array(count*4);
  for(let i=0;i<count;i++){
    const grit=.38*o3[i]+.4*o4[i]+.36*o5[i]+.29*o6[i]+.32*o7[i];
    const vein=Math.abs(o1[i]+.56*o2[i]+.15*o3[i]+.08*o4[i]+.04*o5[i]);
    const wisp=clamp((.024-vein)*55)*clamp((o3[i]+o4[i]+.3)*1.3);
    b[4*i]=255*clamp(.5+.65*grit-.4*wisp);
    b[4*i+1]=255*clamp(.5+o6[i]*.5+o7[i]*.5);
    b[4*i+2]=255*clamp(.5+o2[i]*.41+o3[i]*.28+o1[i]*.33);
    b[4*i+3]=255*clamp(.5+.3*(o5[i]-o6[i]+o7[i])-.42*wisp);
  }
  const m=new T.DataTexture(b,n,n);
  m.wrapS=m.wrapT=T.RepeatWrapping;
  m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;
  m.needsUpdate=true;
  return m;
}
export const N_LIGHTS=32, DYNAMIC=5;
export function uniforms() {
  return {
    night:{value:1},rain:{value:1},thunder:{value:0},
    grid:{value:new T.DataTexture(new Uint8Array(64*64*4),64,64)},
    stone:{value:minerals()}, time:{value:0}, gaze:{value:new T.Vector3()},
    sky:{value:new T.Vector3(.47,.54,.73)}, mist:{value:new T.Vector3(.23,.32,.45)},
    lamp:{value:Array.from({length:N_LIGHTS},()=>new T.Vector4())},
    power:{value:Array.from({length:N_LIGHTS},()=>new T.Vector3())},
    shadow:{value:null}, lightVP:{value:new T.Matrix4()},
    lightDir:{value:new T.Vector3(.38,.8,-.5).normalize()},
    viewDir:{value:new T.Vector3()}, region:{value:0}, pulse:{value:0},
    flood:{value:0},dawn:{value:0},fade:{value:0}, feedback:{value:new T.Vector4(0,0,0,0)}
  };
}
const vertexShader=`
  attribute vec3 pigment;
  attribute vec4 details;
  uniform float time;
  varying vec3 vWorld, vNormal, vPigment, vLocal;
  varying vec4 vMeta;
  void main(){
    vec3 p=position;
    vec4 w=modelMatrix*vec4(p,1.);
    if(details.z>0.){
      float k=sin(time*2.6+w.y*2.+w.x*1.5);
      w.z+=details.z*(.045*k+.035*sin(w.x*5.2-w.y*3.+time*3.));
      w.x+=.055*details.z*sin(w.y*1.3+time*2.1);
    }
    vLocal=p;
    vWorld=w.xyz;
    vPigment=pigment;
    vNormal=normalize(mat3(modelMatrix)*normal);
    vMeta=details;
    gl_Position=projectionMatrix*viewMatrix*w;
  }
`;
const fragmentShader=`
  varying vec3 vWorld,vNormal,vPigment,vLocal;
  varying vec4 vMeta;
  uniform sampler2D stone,shadow,grid;
  uniform mat4 lightVP;
  uniform vec3 lightDir,viewDir,sky,mist,gaze;
  uniform vec4 lamp[${N_LIGHTS}];
  uniform vec3 power[${N_LIGHTS}];
  uniform vec4 feedback;
  uniform float time,region,pulse,fade,dawn,flood,night,rain,thunder;
  float sat(float a){return clamp(a,0.,1.);}
  float hash(vec2 p){ return fract(52.982*fract(dot(p,vec2(.06711,.0058388)))); }
  float sun(vec3 n){
    vec4 proj=lightVP*vec4(vWorld+n*.024,1.);
    vec3 st=proj.xyz*.5+.5;
    if(max(abs(st.x-.5),abs(st.y-.5))>.498)return .48;
    float d=st.z-.00042;
    vec2 o=vec2(.00062,.00032);
    float s=step(d,texture2D(shadow,st.xy+o).r)+step(d,texture2D(shadow,st.xy-o).r)
          +step(d,texture2D(shadow,st.xy+vec2(-o.y,o.x)).r)+step(d,texture2D(shadow,st.xy+vec2(o.y,-o.x)).r);
    return .25*s;
  }
  void main(){
    float k=vMeta.x;
    vec3 p=vWorld;
    vec3 n=normalize(vNormal);
    // A soft cutaway preserves the silhouette and attack tells behind pillars.
    if(vMeta.w>.5 && fade>0. && p.y>.08){
      vec3 toView=p-gaze;
      float depth=dot(toView,viewDir);
      float radius=length(toView-depth*viewDir);
      float f=smoothstep(.18,1.2,depth)*fade;
      if(vMeta.w>1.5)f*=.72;
      if(hash(gl_FragCoord.xy)<f*(1.-smoothstep(.94,1.58,radius)))discard;
    }
    bool metal=(k>.5&&k<2.5);
    bool masonry=k<.5;
    bool hot=k>5.5&&k<7.5;
    bool brocade=k>2.5&&k<3.5;
    bool moving=vMeta.w<-.5;
    float rim=vMeta.y;
    vec3 col=vPigment;
    vec3 scale=abs(n); scale*=scale; scale*=scale;
    scale/=dot(scale,vec3(1.));
    vec3 t=(moving?vLocal:p)*(metal?.68:.332);
    vec4 tex=texture2D(stone,t.xz)*scale.y+texture2D(stone,t.zy)*scale.x+texture2D(stone,t.xy)*scale.z;
    float coarse=tex.b-.5;
    float grain=tex.r-.5;
    float sand=tex.g-.5;
    float dirty=tex.a-.5;
    float depth=0.,foam=0.,streak=0.,wet=0.;
    if(masonry){
      col+=vec3(.048,.017,-.018)*coarse;
      col*=1.+.365*grain+.184*coarse+.281*dirty;
      col+=.012*smoothstep(.22,.46,sand);
      col*=1.+rim*(.22+grain*.66);
      n=normalize(n+vec3(sand,grain,dirty)*.21);
      if(region<.5&&p.y<.072&&p.y>-.06&&n.y>.83){
        // Individual flags collect shallow rainwater. Fine reflected light
        // breaks on each tile, leaving the joints and ability tells dry.
        vec2 ripple=texture2D(stone,vec2(.193,.291)*p.xz+time*vec2(.033,-.079)).rg;
        wet=night*smoothstep(-.146,.259,coarse+.349*grain-.241*dirty);
        n=normalize(n+vec3(ripple.x-.5,0.,ripple.y-.5)*.163*wet*rain);
        col*=mix(vec3(1.),vec3(.697,.814,.94),wet*.716);
      }
      if(region>2.5&&region<3.5&&p.y<.06&&n.y>.83){
        // Wet paving in the lower city, interrupted by joints and chipped edges.
        float ripple=texture2D(stone,p.xz*vec2(.418,.281)+time*vec2(-.037,.114)).b;
        n=normalize(n+vec3(.067,.0,.124)*(ripple-.5));
        col=mix(col,col*vec3(.746,.844,.952),smoothstep(-.2,.14,coarse+.216*dirty));
        // The final pier is fordable. Wave fronts spread from the channel
        // while the Pilot calls the flood, then leave the outer stones dry.
        if(flood>0.&&p.y>-.18){
          vec2 st=p.xz*vec2(.29,.123);
          vec2 sw=texture2D(stone,st+vec2(-time*.099,time*.146)).rb-.5;
          vec2 run=texture2D(stone,st*vec2(.87,2.1)+sw*.082+vec2(.069*time,.221*time)).bg-.5;
          float drift=.49*sw.y+.36*run.x+.152*sin(.91*p.x+.816*time);
          float line=abs(p.z+sin(.76*p.x+.27*time)*.238)-flood+drift;
          depth=1.-smoothstep(-.836,.169,line);
          foam=(1.-smoothstep(.012,.205,abs(line+.437)))*smoothstep(-.118,.236,sw.x+run.x);
          streak=pow(sat(.5+.5*sin(4.14*p.z+2.52*p.x+9.*sw.x+5.*run.y+1.143*time)),7.);
          col=mix(col,vec3(.108,.313,.412)*(.969+.44*run.x+.283*sw.y),depth*.923);
          vec3 rippled=normalize(vec3(.33*run.x+.166*sw.y,1.,.485*run.y+.36*sw.x));
          n=normalize(mix(n,rippled,depth*.962));
        }
      }
      if(region>.5&&region<1.5){
        float moss=smoothstep(.212,.486,coarse+.223*grain);
        col=mix(col,col*vec3(.601,.93,.616),moss*.973);
      }
    }else if(metal){
      n=normalize(n+vec3(sand,grain,dirty)*.13);
      col*=1.+.31*grain+.24*coarse+.19*dirty;
      if(k>1.5)col=mix(col,col*vec3(.38,.78,.92),(1.-smoothstep(-.48,-.17,coarse+grain*.59))*.57);
    }else{
      col*=1.+.18*coarse+.25*grain+.13*sand;
    }
    float worldLight=sun(n);
    float hemi=sat(n.y*.5+.5);
    vec3 skyLight=sky*(.49+.54*hemi);
    vec3 moon=vec3(.245,.248,.29)*max(dot(n,lightDir),0.)*(.21+.79*worldLight);
    vec3 bounce=vec3(.064,.053,.053)*sat(dot(n,viewDir));
    float dark=night*(moving?.32:metal?.56:1.);
    float bank=region>1.5&&region<2.5?1.:0.;
    vec3 ambient=mix(vec3(.376,.514,.717),vec3(.571,.532,.691),bank);
    skyLight*=mix(vec3(1.),ambient,dark);
    if(masonry)skyLight*=mix(1.,.87,dark);
    moon*=mix(vec3(1.),vec3(.398,.642,1.04),dark);
    moon+=thunder*vec3(.089,.176,.28)*(.23+.77*hemi)*worldLight;
    bounce*=1.-dark*.412;
    float sm=metal?1.:.07;
    vec3 highlights=vec3(0.);
    float fac=sat(dot(n,viewDir));
    if(metal) {
      vec3 ref=reflect(-viewDir,n);
      float env=pow(max(0.,1.-abs(ref.y-.05)),6.)*.211 + (ref.y>.65?.101:.0);
      env+=pow(max(0.,1.-abs(ref.x+.42)),10.)*.29;
      highlights+=(col*vec3(1.,.99,.96)+vec3(.045,.05,.09))*env;
      highlights+=vec3(.431,.46,.57)*pow(sat(dot(n,normalize(lightDir+viewDir))),35.)*worldLight;
      highlights+=vec3(.125,.144,.212)*pow(1.-fac,3.);
    }
    if(wet>0.)highlights+=wet*vec3(.041,.093,.152)*(.44+.56*worldLight)*(.493+coarse);
    vec3 irradiance=skyLight+moon+bounce;
    // Look up the four closest static lights per square metre, together
    // with the dynamic player, spell, boss and bell sources.
    ivec4 ids=ivec4(texture2D(grid,p.xz/64.+.5)*255.+.5);
    for(int j=0;j<${DYNAMIC+4};j++){
      int i=j<${DYNAMIC}?j:ids[max(j-${DYNAMIC},0)];
      if(i>=${N_LIGHTS})continue;
      if(lamp[i].w<=0.)continue;
      vec3 delta=lamp[i].xyz-p;
      float d2=dot(delta,delta);
      float cover=sat(1.-d2*lamp[i].w);
      if(cover<=0.)continue;
      vec3 dir=delta*inversesqrt(d2+.0001);
      vec3 radiance=power[i]*(cover*cover/(.85+.42*d2));
      float diffuse=sat(dot(n,dir)*.86+.14);
      irradiance+=radiance*diffuse;
      float spec=pow(sat(dot(n,normalize(dir+viewDir))),metal?26.:13.);
      if(wet>0.){
        float angle=sat(dot(n,normalize(dir+viewDir)));
        highlights+=radiance*wet*(.316+.341*sand)*pow(angle,23.);
      }
      if(region>2.5&&region<3.5&&n.y>.82&&p.y<.066&&!moving){
        float gleam=pow(sat(dot(n,normalize(dir+viewDir))),15.);
        highlights+=radiance*gleam*(.158+.346*coarse+depth*(.167+.559*streak));
      }
      highlights+=radiance*(spec*(metal?.333:.048)+pow(1.-fac,3.)*sm*.21)*(.2+.8*diffuse);
    }
    if(brocade||moving)irradiance+=vec3(.039,.031,.029);
    if(metal&&k>1.5)col*=vec3(.69,.647,.598);
    vec3 result=col*irradiance+highlights;
    if(depth>0.||foam>0.){
      result+=vec3(.276,.511,.552)*foam*.683;
      result+=depth*vec3(.147,.281,.291)*streak*smoothstep(.386,.744,coarse+.647);
    }
    if(!hot){
      vec3 light=max(vec3(0.),result-.59);
      result=min(result,vec3(.59))+light/(1.+light*2.16);
    }
    if(moving){
      result*=vec3(.825,.799,.774);
      float edge=pow(1.-fac,2.1);
      result+=vec3(.16,.122,.099)*edge;
      float back=sat(dot(n,normalize(vec3(.82,.46,.52))));
      result+=vec3(.445,.232,.108)*pow(back,2.5)*pow(1.-fac,1.25);
      result+=night*vec3(.178,.282,.41)*pow(1.-fac,2.61)*(.47+.53*max(n.y,0.));
      result+=feedback.rgb*max(feedback.a,0.);
    }
    if(hot){
      result=col*(k<6.5?(1.11+.28*pulse):(.91+.09*sin(9.*time+p.x*2.)));
    }
    if(k>9.5 && k<11.5){
      bool fall=abs(n.y)<.62;
      bool ironwork=k>10.5;
      vec2 stream=fall?vec2(p.x+p.z,p.y):p.xz;
      float t=time*(ironwork?.59:1.);
      vec2 st=stream*vec2(.846,.196);
      vec2 wave=texture2D(stone,st*.416+vec2(-.063*t,.534*t)).rb-.5;
      vec3 flow=texture2D(stone,st+vec2(.016*t,.678*t)+wave*.081).rgb;
      float glint=smoothstep(.648,.932,flow.b*.64+flow.r*.36+wave.x*.137);
      if(ironwork){
        result=col*(.461+.411*flow.r+.22*wave.y);
        result+=vec3(1.,.464,.072)*glint*.714;
      }else{
        result=col*(.431+.415*flow.r+.219*wave.y)*(.91+.24*irradiance);
        result+=vec3(.424,.836,1.)*glint*(fall?.33:.61);
        if(region>2.5&&region<3.5&&!fall){
          float shiver=sin(p.x*5.1+p.z*3.4+12.*wave.x+.719*t);
          float stroke=pow(sat(.5+.5*shiver),7.)*smoothstep(.428,.69,flow.r);
          result+=stroke*vec3(.118,.253,.287);
          result+=vec3(.74,.328,.097)*pow(sat(.5+.5*cos(p.x*.836+p.z*.49+wave.y)),19.)*stroke;
        }
        if(fall)result+=vec3(.123,.199,.214)*(1.-smoothstep(.05,.65,p.y));
      }
    }
    // Light aerial perspective separates remote towers, the chasm and the play plane.
    if(region>3.5&&!moving&&!hot){
      vec3 moonlit=vec3(.141,.214,.351);
      float sheen=pow(1.-sat(dot(n,viewDir)),3.3);
      float veil=(.33+tex.b*1.09)*(.39+smoothstep(-2.,2.,p.y)*.61);
      result+=moonlit*(.128+.467*sheen)*night*veil;
      if(metal&&k>1.5)result+=vec3(.163,.088,.019)*col;
    }
    if(dawn>0.){
      vec3 sunDir=normalize(vec3(.76,.46,-.38));
      float warmth=sat(dot(sunDir,n))*.617+.171;
      result+=vec3(.41,.276,.127)*warmth*dawn*(.3+.7*worldLight);
      result+=vec3(.251,.131,.068)*dawn*pow(1.-fac,3.)*warmth;
    }
    float farDistance=length(p.xz-gaze.xz);
    float f=clamp((-p.y-.5)*.074+max(0.,farDistance-16.)*.029,0.,1.);
    float abyss=smoothstep(.1,8.,-p.y);
    vec3 fogColor=mist*(.83+.17*abyss);
    float vapour=texture2D(stone,(p.xz*.066+vec2(time*.004,p.y*.039))).b;
    fogColor*=.74+vapour*.46;
    fogColor*=mix(vec3(1.),vec3(.473,.601,.817),night);
    result=mix(result*(1.-abyss*.43),fogColor,smoothstep(0.,1.,f));
    if(k>11.5){
      float on=smoothstep(.08,.43,dawn-.56*fract(sin(floor(p.x*.39)*13.+floor(p.z*.38))*83.));
      result=mix(result*.19,col*vec3(1.26,1.19,1.),on);
    }
    if(masonry && !moving){
      result+=vec3(.057,.046,.038)*rim*(.65+grain)*(.31+length(irradiance)*.38);
      if(p.y>.04&&p.y<.48&&abs(n.y)<.91)result*=mix(.63,1.,p.y*2.);
    }
    if(feedback.a<-.01){
      // Screen-door transparency writes proper depth, including at the
      // hem of the coat. The ghost has no player outline of its own.
      if(hash(gl_FragCoord.xy)<.304)discard;
      float edge=pow(1.-fac,1.72);
      result=result.bgr*.511+vec3(.039,.419,.46)*(.612+.88*edge);
      result+=vec3(.24,.76,.77)*(.065+.079*sin(p.y*31.-time*13.));
    }
    gl_FragColor=vec4(max(result,vec3(0.)),1.);
  }
`;
export function metalAndStone(shared){
  return new T.ShaderMaterial({uniforms:shared,vertexShader,fragmentShader,side:T.DoubleSide});
}
