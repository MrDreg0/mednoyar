import * as T from 'three';
import {celestial,visor,bodyClock,spindle,addClockwork,poseClockwork,swallow,fly} from './clockwork.js';
import {maskKeys} from '../game/masks.js';
import {masksOfOffice,animalMask,courtTrain,maskArm} from './masquerade.js';
import {dance} from './dance.js';
import {livery,headdress,coatOfOffice,mantle as oathMantle,sleeve,insignia,officePose} from './orders.js';
import {Batch, IRON,BRASS,CLOTH,WOOD,SKIN,GLOW,COAL,LEAF,BONE, v,tone,tint} from './mesh.js';
import {brass,gold,copper,darkGold,black,lead,iron,ironDark,silver,bone,white,bark,blood,crimson,leather} from './palette.js';
import {harborModel} from './harbor.js';
import {lamprey,maritime,poseEel,riverWeapon,seaHead,shipsWheel} from './riverfolk.js';
import {familiarModel,snarePole} from './companions.js';
import {crest} from './carving.js';
import {TAU,clamp} from '../math.js';
const steel=0x97939b,ebony=0x221924,mail=0x474452,coal=0x170f13;
const heroRed=0xa52424;
const geometries=new Map();
// Rigs which left the room may still have geometry cached for a later spawn.
export function releaseFigures(){
  for(const geometry of geometries.values())geometry.dispose();
}
function part(parent,mat,key,fn,x=0,y=0,z=0) {
  if(!geometries.has(key)){
    const batch=new Batch(5947);
    batch.tag=-1;
    fn(batch);
    geometries.set(key,batch.geometry());
  }
  const mesh=new T.Mesh(geometries.get(key),mat);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function plate(m,x,y,z,w,h,d,col=steel,trim=brass){
  m.lathe(x,y,z,[[0,-h*.51],[w,-h*.48,d],[w*.98,-h*.31,d*.96],[w*.81,h*.39,d*.77],[w*.55,h*.54,d*.54],[0,h*.54]],[ironDark,trim,col,tone(col,1.23),col],IRON,10);
}
function coin(m,x,y,z,s,c=brass){
  m.ball(x,y,z,s,s,s*.44,c,BRASS,7,4);
}
function soldier(m,palette) {
  const {metal,edge,cloth}=palette;
  // Skirt over chainmail, two belts and fastenings.
  m.lathe(0,0,0,[[0,-.24],[.343,-.244,.251],[.343,-.186,.247],[.231,.12,.171],[.24,.253,.18],[0,.26]],[black,edge,cloth,mail,mail],CLOTH,12);
  m.lathe(0,0,0,[[.225,.016,.191],[.236,.1,.184],[.291,.176,.23],[.327,.35,.223],[.241,.494,.165],[0,.48]],[lead,mail,metal,tone(metal,1.22),metal],IRON,10);
  for(let j=0;j<3;j++){
    const h=.099+j*.086;
    m.lathe(0,h,0,[[.261+j*.017,0,.21+j*.015],[.259+j*.017,.024,.207+j*.015],[.24+j*.022,.085,.195+j*.019]],[lead,tone(metal,.82)],IRON,12);
  }
  m.lathe(0,.071,0,[[.25,-.085,.202],[.242,-.051,.198],[.24,.036,.207],[.248,.051,.204]],[darkGold,leather,brass],WOOD,12);
  m.box(0,.051,.218,.119,.103,.031,edge,BRASS,.012);
  m.box(0,.052,.242,.068,.064,.023,leather,WOOD,.009);
  m.box(.227,.019,-.079,.15,.166,.183,leather,WOOD,.016);
  m.box(.243,.052,-.077,.15,.036,.19,brass,BRASS,.013);
  for(const s of [-1,1]){
    m.local(s*.241,-.09,0,s*.325,()=>{
      for(let j=0;j<3;j++)plate(m,0,-j*.067,0,.106,.115,.192,tone(metal,1.12-.11*j),j===2?edge:ironDark);
      m.tube([[-s*.044,.231,.224],[-s*.094,.347,.225],[-s*.015,.541,.111]],.021,edge,BRASS,5);
    });
    coin(m,s*.176,.413,.191,.041,edge);
  }
  m.lathe(0,.501,0,[[.287,-.058,.241],[.296,-.015,.231],[.247,.027,.207],[.202,.068,.205],[.17,.093,.164]],[tone(cloth,.64),cloth,tone(cloth,1.26),cloth],CLOTH,14);
  m.tube([[.26,.49,-.056],[.235,.476,.111],[.097,.458,.208],[-.127,.399,.226],[-.226,.453,.153]],.025,tone(cloth,1.32),CLOTH,6);
}
function helm(m,{metal,edge,cloth,rank=0}){
  // Closed sallet. Peaked brow and lip frame the deep eye slit.
  const col=tone(metal,1.22);
  m.lathe(0,0,0,[
    [0,-.191],[.173,-.199,.194,0,-.006],[.196,-.155,.226,0,-.017],
    [.211,-.067,.252,0,-.017],[.209,.049,.242,0,-.013],[.193,.129,.217,0,-.026],
    [.128,.212,.15,0,-.033],[.052,.243,.078,0,-.035],[0,.249]
  ],[black,edge,mail,ebony,col,tone(col,1.05),silver,steel],IRON,14);
  for(const s of [-1,1]){
    m.face([[0,-.164,.258],[s*.158,-.119,.144],[s*.194,-.018,.096],[s*.157,-.021,.183],[0,-.031,.289]],s===1?col:tone(col,.92),IRON,1,0,v());
    m.face([[0,.026,.284],[s*.173,.036,.179],[s*.173,.09,.139],[0,.137,.205]],col,IRON,.92,0,v());
    m.line([0,.023,.286],[s*.173,.037,.179],.011,edge,BRASS,5);
    m.line([0,-.032,.292],[s*.157,-.022,.184],.009,steel,IRON,5);
    m.line([s*.149,-.117,.148],[s*.189,.009,.086],.012,edge,BRASS,5);
    m.line([s*.188,-.039,.058],[s*.222,-.039,.058],.052,edge,BRASS,9);
    for(let j=0;j<3;j++){
      const x=.043+j*.033;
      m.line([s*x,-.104+j*.006,.274-x*.712],[s*x,-.052,.298-x*.713],.008,mail,IRON,4);
    }
  }
  m.tube([[0,.017,.279],[0,.107,.226],[0,.19,.162],[0,.255,.025],[0,.246,-.123],[0,.163,-.22],[0,.012,-.261]],[.018,.023,.021,.026,.022,.018,.012],edge,BRASS,6);
  m.line([0,-.159,.261],[0,-.031,.288],.009,white,IRON,6);
  if(rank>0){
    for(const s of [-1,1]){
      m.tube([[s*.131,.102,.169],[s*.202,.014,.062],[s*.147,-.036,-.193],[s*.06,.034,-.246]],[.013,.022,.017,.009],rank>2?gold:edge,BRASS,5);
      if(rank>1)for(let j=0;j<2;j++){
        const u=.03*j;
        m.tube([[s*.201,.012,.052],[s*(.223+u),.109,-.063-u],[s*(.265+u),.193+.035*rank-u,-.17-u]],
          [.031,.058-j*.014,.003],j%2?edge:silver,IRON,5);
      }
    }
    if(rank>=3){
      // A short dyed horsehair crest only appears on a high-tier harness.
      m.cyl(0,.234,-.091,.054,.096,edge,BRASS,7,.045);
      for(let i=-2;i<=2;i++){
        const a=i*.021;
        m.sway=p=>clamp(-p.z-.13);
        m.tube([[0,.252,-.085],[a*.6,.331,-.101],[a,.354-a,-.23],[a*1.21,.238-a,-.389],[a*1.4,.126-a,-.459]],
          [.027,.051,.068,.041,.003],tone(cloth,1.42+i*.17),CLOTH,5);
      }
      m.sway=0;
    }
  }
}
function boot(m,{metal,edge,long},s,part){
  if(part===0){
    if(!long){
      m.line([0,.018,0],[s*.046,-.324,.079],.119,lead,CLOTH,8,.102);
      plate(m,s*.025,-.143,.031,.133,.27,.154,mail,ironDark);
      plate(m,s*.047,-.328,.101,.124,.159,.134,metal,edge);
      coin(m,s*.046,-.334,.221,.043,edge);
    }else m.line([0,.018,0],[s*.046,-.362,.077],.098,mail,CLOTH,7,.083);
  }else if(part===1){
    m.line([s*.044,-.373,.025],[s*.059,-.719,-.013],.092,ironDark,IRON,9,.081);
    m.lathe(s*.057,-.548,.032,[[.086,-.151,.091,0,-.041],[.087,-.119,.087,0,-.035],[.115,.112,.128,0,.031],[.118,.142,.131,0,.039]],[edge,metal,edge],IRON,9);
  }else m.lathe(s*.061,-.751,.049,[[0,-.089],[.114,-.087,.204,0,.027],[.112,-.031,.205,0,.021],[.107,.022,.182,0,.015],[.088,.087,.101,0,-.034],[0,.096]],[coal,leather,mail,metal,ironDark],IRON,9);
}
function gauntlet(m,{metal,edge,rank=0},s,lower){
  if(!lower){
    plate(m,0,-.017,0,.197,.18,.219,tone(metal,1.1),edge);
    if(rank>0){
      plate(m,s*.023,.043,0,.211,.131,.246,rank===4?0xc38b45:tone(metal,1.12),edge);
      for(let j=-1;j<=1;j++){
        m.ball(s*.221,.018,j*.081,.023,.021,.022,edge,BRASS,6,3);
        if(rank>=2)m.line([s*.071,.082,j*.092],[s*.183,.118,j*.082],.017,edge,BRASS,5,.005);
      }
    }
    for(let j=1;j<3;j++)plate(m,s*.029*j,-.082*j,0,.184-j*.018,.126,.207-j*.017,tone(metal,1.01-j*.11),j===2?edge:mail);
    m.line([s*.078,-.194,.008],[s*.093,-.356,.045],.113,mail,IRON,9,.088);
    m.ball(s*.089,-.334,.061,.107,.103,.109,ironDark,IRON,9,4);
    return;
  }
  m.tube([[s*.095,-.33,.061],[s*.11,-.363,.111],[s*.12,-.437,.267],[s*.125,-.449,.304]],[.105,.122,.088,.091],[edge,metal,edge],IRON,9);
  m.ball(s*.127,-.49,.346,.093,.108,.101,leather,WOOD,9,5);
  for(let j=0;j<3;j++)m.line([s*.186,-.449-j*.035,.308],[s*.186,-.469-j*.029,.389],.025,metal,IRON,5);
}

function sword(m,col,edge,len=1.3) {
  m.line([0,0,-.291],[0,0,.188],.039,leather,WOOD,8);
  m.ball(0,0,-.274,.063,.06,.077,edge,BRASS,8,5);
  m.line([0,0,.097],[0,0,.19],.054,darkGold,BRASS,8);
  m.tube([[0,.221,.233],[0,.168,.173],[0,0,.153],[0,-.161,.173],[0,-.224,.233]],[.029,.037,.055,.037,.029],edge,BRASS,7);
  for(const side of [-1,1]){
    for(const s of [-1,1]){
      const normal=v(side,s,0);
      m.face([[side*.036,0,.19],[0,s*.075,.19],[0,s*.055,len-.235],[side*.026,0,len-.235]],s===1?0xe7eaf6:col,IRON,1,0,v(0,0,.37));
      m.face([[side*.026,0,len-.235],[0,s*.055,len-.235],[0,0,len]],s===1?0xfffbef:col,IRON,1,0,v(0,0,len-.21));
    }
    m.line([0,side*.077,.221],[0,side*.056,len-.241],.008,0xfff8dc,COAL,4);
  }
  m.ball(0,0,.152,.073,.071,.058,edge,BRASS,8,5);
  m.ball(-.063,0,.151,.024,.037,.029,0xf7953e,COAL,6,4);
}
function pike(m,col,edge){
  m.line([0,0,-.967],[0,0,1.472],.043,bark,WOOD,8,.036);
  for(let j=0;j<4;j++)m.line([0,0,1.349-j*.061],[0,0,1.383-j*.061],.05,brass,BRASS,8);
  m.line([0,0,-.967],[0,0,-1.146],.066,edge,BRASS,8,.006);
  m.tube([[0,0,1.386],[0,0,1.594],[0,0,1.787],[0,0,2.336]],[.074,.139,.104,.003],[edge,col,silver],IRON,4);
  for(const s of [-1,1]){
    m.tube([[0,0,1.435],[0,s*.152,1.571],[0,s*.198,1.867]],[.037,.05,.002],edge,BRASS,6);
  }
}
function staff(m,col,edge,gem=0x8febf5){
  m.line([0,0,-.962],[0,0,1.02],.04,0x53352c,WOOD,9,.051);
  m.line([0,0,-1.036],[0,0,-.872],.015,edge,BRASS,8,.062);
  for(const z of [-.854,-.251,.217,.658,.735,.932])m.line([0,0,z],[0,0,z+.044],.061,edge,BRASS,8,.055);
  m.tube([[0,0,.731],[0,0,.909],[0,0,.99],[0,0,1.073]],[.046,.087,.116,.041],[darkGold,edge,brass],BRASS,8);
  for(const s of [-1,1]){
    m.tube([[0,0,.94],[s*.215,0,1.113],[s*.244,0,1.33],[s*.115,0,1.604]],[.052,.038,.028,.004],[darkGold,edge,gold],BRASS,7);
    m.tube([[0,0,.913],[0,.146*s,1.104],[0,.136*s,1.359],[0,0,1.482]],[.028,.019,.014,.012],edge,BRASS,6);
  }
  m.hoop(0,0,1.239,.222,.019,col,IRON,16,5);
  m.ball(0,0,1.247,.107,.109,.193,gem,GLOW,6,4);
  m.ball(0,0,1.557,.042,.042,.08,white,COAL,6,4);
}
function stargazerHood(m,p){
  m.lathe(0,0,0,[[.19,-.18,.13],[.234,-.083,.21],[.201,.115,.185],[.151,.173,.141],[0,.212]],[p.cloth,ebony,ebony,p.cloth],CLOTH,11);
  for(const s of [-1,1]){
    m.ball(s*.077,.005,.192,.026,.018,.022,0xb1fbff,GLOW,5,3);
    m.tube([[s*.148,.104,.118],[s*.172,.04,.153],[s*.157,-.129,.159],[s*.121,-.211,.176]],[.062,.048,.037,.014],[p.cloth,tone(p.cloth,1.21),p.edge],CLOTH,6);
  }
  m.lathe(0,.16,0,[[.139,-.082],[.38,-.052,.337],[.447,-.01,.387],[.439,.017,.379],[.281,.042,.251],[.21,.102,.19],[0,.112]],[p.cloth,tone(p.cloth,.63),p.edge,0x385572,p.cloth,p.cloth],CLOTH,14);
  m.tube([[0,.173,0],[0,.294,-.011],[.028,.494,-.052],[.089,.655,-.146],[.162,.741,-.277],[.233,.713,-.404]],[.248,.228,.151,.103,.064,.004],[p.cloth,tone(p.cloth,1.25),p.cloth,tone(p.cloth,1.37),p.edge],CLOTH,11);
  m.lathe(0,.26,0,[[.243,-.025],[.242,0],[.232,.058],[.229,.073]],[gold,0x293249,gold],BRASS,12);
  m.ball(0,.287,.234,.04,.073,.024,0x86f8ff,GLOW,6,4);
  for(let i=0;i<7;i++)m.ball(Math.sin(i*TAU/7)*.382,.194,Math.cos(i*TAU/7)*.334,.019,.011,.019,gold,BRASS,5,3);
}
function robe(m,p){
  const c=p.cloth;
  m.lathe(0,0,0,[[0,-.6],[.398,-.598,.309],[.396,-.546,.301],[.349,-.328,.267],[.266,-.12,.19],[.222,.084,.169],[.291,.267,.216],[.327,.381,.237],[.198,.536,.184],[0,.532]],[black,p.edge,c,tone(c,1.21),c,lead,tone(c,1.41),c,c],CLOTH,14);
  m.lathe(0,0,0,[[.248,-.033,.199],[.236,.027,.19],[.239,.098,.19],[.241,.111,.198]],[darkGold,leather,p.edge],WOOD,12);
  for(const s of [-1,1]){
    m.tube([[s*.204,.498,.086],[s*.126,.292,.213],[s*.036,.062,.202],[s*.12,-.286,.251],[s*.216,-.529,.268]],[.04,.026,.018,.018,.022],p.edge,BRASS,5);
    m.tube([[s*.213,.48,.053],[s*.157,.364,.199],[0,.308,.223]],[.04,.028,.024],0x94bbc6,IRON,6);
  }
  m.hoop(0,.045,.204,.068,.018,p.edge,BRASS,8,4,true);
  m.ball(0,.045,.204,.039,.049,.027,0x65bfeb,COAL,6,3);
}
function crossbow(m,col,edge){
  m.box(0,.039,.232,.152,.167,.97,bark,WOOD,.016);
  m.box(0,.136,.324,.083,.047,.836,col,IRON,.015);
  m.line([0,.178,.01],[0,.178,.847],.023,edge,BRASS,7,.012);
  m.line([0,.183,.817],[0,.181,.995],.06,silver,IRON,5,.002);
  for(let s of [-1,1]){
    m.tube([[0,.055,.605],[s*.3,.058,.567],[s*.54,.055,.383],[s*.62,.077,.367]],[.089,.069,.045,.023],[edge,col,edge],BRASS,6);
    m.line([s*.62,.077,.367],[0,.153,.011],.012,white,CLOTH,4);
    m.box(s*.103,.079,.591,.086,.133,.198,brass,BRASS,.018);
  }
}
function cloak(m,cloth,trim,length=1.25) {
  const n=18,h=8,lines=[];
  for(let i=0;i<=n;i++){
    const s=i/n-.5;
    const rag=(i===2||i===13)?.087:(i===7?.127:m.rand.range(-.015,.035));
    const hem=length-.28*s*s-rag;
    const fold=Math.cos(s*8.5*Math.PI);
    const row=[];
    for(let j=0;j<=h;j++){
      const t=j/h;
      const x=s*(.56+.36*t)+t*.06;
      const z=-.126-.127*t-.31*t*t+fold*(.052+.035*t)+.043*Math.sin(7*t);
      row.push([x,-hem*t,z]);
    }
    lines.push(row);
  }
  for(let i=0;i<n;i++){
    const a=lines[i],b=lines[i+1];
    for(let j=0;j<h;j++){
      const shade=1.06+.207*Math.cos((i+.5)/n*8.5*Math.PI)-j*.019;
      const ink=i===0||i===n-1||j===h-1?tint(cloth,trim,.18):cloth;
      m.sway=p=>clamp(-p.y/length)**2;
      m.face([a[j],b[j],b[j+1],a[j+1]],tone(ink,shade),CLOTH,[1.1,1.09,.97,.96]);
    }
  }
  for(let s of [-1,1]){
    const line=lines[s<0?1:n-1];
    m.tube(line.map(([x,y,z])=>[x,y,z-.01]),.008,tone(trim,.77),CLOTH,4,false);
  }
  crest(m,.013,-.338,-.314,.293,trim,CLOTH,.028);
  m.sway=0;
}
export function figure(type,material,style={}) {
  if(['rook','moth','newt','keyShape','cage'].includes(type))return familiarModel(type,material,part);
  if(['skiff','litLamp','darkLamp'].includes(type))return harborModel(type,material,part);
  if(type==='swift')return swallow(material,part);
  if(type==='lamprey')return lamprey(material,part);
  if(type==='brute'||type==='stag')return brute(type,material,style);
  if(type==='hound'||type==='spore'||type==='anchor')return wild(type,material);
  if(type!=='hero')return foeHumanoid(type,material);
  const root=new T.Group(),body=new T.Group(),torso=new T.Group();
  root.add(body);body.add(torso);
  torso.position.set(0,.88,0);
  const rank=style.coat||0,skin='steel'+rank;
  const gear=style.gear||'sword';
  const vow=style.vow||(style.mage?'mage':'pilgrim'),palette=livery(vow,rank);
  const prefix=type+vow+skin;
  const add=(parent,id,fn,...at)=>part(parent,material,prefix+id,fn,...at);
  const arms=[],legs=[],wrists=[],elbows=[],knees=[],feet=[];
  const head=add(torso,'head',m=>headdress(m,palette,vow==='mage'?stargazerHood:helm),0,.703,.012);
  add(torso,'coat',m=>coatOfOffice(m,palette,vow==='mage'?robe:soldier));
  const cape=add(torso,'cloak',m=>oathMantle(m,palette,cloak),0,.473,-.042);
  for(const s of [-1,1]){
    // Each joint owns a local pivot. Keep the dressed meshes in their
    // original rest space, and translate them to that pivot exactly once.
    const offset=(p,fn)=>m=>m.local(-p.x,-p.y,-p.z,0,()=>fn(m));
    const knee=v(s*.047,-.337,.076),ankle=v(s*.059,-.751,.012);
    const level=style.greaves||0;
    const greaves={...palette,long:vow==='mage'||vow==='monk',metal:level>0?0x6b646e:livery(vow,0).metal,edge:level>2?gold:brass};
    const key=vow+'boots'+level+s;
    const leg=part(body,material,key,m=>boot(m,greaves,s,0),s*.128,.861,s*(greaves.long?.012:.082));
    const shin=part(leg,material,key+'shin',offset(knee,m=>{
      boot(m,greaves,s,1);
      if(level>0){
        m.line([s*.057,-.615,-.042],[s*.182,-.586,-.138],.029,brass,BRASS,6,.014);
        m.line([s*.181,-.587,-.137],[s*.213,-.531,-.192],.034,level>2?gold:silver,IRON,6,.003);
      }
    }),...knee.toArray());
    const toe=part(shin,material,key+'foot',offset(ankle,m=>boot(m,greaves,s,2)),...ankle.clone().sub(knee).toArray());
    legs.push(leg);knees.push(shin);feet.push(toe);
    const elbow=v(s*.089,-.334,.061),fist=v(s*.128,-.478,.358);
    const arm=add(torso,'arm'+s,m=>sleeve(m,palette,s,gauntlet,false),s*.309,.408,0);
    const cuff=add(arm,'bracer'+s,offset(elbow,m=>sleeve(m,palette,s,gauntlet,true)),...elbow.toArray());
    const grip=new T.Group();grip.position.copy(fist.sub(elbow));cuff.add(grip);
    arms.push(arm);elbows.push(cuff);wrists.push(grip);
  }
  const weapon=part(wrists[0],material,'player'+gear+(style.tune||0),m=>{
    const c=style.tune;
    if(gear==='staff')return staff(m,silver,gold,c||0x8febf5);
    ({sword,pike,crossbow})[gear](m,silver,c?gold:brass);
    if(!c)return;
    for(const s of [-1,1]){
      if(gear==='sword'){
        m.line([s*.041,0,.231],[s*.031,0,1.082],.011,c,GLOW,5,.003);
        m.ball(s*.075,0,.146,.023,.052,.043,c,GLOW,6,4);
      }else if(gear==='pike'){
        m.line([s*.142,0,1.59],[s*.105,0,1.792],.023,c,GLOW,4,.018);
        m.line([s*.101,0,1.771],[s*.01,0,2.276],.021,c,GLOW,4,.004);
      }else m.tube([[0,.142,.611],[s*.314,.119,.556],[s*.529,.102,.388]],[.014,.024,.008],c,GLOW,5);
    }
  });
  if(style.charm)part(torso,material,'amulet'+style.charm,m=>{
    for(const s of [-1,1])m.tube([[s*.184,.429,.198],[s*.121,.338,.231],[0,.276,.259]],.013,gold,BRASS,5);
    m.hoop(0,.285,.269,.072,.017,brass,BRASS,9,5,true,1.342);
    m.ball(0,.283,.271,.05,.068,.041,style.charm,GLOW,7,4);
    m.ball(0,.43,-.308,.036,.061,.033,style.charm,GLOW,6,4);
  });
  // These are miniature castings of the defeated masters' actual helmets.
  // Clasp them to the sash, leaving the oath's face and weapon unobscured.
  const pins=[];
  if(style.pins)for(const [i,id] of maskKeys.entries()){
    const n=Number(style.pins[i]);
    if(!n)continue;
    const p=masksOfOffice[id];
    const pin=part(torso,material,'clasp-'+id,m=>animalMask(m,p,id));
    pin.scale.setScalar(.319+.061*n);pins.push(pin);
  }
  for(const [i,pin] of pins.entries()){
    const side=i===0?1:i===1?-1:0;
    pin.position.set(side*.223,side?.137:-.055,side?.221:.289);
    pin.rotation.set(-.15,side*.497,side*.112);
  }
  const ref={root,torso,body,arms,legs,elbows,wrists,knees,feet,head,cape,weapon,type,gear,vow,pins};
  insignia(ref,add,palette);
  return ref;
}
export function pose(r,f,t) {
  const {root}=r;
  const {x,z,facing}=f;
  root.position.set(x,0,z);
  root.rotation.y=facing;
  if(r.type==='swift')return fly(r,f,t);
  if(r.eel)return poseEel(r,f,t);
  if(r.beast)return poseBeast(r,f,t);
  if(r.wild)return poseWild(r,f,t);
  if(r.cohort)return poseCohort(r,f,t);
  dance(r,f,t,officePose);
}

// The drowned wardens. Digitigrade legs, a hollow bone mask and split antlers.
function spur(m,x,y,z,s,size,c=bone,dx=.425){
  const pts=[[x,y,z],[x+s*dx*size,y+.265*size,z-.085*size],[x+s*dx*1.396*size,y+.621*size,z-.11*size],[x+s*dx*1.435*size,y+.972*size,z+.084*size]];
  m.tube(pts,[.169*size,.124*size,.064*size,.003],[tone(c,.54),tone(c,.79),tone(c,1.16)],BONE,7);
}
function beastTorso(m,p){
  const {hide,armor,edge,glint}=p;
  m.lathe(0,0,0,[[.193,-.16,.18],[.26,-.019,.194],[.226,.129,.209],[.34,.313,.254],[.451,.49,.296],[.456,.596,.321],[.217,.749,.221],[0,.806]],[hide,leather,hide,armor,tone(armor,1.28),armor,tone(hide,.86)],SKIN,12);
  m.lathe(0,.008,0,[[.264,-.038,.205],[.255,.066,.232],[.24,.111,.212]],[ebony,edge],IRON,10);
  m.ball(0,.031,.224,.092,.081,.046,edge,BRASS,7,5);
  for(const s of [-1,1]){
    // Layered ribs and armoured spines.
    for(let i=0;i<3;i++){
      const h=.209+i*.104;
      m.tube([[s*.045,h,.231+i*.037],[s*(.182+i*.031),h+.057,.21+i*.042],[s*(.309+i*.045),h+.153,.084]],[.014,.056,.027],i===2?edge:armor,IRON,5);
    }
    m.tube([[0,.431,.299],[s*.162,.527,.284],[s*.407,.562,.135],[s*.451,.588,0]],[.022,.101,.123,.12],tone(hide,1.39),SKIN,7);
    m.tube([[0,.045,.22],[s*.21,-.139,.189],[s*.256,-.411,.139]],[.078,.091,.009],tone(p.cloth,.87),CLOTH,4);
    for(let j=0;j<4;j++) {
      const x=s*(.01+.107*j),h=.678-j*.038;
      m.tube([[x,h,-.116],[x+s*.046,h+.168,-.227],[x+s*.123,h+.37-j*.036,-.334]],[.139,.084,.004],j%2?armor:hide,SKIN,6);
    }
    plate(m,s*.385,.606,.005,.251,.229,.273,armor,edge);
    for(let j=0;j<3;j++)spur(m,s*(.348+j*.086),.686-j*.049,-.104+j*.062,s,.381-j*.056,j%2?edge:tone(armor,1.32),.548+j*.16);
  }
  m.tube([[0,.642,.107],[0,.565,.285],[0,.422,.324],[0,.217,.241]],[.119,.073,.063,.014],edge,BRASS,5);
  m.ball(0,.434,.328,.036,.061,.025,glint,GLOW,6,4);
}
function beastHead(m,p,crown=1){
  const {hide,armor,edge,glint,horn}=p;
  m.ball(0,.026,-.067,.241,.269,.316,hide,SKIN,9,6);
  const skull=tone(horn,.77);
  m.lathe(0,0,0,[
    [0,-.236,0,0,.216],[.079,-.219,.091,0,.214],[.116,-.09,.177,0,.175],[.203,.051,.208,0,.078],[.167,.163,.171,0,.018],[0,.241,0,0,-.025]
  ],[armor,tone(skull,.74),armor,skull,armor],BONE,9);
  for(const s of [-1,1]){
    m.ball(.119*s,.003,.242,.072,.049,.042,coal,SKIN,8,4);
    m.tube([[s*.064,-.044,.283],[s*.121,.003,.284],[s*.178,.028,.239]],[.012,.026,.005],glint,GLOW,5);
    m.tube([[0,.045,.322],[s*.141,.072,.268],[s*.246,.159,.111]],[.038,.061,.031],skull,BONE,7);
    m.tube([[s*.204,.0,.134],[s*.183,-.113,.208],[s*.093,-.211,.296]],[.068,.047,.011],skull,BONE,6);
    m.line([s*.095,-.201,.209],[s*.142,-.088,.343],.044,horn,BONE,5,.004);
    for(let i=0;i<3;i++){
      const h=.02+i*.081;
      m.tube([[s*.164,h,.026],[s*.201,h-.089,-.014],[s*(.236+i*.053),h-.171,-.17]],[.105,.07,.004],tone(hide,1.21),SKIN,5);
    }
    spur(m,.129*s,.086,-.071,s,.59*crown,horn,.646);
    spur(m,.071*s,.174,.023,s,.379*crown,tone(horn,.9),.247);
    if(crown>1.14){
      spur(m,.306*s,.219,-.093,s,.347*crown,edge,.073);
      spur(m,.361*s,.303,-.109,s,.375*crown,horn,.93);
    }
  }
  m.tube([[0,-.163,.337],[0,-.042,.364],[0,.113,.293],[0,.241,.111],[0,.396,-.058]],[.026,.046,.081,.074,.004],tone(skull,1.23),BONE,6);
  m.line([0,.108,.345],[0,.212,.222],.024,glint,COAL,5,.009);
}
function beastArm(m,p,s) {
  const {hide,armor,edge,horn}=p;
  m.tube([[0,.046,0],[s*.094,-.101,-.042],[s*.163,-.331,-.043],[s*.151,-.424,.024],[s*.139,-.609,.222]],[.158,.167,.109,.152,.103],[hide,tone(hide,1.14),armor,hide],SKIN,8);
  m.line([s*.161,-.375,-.027],[s*.161,-.43,.043],.151,edge,BRASS,8,.172);
  m.line([s*.153,-.41,.018],[s*.147,-.573,.204],.178,armor,IRON,8,.127);
  m.line([s*.153,-.545,.159],[s*.139,-.593,.22],.129,edge,BRASS,7,.117);
  for(let j=0;j<3;j++){
    const dy=j*.081;
    m.line([s*.273,-.395-dy,dy+.032],[s*(.486-dy),-.252-dy*1.5,dy-.039],.055,armor,IRON,5,.002);
  }
  m.ball(s*.143,-.661,.264,.127,.154,.136,hide,SKIN,8,5);
  for(let j=0;j<4;j++){
    const z=.179+j*.056;
    m.tube([[s*.216,-.642,z],[s*.205,-.777,z+.033],[s*.106,-.815,z+.069]],[.041,.034,.004],[hide,horn],BONE,5);
  }
}
function beastLeg(m,p,s){
  const {hide,armor,edge,horn}=p;
  m.tube([[0,0,0],[s*.101,-.209,.064],[s*.132,-.348,.126],[s*.186,-.661,-.104],[s*.197,-.827,.029]],[.15,.189,.117,.081,.113],[hide,tone(hide,1.15),hide,tone(hide,.77)],SKIN,8);
  plate(m,s*.144,-.362,.109,.14,.17,.152,armor,edge);
  m.line([s*.171,-.498,.014],[s*.181,-.61,-.072],.121,armor,IRON,7,.097);
  m.ball(.2*s,-.851,.093,.153,.103,.212,hide,SKIN,8,4);
  for(let j=-1;j<=1;j++){
    const x=.197*s+j*.088;
    m.line([x,-.84,.185],[x,-.947,.307-Math.abs(j)*.052],.056,horn,BONE,5,.005);
  }
}
function maul(m,p) {
  const {armor,edge}=p;
  m.line([0,0,-.368],[0,0,1.099],.053,bark,WOOD,9,.067);
  for(let j=0;j<3;j++)m.line([0,0,.529+j*.076],[0,0,.582+j*.076],.083,edge,BRASS,7);
  m.line([0,0,.73],[0,0,1.238],.16,armor,IRON,8,.215);
  m.line([0,0,1.23],[0,0,1.35],.178,edge,BRASS,8,.066);
  m.line([0,0,-.369],[0,0,-.287],.087,edge,BRASS,8,.075);
  for(let j=0;j<7;j++){
    m.local(0,0,0,0,()=>{
      m.tube([[.07,0,.707],[.174,0,.861],[.189,0,1.114],[.094,0,1.291]],[.025,.107,.126,.031],[edge,armor,edge],IRON,4);
      m.line([.196,0,1.029],[.353,0,1.071],.065,edge,BRASS,6,.003);
    },0,j*TAU/7);
  }
}
function brute(type,material,style) {
  const root=new T.Group(),body=new T.Group(),torso=new T.Group();
  root.add(body);body.add(torso);
  const boss=type==='stag';
  const p=boss?{hide:0x48292b,armor:0x40333d,edge:0xe0a24b,horn:0xf7cc94,cloth:0xac2625,glint:0xffb83d}:
    {hide:0x433033,armor:0x433941,edge:0xa77445,horn:0xe2c49c,cloth:0x762a23,glint:0xff7122};
  const add=(parent,id,fn,...at)=>part(parent,material,type+id,fn,...at);
  add(torso,'chest',m=>beastTorso(m,p));
  const head=add(torso,'skull',m=>beastHead(m,p,boss?1.45:1),0,.622,.312);
  if(boss){
    add(head,'crown',m=>{
      // Antlers carry the broken lengths of the lifting chains.
      for(const s of [-1,1]){
        const horn=[[.213,.132,-.159],[.506,.279,-.213],[.855,.293,-.199],[1.112,.543,-.106],[1.124,.872,.014]];
        m.tube(horn.map(([x,y,z])=>[s*x,y,z]),[.115,.117,.082,.042,.005],[p.edge,tone(p.horn,.79),p.horn,bone],BONE,7);
        for(let i=0;i<3;i++){
          const b=.565+i*.153,h=.298+Math.max(0,i-1)*.093;
          m.tube([[s*b,h,-.207],[s*(b+.053),h+.201,-.193],[s*(b+.027),h+.421-.057*i,-.069]],
             [.077,.044,.002],i===0?p.edge:p.horn,BONE,6);
        }
        const count=s===1?5:4;
        for(let i=0;i<count;i++)m.local(.893*s,.324-i*.087,-.131,i%2?Math.PI*.5:0,()=>{
          m.hoop(0,0,0,.036,.011,p.edge,BRASS,7,4,true,1.581);
        });
        m.lathe(s*.893,.343-count*.087,-.131,[[.082,-.117],[.088,-.092],[.067,-.066],[.049,.021],[0,.055]],[gold,copper,brass,gold],BRASS,8);
        m.ball(s*.893,.217-count*.087,-.131,.028,.034,.032,p.glint,GLOW,5,3);
      }
    });
    add(torso,'warcloth',m=>{
      for(const s of [-1,1]){
        m.sway=p=>clamp(.6-p.y);
        for(let j=0;j<3;j++){
          const x=s*(.24+j*.094);
          m.tube([[x,.576,-.131],[x*1.16,.253,-.33],[x*1.33,-.183,-.432],[x*1.49,-.681+.123*j,-.605]],
            [.093,.121,.089,.007],j%2?p.cloth:tone(p.cloth,.72),CLOTH,5);
        }
        m.sway=0;
        m.tube([[s*.411,.596,.145],[s*.287,.452,.278],[0,.315,.332]],.027,p.edge,BRASS,6);
        m.ball(s*.195,.404,.334,.046,.063,.049,p.glint,GLOW,6,3);
      }
    });
  }
  const arms=[],legs=[];
  for(let s of [-1,1]){
    arms.push(add(torso,'arm'+s,m=>beastArm(m,p,s),s*.406,.519,.053));
    legs.push(add(body,'leg'+s,m=>beastLeg(m,p,s),s*.128,.956,s*.076));
  }
  const weapon=add(arms[0],'maul',m=>maul(m,p),-.122,-.681,.27);
  torso.position.y=.961;
  root.scale.setScalar(boss?1.68:style.scale||1.124);
  return {root,body,torso,head,arms,legs,weapon,type,beast:true};
}
function poseBeast(r,f,t) {
  const {body,torso,head,arms,legs,weapon}=r;
  const {speed=0,step=t*7,slash=0,injury=0,windup=0}=f;
  const gait=Math.sin(step)*speed,hit=Math.sin(slash*Math.PI);
  const breath=.044*Math.sin(t*2.97);
  body.position.y=.022*Math.cos(t*2.97)+.052*Math.abs(gait)-.103*hit-.067*windup;
  body.position.z=-.132*windup+.179*hit;
  body.rotation.x=f.charging?.199:0;
  torso.rotation.set(.206+breath+.15*speed-.43*windup+.43*hit-.41*injury,-.274-.105*gait-.393*windup+.845*hit,.054*gait);
  head.rotation.set(-.139+breath-.15*windup,-.71*torso.rotation.y,-.079+.041*Math.sin(t*2.1));
  for(let i=0;i<2;i++){
    const s=i===0?-1:1;
    legs[i].rotation.set(-.081+s*(.152-.54*gait),.254*s,.066*s+.138*hit*s);
    arms[i].rotation.set(-.121+s*.328*gait,.362*s,.095*s+s*breath);
  }
  arms[0].rotation.x-=(windup*1.93+hit*.637);
  arms[0].rotation.z-=.572*windup;
  arms[0].rotation.y+=.913*hit;
  arms[1].rotation.x-=.332*hit;
  weapon.rotation.set(.193+.03*Math.sin(t*4.5)+.34*hit,-.326-.33*windup,.27*hit-.11*windup);
}


// Cohorts have distinct profiles and palettes at the play camera distance.
const kits={
  husk:{metal:0x564d4c,edge:0xaa8155,cloth:0x513243,skin:0xb19b82,eye:0xff6d1f},
  bow:{metal:0x594a46,edge:0xa77243,cloth:0x475342,skin:0xbda17e,eye:0xff932f},
  witch:{metal:0x577c78,edge:0xc8a578,cloth:0x15555a,skin:0x678b86,eye:0x61fff1},
  censer:{metal:0x674036,edge:0xe88836,cloth:0x7e3224,skin:0xb6856a,eye:0xff6d14},
  trapper:{metal:0x42594c,edge:0xcd982e,cloth:0x243e33,skin:0x9f7844,eye:0xffb321},
  keeper:{metal:0x53474c,edge:0xb6763f,cloth:0x59242c,skin:0x977969,eye:0xff7b2c},
  matron:{metal:0x39767d,edge:0xe3cda7,cloth:0x117381,skin:0x68909b,eye:0x72fff6},
  founder:{metal:0x674038,edge:0xda8946,cloth:0x4a171b,skin:0x824334,eye:0xff5f16}
};
function wraithHead(m,p,crowned,hood=true) {
  const {metal,edge,cloth,skin,eye}=p;
  if(hood)m.lathe(0,0,-.038,[[.341,-.224,.223],[.263,-.121,.254],[.24,.08,.274],[.176,.217,.217,0,-.016],[.044,.281,.11,0,-.107],[0,.272,0,0,-.25]],[tone(cloth,.67),cloth,tone(cloth,1.26),cloth,metal],CLOTH,10);
  m.lathe(0,0,.101,[[0,-.19],[.104,-.131,.166],[.174,-.046,.163],[.184,.115,.146],[.146,.164,.107],[0,.187]],[ebony,skin,coal,tone(skin,.82),skin],BONE,9);
  for(let s of [-1,1]){
    m.tube([[0,.079,.271],[s*.164,.11,.197],[s*.201,.003,.123]],[.023,.039,.019],edge,BRASS,7);
    m.line([s*.036,.013,.261],[s*.136,.043,.226],.014,eye,GLOW,6,.023);
    m.line([s*.023,-.151,.25],[s*.133,-.018,.223],.025,tone(skin,1.12),BONE,5,.045);
    if(hood)m.line([s*.12,-.157,.195],[s*.242,-.023,.168],.033,cloth,CLOTH,5);
  }
  for(let j=-2;j<=2;j++)m.line([j*.031,-.085,.266],[j*.032,-.121,.263],.012,skin,BONE,4,.01);
  if(crowned){
    m.hoop(0,.146,0,.256,.036,edge,BRASS,16);
    for(let i=0;i<9;i++){
      const a=TAU*i/9,x=Math.sin(a),z=Math.cos(a);
      m.tube([[x*.249,.138,z*.239],[x*.368,.334,z*.349],[x*.38,i%2?.69:.496,z*.36]],[.066,.034,.003],edge,BRASS,5);
    }
    m.ball(0,.179,.266,.054,.092,.047,eye,GLOW,7,5);
    for(let i=0;i<7;i++){
      const a=(i/6-.5)*3.45;
      const x=Math.sin(a),z=-Math.cos(a);
      m.sway=1;
      m.tube([[x*.184,.087,z*.214],[x*.294,-.219,z*.351],[x*.312,-.57,z*.47],[x*.414,-.936,z*.514]],[.071,.099,.061,.002],i%2?metal:cloth,CLOTH,6);
      m.sway=0;
    }
  }
}
function foundryHelm(m,p,boss) {
  const {metal,edge,cloth,eye}=p;
  m.lathe(0,0,0,[[0,-.241],[.203,-.178,.264],[.229,.044,.245],[.204,.081,.235],[.237,.128,.243],[.198,.218,.216],[.049,.244],[0,.25]],[coal,metal,black,edge,tone(metal,1.2),metal,edge],IRON,10);
  for(let i=-2;i<=2;i++){
    m.line([.063*i,-.147,.242],[.069*i,.039,.25],.014,ironDark,IRON,5,.026);
    m.line([.063*i,.035,.247],[.063*i,.088,.246],.018,eye,GLOW,4,.016);
  }
  for(let s of [-1,1]){
    m.box(s*.218,-.013,-.013,.064,.241,.226,edge,BRASS,.012);
    if(boss)m.tube([[.194*s,.074,0],[s*.337,.217,-.026],[s*.434,.44,-.05],[s*.347,.639,.076]],[.093,.082,.043,.003],edge,BRASS,7);
  }
  if(boss){
    m.hoop(0,.119,-.29,.533,.065,edge,BRASS,24,6,true);
    for(let j=0;j<14;j++){
      m.local(0,.119,-.291,0,()=>{
        m.box(0,.6,0,.094,.154,.107,edge,BRASS,.013);
        m.box(0,.447,0,.036,.126,.029,eye,GLOW);
      },0,j*TAU/14);
    }
  }
}
function mantle(m,p,queen) {
  const w=queen?.593:.444;
  m.lathe(0,0,0,[[0,-.68],[w,-.732,.357],[w*.983,-.67,.35],[.267,-.239,.218],[.242,.152,.186],[.279,.342,.212],[.285,.449,.268],[.171,.549,.162],[0,.616]],[black,p.edge,p.cloth,tone(p.cloth,1.11),p.metal,p.cloth,p.edge,p.metal],CLOTH,14);
  for(let i=0;i<11;i++){
    const a=TAU*i/11;
    m.local(0,0,0,a,()=>{
      const col=i%2?p.metal:tone(p.cloth,1.19);
      m.sway=.681;
      m.face([[-.069,.12,.201],[.069,.12,.201],[.132,-.576,w-.049],[.019,-.893-m.rand()*.1,w+.063],[-.137,-.614,w-.05]],col,CLOTH,1,0,v());
      m.sway=0;
      m.line([0,-.219,.266],[0,-.761,w+.032],.012,p.edge,BRASS,5,.004);
    });
  }
  m.ball(0,.312,.214,.084,.133,.046,p.eye,GLOW,7,5);
  if(queen)for(let s of [-1,1]){
    m.tube([[s*.214,.459,0],[s*.411,.582,-.102],[s*.661,.599,-.224],[s*.851,.791,-.286]],[.123,.172,.104,.004],p.metal,IRON,6);
    for(let j=0;j<3;j++)m.tube([[s*(.366+j*.093),.524,-.13],[s*(.446+j*.163),.713,-.252],[s*(.461+j*.19),.961,-.14]],[.067,.043,.002],p.edge,BONE,6);
  }
}
function hangingStaff(m,p,queen){
  m.line([0,-.79,0],[0,1.171,0],.041,leather,WOOD,8,.049);
  for(let j=0;j<4;j++)m.cyl(0,.682+j*.094,0,.063,.04,p.edge,BRASS,8);
  m.hoop(0,1.281,0,.198,.036,p.edge,BRASS,14,6,true,1.249);
  m.ball(0,1.29,0,.088,.152,.088,p.eye,GLOW,8,4);
  for(let s of [-1,1])m.tube([[0,1,0],[s*.226,1.1,0],[s*.241,1.336,0],[s*.163,1.65,0]],[.073,.041,.026,.003],p.metal,IRON,6);
  if(queen)m.hoop(0,1.299,0,.286,.038,p.edge,BRASS,12,5,true);
}
function hammer(m,p,boss){
  const {metal,edge,eye}=p;
  m.line([0,0,-.461],[0,0,1.062],.059,leather,WOOD,8,.072);
  for(let i=0;i<6;i++)m.line([0,0,-.311+i*.186],[0,0,-.251+i*.186],.071,edge,BRASS,8);
  m.box(0,0,.932,.427,.691,.479,metal,IRON,.053);
  for(let sign of [-1,1]){
    m.box(0,sign*.318,.934,.491,.153,.558,edge,BRASS,.037);
    m.box(0,sign*.413,.934,.51,.117,.57,ironDark,IRON,.03);
    m.box(sign*.226,0,.964,.061,.428,.328,edge,BRASS,.019);
    m.ball(sign*.259,0,.954,.058,.137,.15,boss?eye:metal,boss?GLOW:IRON,7,4);
  }
}
function foeHumanoid(type,material){
  const root=new T.Group(),body=new T.Group(),torso=new T.Group();
  root.add(body);body.add(torso);
  const mask=masksOfOffice[type],p=mask||celestial[type]||maritime[type]||kits[type],queen=type==='matron',smith=type==='founder';
  const robe=type==='midnight'||type==='astrologer'||type==='owl'||type==='mourner'||queen||type==='witch'||type==='censer',heavy=type==='armiger'||type==='boar'||type==='pilot'||smith||type==='keeper';
  const add=(parent,id,fn,...at)=>part(parent,material,type+id,fn,...at);
  torso.position.y=robe?1.08:.884;
  add(torso,'coat',m=>{
    if(type==='trapper'){
      m.hoop(0,.307,-.336,.346,.043,brass,BRASS,14,5,true);
      for(const sign of [-1,1]){
        m.line([0,.09,-.347],[.237*sign,.428,-.331],.012,leather,WOOD,5);
        m.line([.213*sign,.106,-.365],[0,.494,-.355],.012,leather,WOOD,5);
        m.line([0,.533,-.345],[sign*.27,.991,-.432],.031,p.edge,BRASS,6,.012);
        m.ball(sign*.27,.991,-.432,.041,.057,.043,p.eye,GLOW,6,4);
      }
    }
    if(robe)mantle(m,p,queen);
    else soldier(m,p);
    if(celestial[type])bodyClock(m,p,type);
    if(mask)courtTrain(m,p,type);
    if(heavy){
      for(let j=0;j<3;j++){
        m.box(0,.177+j*.107,.246,.496-j*.037,.085,.102,p.metal,IRON,.012);
        m.box(0,.177+j*.107,.305,.183,.029,.024,p.eye,GLOW);
      }
      for(let s of [-1,1]){
        plate(m,s*.361,.42,0,.243,.289,.282,p.metal,p.edge);
        m.box(s*.401,.535,.0,.231,.099,.37,p.edge,BRASS,.021);
        if(smith)for(let j=0;j<3;j++){
          const u=s*(.173+j*.123);
          m.cyl(u,.624,-.304,.084,.704,p.metal,IRON,8);
          m.cyl(u,.947,-.304,.095,.108,p.edge,BRASS,8);
          m.cyl(u,1.017,-.304,.059,.05,p.eye,GLOW,7);
        }
      }
    }
  });
  const head=add(torso,'skull',m=>{
    if(celestial[type])visor(m,p,type);
    else if(mask)animalMask(m,p,type);
    else if(type!=='pilot'){
      if(heavy)foundryHelm(m,p,smith);
      else wraithHead(m,p,queen,type!=='husk'&&type!=='boatman');
    }
    if(maritime[type])seaHead(m,p,type);
  },0,.684,.043);
  const wheel=type==='pilot'?add(torso,'wheel',shipsWheel,0,.571,-.432):null;
  const arms=[],legs=[];
  for(let s of [-1,1]){
    if(!robe)legs.push(add(body,'leg'+s,m=>{for(let i=0;i<3;i++)boot(m,p,s,i);},s*.146,.861,s*.092));
    arms.push(add(torso,'arm'+s,m=>{gauntlet(m,p,s,false);gauntlet(m,p,s,true);},s*(heavy?.411:.322),.386,0));
  }
  const weapon=add(arms[0],'item',m=>{
    if(celestial[type])spindle(m,p,type);
    else if(mask)maskArm(m,p,type,crossbow);
    else if(maritime[type])riverWeapon(m,p,type);
    else if(heavy)hammer(m,p,smith);
    else if(robe)hangingStaff(m,p,queen);
    else if(type==='trapper')snarePole(m);
    else if(type==='bow')crossbow(m,p.metal,p.edge);
    else sword(m,0x9b867d,p.edge,.936);
  },-.126,-.462,.341);
  const rig={root,body,torso,head,arms,legs,weapon,wheel,robe,heavy,type,cohort:true};
  if(celestial[type])addClockwork(rig,p,add);
  return rig;
}
function poseCohort(r,f,t){
  const {body,torso,arms,legs,head,weapon,robe,heavy,type}=r;
  const {speed=0,step=t*7,slash=0,injury=0,windup=0}=f;
  const gait=Math.sin(step)*speed,hit=Math.sin(slash*Math.PI);
  const breath=.032*Math.sin(t*3.341);
  body.position.y=robe?.102*Math.cos(t*2.17):.073*Math.abs(gait)-hit*.071;
  torso.rotation.set(.071+.16*speed+.21*hit-.179*windup-.241*injury+breath,-.221+gait*.134-.452*windup+.693*hit,.051*gait);
  head.rotation.set(-.148*speed+.036+breath,-.65*torso.rotation.y,injury*.22);
  const ranged=type==='kite'||type==='bow'||type==='trapper';
  for(let i=0;i<2;i++){
    const s=i===0?-1:1;
    if(!robe)legs[i].rotation.set(-.078+s*(.164+.591*gait),.208*s,.087*s+.174*hit*s);
    arms[i].rotation.set(-.102+s*.34*gait,.251*s,.106*s+s*breath);
  }
  if(celestial[type])poseClockwork(r,f,t);
  else if(r.wheel){
    r.wheel.rotation.z=t*.239+1.849*windup+.657*hit;
    arms[0].rotation.x-=windup*.853+hit*.381;
    arms[0].rotation.z-=windup*.651;
    weapon.rotation.set(.407+.516*windup+1.169*hit,-.227,.34+.15*gait);
    arms[1].rotation.x-=windup*1.607;
  }else if(robe){
    arms[0].rotation.x-=windup*.681+hit*.389;
    arms[1].rotation.z+=.477+windup*1.265;
    arms[1].rotation.x-=hit*1.27;
    weapon.rotation.set(.174+windup*.41+hit*.727,.073,-.185);
  }else if(ranged){
    arms[0].rotation.x-=.29+windup*.359+.147*hit;
    weapon.rotation.set(.168+windup*.268-.163*hit,.402,.07+.162*hit);
    body.position.z=-.081*hit;
    arms[1].rotation.set(-.366,-.71,-.336);
  }else{
    arms[0].rotation.x-=windup*1.91+hit*.696;
    arms[0].rotation.z-=.416*windup;
    arms[0].rotation.y+=.831*hit;
    weapon.rotation.set(heavy?.232:.079,-.263,.049);
    if(type==='boar')weapon.rotation.set(.31-.24*windup+1.401*hit,.36+.474*hit,-.218-.531*windup);
  }
}

function wild(type,material){
  const root=new T.Group(),body=new T.Group();root.add(body);
  const add=(parent,id,fn,...at)=>part(parent,material,type+id,fn,...at);
  if(type==='anchor'){
    add(body,'base',m=>{
      m.lathe(0,0,0,[[.63,0],[.669,.16],[.579,.235],[.452,.279],[.406,.426],[.483,.521],[.445,.61],[0,.61]],[lead,brass,ironDark,lead,brass,iron,darkGold],IRON,8);
      for(let i=0;i<4;i++){
        m.local(0,0,0,i*TAU/4,()=>{
          m.tube([[0,.381,.385],[0,.818,.558],[0,1.29,.486],[0,1.494,.37]],[.12,.071,.039,.009],gold,BRASS,6);
        });
      }
    });
    const head=add(body,'orb',m=>{
      m.lathe(0,0,0,[[0,-.491],[.262,-.08],[.267,.125],[0,.547]],[0x9338ce,0xff9bea,0xe67ad9],GLOW,6);
      m.hoop(0,0,0,.375,.041,gold,BRASS,14,5,true,1.671);
    },0,1.237,0);
    return {root,body,head,type,wild:true};
  }
  const spore=type==='spore';
  const skin=spore?0x2e6157:0x674134,eye=spore?0x57fff3:0xff972e;
  add(body,'body',m=>{
    m.ball(0,.673,.013,.407,.407,.673,skin,SKIN,9,6);
    m.ball(0,.734,.264,.429,.421,.42,tone(skin,1.13),SKIN,9,5);
    for(let i=0;i<5;i++){
      const z=.46-.182*i;
      m.tube([[0,.839,z],[0,1.112,z-.07],[0,1.327-i*.062,z-.219]],[.184,.096,.004],spore?0x38897a:0x392327,SKIN,5);
      if(spore)for(let s of [-1,1])m.ball(s*.263,1.138-i*.05,z,.146,.191,.154,i%2?0x75be89:eye,i%2?LEAF:GLOW,7,4);
    }
    m.tube([[0,.674,-.432],[0,.871,-.787],[.072,.73,-1.17],[.143,.396,-1.401]],[.139,.142,.104,.007],skin,SKIN,6);
  });
  const head=add(body,'skull',m=>{
    m.ball(0,0,0,.341,.312,.321,skin,SKIN,8,6);
    m.tube([[0,-.042,.121],[0,-.097,.338],[0,-.116,.518]],[.246,.157,.116],[tone(skin,1.1),coal],SKIN,8);
    for(let s of [-1,1]){
      m.line([s*.103,.03,.324],[s*.252,.097,.193],.027,eye,GLOW,5,.045);
      m.line([s*.189,.14,0],[s*.278,.518,-.163],.143,skin,SKIN,5,.01);
      m.line([s*.163,-.19,.341],[s*.221,.018,.436],.058,bone,BONE,6,.004);
      m.line([s*.154,.193,-.041],[s*.548,.235,-.471],.094,tone(bone,.7),BONE,5,.004);
    }
  },0,.793,.578);
  const legs=[];
  for(let j=0;j<4;j++){
    const s=(j%2)*2-1,k=j<2?1:-1;
    legs.push(add(body,'leg'+j,m=>{
      m.tube([[0,0,0],[s*.096,-.209,k*.136],[s*.156,-.513,-.057],[s*.177,-.653,.103]],[.151,.148,.067,.09],skin,SKIN,6);
      m.ball(s*.18,-.674,.116,.116,.063,.23,tone(skin,.75),SKIN,7,4);
      for(let i=-1;i<=1;i++)m.line([s*.181+i*.061,-.632,.244],[s*.181+i*.076,-.727,.358],.039,bone,BONE,4,.002);
    },s*.245,.737,k*.337));
  }
  return {root,body,head,legs,type,wild:true};
}
function poseWild(r,f,t){
  const {body,legs,head}=r;
  if(r.type==='anchor'){
    head.rotation.y=t*1.311;
    head.position.y=1.238+.116*Math.sin(t*3.084);
    return;
  }
  const k=Math.sin(f.step)*f.speed,spring=Math.sin(f.slash*Math.PI);
  body.rotation.x=.087*k+.16*f.windup-.184*spring;
  body.position.y=.025+.089*Math.abs(k)-.081*f.windup+.174*spring;
  head.rotation.set(.082*Math.sin(t*3.18)+.284*f.injury-.18*f.windup,.08*k,.079*Math.cos(t*1.842));
  for(let i=0;i<4;i++){
    const sign=i<2?-1:1;
    const step=Math.sin(f.step+(i%2?Math.PI:0)+sign*.198);
    legs[i].rotation.x=sign*(step*f.speed*.679+.378*spring+.367*f.windup)+.072;
  }
}
