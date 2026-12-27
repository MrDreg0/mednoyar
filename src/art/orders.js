// Five orders of the bell keepers. Attachments are keyed to the oath, not
// to the weapon. The same meshes are posed in the galleries and in combat.
import {IRON,BRASS,CLOTH,WOOD,GLOW,COAL,BONE,v,tone,tint} from './mesh.js';
import {brass,gold,darkGold,black,lead,ironDark,silver,bone,white,leather} from './palette.js';
import {crest} from './carving.js';
import {TAU,clamp} from '../math.js';

const sides=[-1,1], ink=0x171521, flax=0xe4cca1, saffron=0xb24d1e, fern=0x587034;
const orders={
  pilgrim:[0x898a9e,0xa01c2a,0xda9340,0xff7737],
  mage:[0x557a87,0x264c87,0xd59a50,0x86f8ff],
  lance:[0xb4713b,0x10737c,0xe9b468,0x78ffe7],
  scout:[0x79503c,0x3c642e,0xc78945,0xf4df70],
  monk:[0x6c4652,0xdcc398,0xd99136,0xff9828]
};
export function livery(vow,rank){
  const [metal,cloth,ed,light]=orders[vow];
  const finish=[metal,tint(metal,0x683723,.15),tint(metal,0x628994,.26),
    tint(metal,0x452257,.34),tint(metal,0x9a572d,.4)][rank];
  return {vow,rank,metal:finish,cloth:tone(cloth,1+rank*.044),edge:rank>2?gold:ed,light};
}

function crestedHelmet(m,p){
  const {metal,cloth,edge,rank}=p;
  // Fluted conical casque set with a ridge and two ivory vanes.
  m.lathe(0,0,0,[[0,-.226],[.202,-.213,.188],[.235,-.076,.214],[.225,.027,.229],
    [.243,.046,.243],[.235,.099,.235],[.182,.214,.193],[.112,.266],[.045,.331],[0,.451]],
    [lead,metal,ink,edge,edge,metal,tone(metal,1.27),metal,edge],IRON,12);
  for(let j=0;j<8;j++)m.local(0,0,0,j*TAU/8,()=>{
    m.tube([[0,.082,.242],[0,.211,.201],[0,.272,.115],[0,.352,.041]],[.011,.014,.009,.004],edge,BRASS,5);
  });
  for(const s of sides){
    m.tube([[s*.213,.014,.016],[s*.218,-.106,.006],[s*.213,-.222,-.079],[s*.206,-.26,-.134]],
      [.061,.078,.081,.022],[edge,metal,edge],IRON,6);
    for(let i=0;i<3;i++){
      const q=i*.07;
      m.tube([[s*.202,.014,-.007],[s*(.303+q*.38),.102,-q*.82],[s*(.352+q*.52),.251-q*.6,-.087-q],
        [s*(.382+q*.5),.485-q*1.54,-.206-q*1.57]],[.045,.072-i*.006,.048,.002],
        [edge,rank>1?silver:flax,i===0?white:bone],BONE,5);
    }
    m.ball(s*.248,.043,.028,.058,.062,.055,edge,BRASS,8,4);
    m.line([s*.048,-.036,.221],[s*.142,-.021,.179],.013,p.light,COAL,6,.008);
    m.line([0,.04,.253],[s*.16,.075,.173],.016,edge,BRASS,5);
  }
  m.tube([[0,.134,.222],[0,.014,.257],[0,-.148,.226]],[.018,.038,.017],edge,BRASS,5);
  m.sway=q=>clamp(-q.z*1.6);
  m.tube([[0,.302,0],[0,.38,-.108],[.02,.316,-.283],[.06,.117,-.432],[.087,-.23,-.512]],
    [.052,.081,.091,.069,.003],[edge,tone(cloth,1.65),cloth,cloth],CLOTH,8);
  m.sway=0;
}
function huntsman(m,p){
  const c=p.cloth;
  // A weathered green hood. The beak is a split, burnished brass mask.
  m.lathe(0,0,0,[[0,-.237],[.29,-.209,.245,0,-.047],[.247,-.042,.251,0,-.026],[.241,.113,.247],
    [.192,.22,.208,0,-.013],[.083,.297,.181,0,-.064],[0,.29,0,0,-.249]],
    [ink,tone(c,.79),c,tone(c,1.14),c,fern],CLOTH,11);
  m.ball(0,-.009,.151,.187,.216,.127,ink,CLOTH,10,6);
  for(const s of sides){
    m.tube([[s*.237,-.18,.082],[s*.193,-.089,.209],[s*.197,.093,.212],[s*.122,.158,.249],[0,.109,.311]],
      [.053,.044,.063,.058,.031],[c,fern,tone(c,1.36),fern],CLOTH,6);
    m.tube([[s*.156,.061,.245],[s*.069,.034,.282],[0,.069,.293]],[.01,.025,.008],p.edge,BRASS,5);
    m.line([s*.043,.006,.279],[s*.134,.021,.251],.012,p.light,COAL,5,.006);
    m.face([[0,.042,.304],[s*.185,-.058,.259],[s*.095,-.132,.231],[0,-.196,.349]],s<0?0xb46731:p.edge,BRASS,1,0,v());
    m.line([0,-.198,.351],[s*.179,-.057,.26],.01,darkGold,BRASS,4);
  }
  // A pair of barred flight feathers pinned to one temple.
  for(const i of [0,1]){
    const k=i*.086;
    m.tube([[.21,.018,.028],[.258+k,.17,-.013],[.347+k,.375-k,-.117],[.391+k,.523-k*2,-.273]],
      [.014,.055,.068,.002],[gold,i?fern:flax,i?0x96b158:saffron],CLOTH,5);
    m.line([.222,.009,.083],[.352+k,.375-k,-.067],.009,p.edge,BRASS,4,.003);
  }
  m.ball(.226,.071,.116,.041,.05,.047,p.edge,BRASS,7,4);
}
function hierophant(m,p){
  m.lathe(0,.008,-.03,[[0,-.247],[.281,-.222,.211],[.225,-.117,.224],[.222,.057,.223],
    [.171,.214,.186],[.074,.292,.136],[0,.312]],[ink,p.cloth,flax,p.cloth,flax,gold],CLOTH,12);
  // A fired porcelain face without a mouth, bisected by a gold tear.
  m.lathe(0,-.013,.078,[[0,-.202,.012,0,.087],[.102,-.16,.117,0,.048],[.169,-.066,.166],
    [.18,.055,.176],[.141,.134,.139],[0,.172]],[gold,0x9d745e,flax,white,gold],BONE,10);
  for(const s of sides){
    m.tube([[s*.239,-.238,.054],[s*.209,-.085,.139],[s*.19,.063,.172],[s*.131,.132,.178],[0,.162,.193]],
      [.074,.051,.045,.039,.025],[p.cloth,saffron,saffron,gold],CLOTH,7);
    m.tube([[s*.024,.003,.251],[s*.092,.008,.237],[s*.159,.056,.178]],[.014,.03,.002],ink,IRON,5);
    m.ball(s*.074,.007,.246,.021,.014,.015,p.light,GLOW,6,3);
    m.line([s*.083,-.016,.23],[s*.055,-.138,.217],.01,0x88372a,CLOTH,4,.004);
  }
  m.tube([[0,.141,.204],[0,.056,.259],[0,-.045,.268],[0,-.189,.224]],[.016,.037,.019,.004],gold,BRASS,5);
  m.ball(0,.137,.237,.039,.065,.032,0xc53d19,COAL,6,4);
}
export function headdress(m,p,base){
  if(p.vow==='scout')return huntsman(m,p);
  if(p.vow==='lance')return crestedHelmet(m,p);
  if(p.vow==='monk')return hierophant(m,p);
  base(m,p);
  if(p.vow==='pilgrim'&&p.rank<3){
    m.cyl(0,.259,-.098,.063,.092,p.edge,BRASS,7,.048);
    for(let j=-1;j<=1;j++){
      m.sway=q=>clamp(-q.z*.93);
      m.tube([[0,.277,-.105],[j*.029,.387,-.136],[j*.058,.382,-.284],[j*.081,.262,-.443],[j*.087,.042,-.502]],
        [.029,.064,.078,.042,.003],[p.cloth,tone(p.cloth,1.54+j*.15),p.cloth,p.cloth],CLOTH,6);
    }
    m.sway=0;
  }
}

function bolts(m,p){
  m.local(.121,.258,-.32,-.21,()=>{
    m.cyl(0,0,0,.139,.862,leather,WOOD,10,.158);
    for(const y of [-.427,-.215,.284,.421])m.cyl(0,y,0,y>.1?.163:.149,.04,p.edge,BRASS,10);
    for(let j=0;j<6;j++){
      const a=TAU*j/6,x=Math.cos(a)*.096,z=Math.sin(a)*.096;
      const y=.63+.078*Math.cos(10*j);
      m.line([x,.405,z],[x*1.16,y+.11,z*1.16],.013,flax,WOOD,5);
      m.tube([[x,.493,z],[x*1.07,y,z*1.09],[x*1.14,y+.085,z*1.16]],[.012,.05,.044],
        [j%2?fern:0x984225,j%2?bone:flax],CLOTH,4);
    }
  },-.15,-.617);
}
function bandolier(m,p){
  m.tube([[-.207,.449,.138],[-.141,.36,.211],[.023,.215,.23],[.219,.054,.136]],[.066,.063,.059,.045],leather,WOOD,5);
  for(let i=0;i<4;i++){
    const x=-.15+i*.067,y=.357-i*.06;
    m.local(x,y,.255-Math.abs(x)*.225,0,()=>{
      m.cyl(0,0,0,.023,.127,i===1?p.edge:darkGold,BRASS,5);
      m.ball(0,.061,0,.023,.034,.023,i===1?gold:bone,BONE,6,3);
    },0,-.77);
  }
}
function beads(m,p){
  for(let i=0;i<14;i++){
    const a=(i/13-.5)*Math.PI;
    m.ball(Math.sin(a)*.277,.463-.263*Math.cos(a),.062+.216*Math.cos(a),.036,.039,.036,
      i===6||i===7?gold:i%2?0x612824:darkGold,BRASS,6,4);
  }
  m.hoop(0,.124,.269,.059,.013,p.edge,BRASS,12,5,true);
  m.line([0,.158,.272],[0,-.105,.235],.017,0xaf3724,CLOTH,6,.037);
}
export function coatOfOffice(m,p,base){
  const {vow,edge,metal,cloth,rank}=p;
  if(vow==='pilgrim'||vow==='mage')return base(m,p);
  const scout=vow==='scout',monk=vow==='monk',len=monk?.661:scout?.24:.374;
  // Folded tunic with a flared hem and broad belt.
  const fabric=scout?0x593326:monk?p.cloth:0x20596b;
  m.lathe(0,0,0,[[0,-len],[monk?.416:.339,-len,.286],[monk?.407:.338,.038-len,.28],
    [.242,-.008,.195],[.221,.115,.176],[.285,.339,.222],[.232,.467,.176],[0,.489]],
    [ink,monk?saffron:edge,fabric,ink,scout?0x6e4533:fabric,metal,metal],CLOTH,12);
  m.lathe(0,.039,0,[[.261,-.058,.207],[.254,-.026,.212],[.248,.05,.195],[.238,.069,.191]],
    [edge,monk?saffron:leather,edge],WOOD,12);
  if(monk){
    for(const s of sides){
      m.tube([[s*.159,.488,.132],[s*.107,.291,.215],[s*.055,.05,.173],[s*.108,-.295,.239],[s*.14,-.583,.262]],
        [.065,.052,.05,.062,.072],[saffron,0xbc501e,saffron,0xa2401d],CLOTH,5);
      m.line([s*.135,-.559,.301],[s*.156,-.681,.321],.032,gold,BRASS,5,.009);
    }
    beads(m,p);
  }else if(scout){
    bandolier(m,p);bolts(m,p);
    for(const s of sides){
      m.box(s*.242,-.018,.042,.123,.187,.178,leather,WOOD,.022);
      m.box(s*.258,.014,.057,.127,.064,.181,edge,BRASS,.009);
    }
  }else{
    for(let row=0;row<6;row++){
      const y=row<3?.14+row*.087:-.066-(row-3)*.097;
      const radius=.267+(row%3)*.029;
      for(let j=-3;j<=3;j++)m.local(0,y,0,j*.403+(row%2?.093:-.089),()=>{
        m.lathe(0,0,radius*.81,[[0,-.079],[.056,-.052,.03],[.066,.021,.035],[.054,.06,.019],[0,.061]],
          [edge,edge,tone(metal,.97+row*.05),metal],BRASS,6);
      });
    }
  }
  const c=monk?saffron:cloth;
  m.lathe(0,.462,0,[[.319,-.089,.211],[.337,-.049,.226],[.316,.028,.209],[.262,.088,.219],[.184,.114,.182]],
    [tone(c,.61),c,tone(c,1.23),c],CLOTH,12);
  for(const s of sides){
    m.ball(s*.226,.448,.16,.059,.057,.037,edge,BRASS,7,4);
    if(rank>0)m.ball(s*.226,.448,.191,.032,.034,.021,rank>2?p.light:metal,rank>2?GLOW:IRON,6,4);
  }
}
export function sleeve(m,p,s,gauntlet,lower){
  if(p.vow==='pilgrim'||p.vow==='lance'){
    gauntlet(m,p,s,lower);
    if(lower)return;
    if(p.vow==='lance'){
      for(let j=0;j<3;j++)m.tube([[s*.021,.024-j*.046,.144],[s*.19,.048-j*.044,.066],[s*.317-j*.018*s,.129-j*.069,-.012]],
        [.028,.08-j*.011,.004],j%2?bone:gold,BRASS,6);
    }
    return;
  }
  const scout=p.vow==='scout',mage=p.vow==='mage';
  const c=mage?p.cloth:scout?leather:flax;
  if(lower){
    m.tube([[s*.086,-.311,.051],[s*.099,-.354,.114],[s*.12,-.426,.235],[s*.123,-.464,.308]],
      [.115,mage?.164:.131,mage?.172:.112,.094],[p.edge,mage?c:p.metal,p.edge],scout?WOOD:CLOTH,9);
    m.ball(s*.127,-.49,.346,.093,.108,.101,leather,WOOD,9,5);
    for(let j=0;j<3;j++)m.line([s*.186,-.449-j*.035,.308],[s*.186,-.469-j*.029,.389],.025,p.metal,IRON,5);
    return;
  }
  m.tube([[0,.06,0],[s*.031,-.081,0],[s*.064,-.239,.037],[s*.086,-.331,.065]],
    [.115,.155,.121,.105],[tone(c,1.25),c,tone(c,.83)],CLOTH,8);
  const heavy=scout&&s<0;
  m.lathe(0,0,0,[[.176,-.154,.193],[.184,-.115,.203],[heavy?.229:.165,.063,.178],[.094,.113,.113],[0,.134]],
    [p.edge,heavy?p.metal:p.cloth,heavy?p.edge:tone(c,1.16),c],CLOTH,10);
  for(let j=0;j<p.rank;j++)m.ball(s*.173,-.058,j*.062-.092,.028,.037,.023,p.edge,BRASS,6,3);
  if(!scout)m.hoop(s*.014,-.121,0,.184,.012,p.edge,BRASS,10,4,false,1.09);
}
export function mantle(m,p,cloak){
  if(p.vow==='pilgrim'||p.vow==='mage')return cloak(m,p.cloth,p.edge,p.vow==='mage'?1.063:1.25);
  const scout=p.vow==='scout',monk=p.vow==='monk';
  const length=scout?.552:monk?1.242:1.123;
  // A single shoulder-cape for the hunter. Two long battle standards for
  // the lancer and an unbleached stole for the keeper of the sun.
  for(const side of scout?[-1]:sides){
    const c=monk?saffron:p.cloth;
    for(let j=0;j<8;j++){
      const pos=(i,k)=>{
        const a=i/8,t=k/6;
        const width=scout?.521:monk?.17:.284;
        const x=(monk?.144:.089)+a*width;
        const hem=length-(monk?0:Math.abs(a-.5)*.39);
        return [side*(x*(scout?.66+t*.51:.75+t*.46)+t*t*.112),-hem*t,
          -.163-.132*t-.254*t*t+.052*Math.cos(a*7+t*3)];
      };
      for(let k=0;k<6;k++){
        const trim=j===0||j===7||k===5;
        m.sway=q=>clamp(-q.y/length)**2;
        m.face([pos(j,k),pos(j+1,k),pos(j+1,k+1),pos(j,k+1)],trim?tint(c,p.edge,.65):tone(c,.94+.25*Math.sin(j)),CLOTH);
      }
    }
  }
  m.sway=0;
}

function shield(m,p){
  const rim=[[0,.354,.063],[.284,.228,-.028],[.235,-.128,-.036],[0,-.476,.039],[-.235,-.128,-.036],[-.284,.228,-.028]];
  const boss=[0,-.011,.134];
  for(let j=0;j<6;j++){
    const a=rim[j],b=rim[(j+1)%6];
    m.face([a,b,boss],j%2?0x6b1a1b:0x882124,IRON);
    m.face([b,a,[0,0,.083]],leather,WOOD);
    m.line(a,b,.031,p.edge,BRASS,6);
    m.ball(...a,.038,.036,.037,gold,BRASS,6,4);
  }
  m.line([0,.345,.065],[0,-.438,.049],.035,darkGold,BRASS,6);
  crest(m,0,.018,.159,.294,gold,BRASS,.051);
  m.ball(0,.01,.16,.046,.046,.026,p.light,COAL,7,4);
}
function nimbus(m,p){
  for(const radius of [.331,.401])m.hoop(0,0,0,radius,.018,p.edge,BRASS,30,5,true);
  for(let j=0;j<22;j++){
    const x=Math.sin(j*TAU/22),y=Math.cos(j*TAU/22),r=j%2?.452:.55;
    m.line([x*.321,y*.321,0],[x*.405,y*.405,0],.021,j%2?darkGold:gold,BRASS,5);
    m.line([x*.398,y*.398,0],[x*r,y*r,0],j%2?.017:.033,j%2?gold:0xffab38,j%2?BRASS:COAL,5,.001);
    if(j%2===0)m.ball(x*.369,y*.369,.018,.018,.018,.024,p.light,GLOW,5,3);
  }
}
function astrolabe(m,p){
  m.hoop(0,0,0,.128,.014,gold,BRASS,14,4,true);
  m.hoop(0,0,0,.161,.013,p.edge,BRASS,14,4);
  m.ball(0,0,0,.068,.111,.069,p.light,GLOW,7,4);
  for(const s of sides)m.ball(.145*s,0,0,.027,.028,.028,white,COAL,6,3);
}
export function insignia(r,add,p){
  const {torso,wrists,gear}=r;
  if(p.vow==='monk')r.halo=add(torso,'halo',m=>nimbus(m,p),0,.774,-.304);
  if(p.vow==='mage')r.orb=add(wrists[1],'orb',m=>astrolabe(m,p),.118,-.215,.469);
  if(p.vow==='pilgrim'&&gear==='sword')r.shield=add(wrists[1],'shield',m=>shield(m,p),.114,.144,.019);
}
export function officePose(r,t,gait,swing){
  if(r.shield)r.shield.rotation.set(.11+.064*Math.cos(2*t),.521-.33*swing,-.163);
  if(r.halo){
    r.halo.rotation.z=.067*t;
    r.halo.position.y=.773+.012*Math.sin(2.218*t);
  }
  if(r.orb){
    r.orb.position.set(.005+.046*Math.sin(t),.271+.036*Math.sin(3*t),.128+.092*swing);
    r.orb.rotation.set(.4+.4*Math.sin(3*t),t*1.74,.37+t*.38);
  }
  if(r.vow==='scout'){
    r.body.rotation.x+=.093;r.body.position.y-=.042;
    r.head.rotation.x-=.101;
    r.cape.rotation.z+=.14*Math.sin(t*3);
  }
  if(r.vow==='lance'){
    r.torso.rotation.y-=.127;
    r.body.rotation.x-=.043;
    r.head.rotation.y+=.094;
  }
  if(r.vow==='monk'){
    r.body.rotation.x-=.052;
    r.head.rotation.z+=.035*Math.sin(t*3.26);
  }
}
