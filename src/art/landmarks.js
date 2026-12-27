import {Batch,v,tone,tint,STONE,WOOD,LEAF,IRON,BRASS,GLOW,COAL,CLOTH} from './mesh.js';
import {brazier,pillar,arch} from './masonry.js';
import {standard,chain,crest} from './carving.js';
import {brass,copper,gold,ironDark,black,darkGold,bark,ash,bone} from './palette.js';
import {TAU,rng} from '../math.js';

function monument(m,theme){
  const c=theme.trim;
  m.block(0,.164,0,1.48,.343,1.412,c,.041,.013);
  m.block(0,.431,0,1.194,.209,1.264,theme.wall,.034,.013);
  m.lathe(0,.464,0,[[.632,0],[.612,.101],[.411,1.214],[.48,1.47],[.269,1.738],[0,1.811]],c,STONE,10);
  for(let s of [-1,1]){
    for(let j=0;j<5;j++){
      const a=s*(.21+j*.071);
      m.tube([[a,.605,.324],[a*.793,.989,.307],[a*.744,1.68,.215]],[.098,.093,.061],tone(c,.874+j*.038),STONE,5);
    }
    m.tube([[s*.387,1.83,.014],[s*.473,1.346,.218],[s*.086,1.534,.496]],[.216,.177,.093],c,STONE,7);
    for(let j=0;j<6;j++){
      const h=.33*j;
      m.tube([[s*.314,1.1+j*.135,-.194],[s*(.541+.092*j),1.484+h*.61,-.293],[s*(.541+.135*j),1.674+h,-.377]],[.172,.113,.009],tone(c,1.03-.044*j),STONE,6);
    }
  }
  m.ball(0,2.351,.067,.347,.431,.348,c,STONE,10,7);
  m.ball(0,2.268,.211,.246,.307,.237,tone(c,.446),STONE,8,5);
  m.hoop(0,2.487,-.197,.502,.038,brass,BRASS,19,6,true);
  m.line([0,.619,.526],[0,1.462,.523],.081,ash,STONE,5);
  m.line([0,1.599,.524],[0,1.902,.522],.04,brass,BRASS);
  m.line([-.275,1.55,.531],[.275,1.55,.531],.041,brass,BRASS);
  m.ball(0,1.918,.534,.065,.065,.065,gold,BRASS,6,4);
}
function willow(m,theme) {
  const c=theme.wall,wood=0x3e3536,r=m.rand;
  m.lathe(0,0,0,[[.923,.005],[.866,.106],[.776,.147],[.796,.316],[.881,.37],[.895,.458],[0,.427]],[c,theme.trim,c,c,theme.trim,0x242427],STONE,11);
  m.tube([[0,.273,0],[-.24,.982,-.132],[-.11,1.635,.132],[.26,2.18,-.079],[.316,2.989,-.218]],[.392,.191,.237,.107,.033],wood,WOOD,8);
  for(let i=0;i<7;i++){
    const a=i*TAU/7,d=r.range(.868,1.538),h=r.range(2.61,3.658);
    m.local(0,0,0,a,()=>{
      m.tube([[0,1.436,0],[.439,1.94,-.068],[d*.68,h-.214,.216],[d,h,-.1]],[.156,.082,.058,.009],wood,WOOD,6);
      m.tube([[.04,.619,.09],[.54,.566,0],[.842,.519,-.13],[.988,.086,-.22]],[.188,.136,.084,.019],wood,WOOD,6);
      for(let j=0;j<7;j++){
        const y=r.range(h-.276,h+.182),x=d*r.range(.59,1.17),z=r.range(-.255,.399);
        const col=tone(r.pick([0x19524d,0x416458,0x2b7265]),r.range(.683,1.423));
        m.tube([[d*.68,h-.214,.216],[x*.96,y-.07,z+.06],[x,y,z]],[.033,.021,.004],wood,WOOD,4,false);
        m.sway=p=>.27+Math.min(1,Math.max(0,(y-p.y)*.586));
        // Leaves form overlapping sprays, with drooping catkins at the edges.
        for(let k=0;k<11;k++){
          const ang=k*2.4,dx=Math.sin(ang),dz=Math.cos(ang);
          const reach=r.range(.18,.544),height=r.range(-.266,.054),w=r.range(.077,.159);
          const start=[x,y,z],end=[x+dx*reach,y+height,z+dz*reach];
          const q=[x+dx*reach*.56,y+height*.29+.081,z+dz*reach*.56];
          for(const sign of [-1,1]){
            const edge=[q[0]+dz*w*sign,q[1]-.037,q[2]-dx*w*sign];
            m.face([start,q,end,edge],tone(col,r.range(.868,1.483)),LEAF);
          }
        }
        const len=r.range(.52,1.82);
        const at=t=>[x+.22*t+.051*Math.sin(t*5.64),y-len*t,z-.081*t];
        m.tube([at(0),at(.41),at(.77),at(1)],[.019,.014,.014,.004],tone(col,1.17),LEAF,4,false);
        for(let k=0;k<10;k++){
          const [x1,yy,z1]=at(k/10),side=k%2?1:-1;
          m.face([[x1,yy,z1],[x1+side*.112,yy-.093,z1+.051],[x1+side*.089,yy-.246,z1+.011],[x1+.03,yy-.095,z1-.053]],tone(col,r.range(.79,1.645)),LEAF);
        }
        if(j%4===0)m.ball(...at(1),.035,.073,.036,j?0xfde7ab:theme.rune,GLOW,5,3);
        m.sway=0;
      }
    });
  }
}
import {capstan,lighthouse} from './harbor.js';
function crucible(m,theme) {
  m.lathe(0,0,0,[[.904,0],[.846,.152],[.678,.31],[.643,.457],[.780,.754],[.904,1.354],[.918,1.469],[.772,1.507],[.661,1.257],[0,1.271]],[theme.wall,theme.trim,ironDark,copper,ironDark,brass,copper,black,theme.rune],IRON,12);
  m.cyl(0,1.36,0,.731,.014,theme.rune,GLOW,12);
  for(let i=0;i<8;i++)m.local(0,0,0,i*Math.PI/4,()=>{
    m.line([.641,.469,0],[.914,1.446,0],.068,darkGold,BRASS,5);
    m.cyl(.684,1.346,0,.045,.151,0xff670d,GLOW,6);
    m.tube([[.514,1.234,0],[.885,1.599,.016],[.957,1.671,-.041],[1.022,2.127,-.066]],[.089,.12,.077,.015],ironDark,IRON,6);
  });
}
export function features(m,room,theme,scene){
  m.tag=1;
  for(const f of room.features||[]){
    const {x,z,scale:s}=f;
    m.local(x,0,z,f.yaw-.46,()=>{
      if(f.type==='shrine'){
        pillar(m,0,0,0,1.081,.649,theme.wall);
        m.lathe(0,1.069,0,[[.421,0],[.391,.079],[.519,.192],[.502,.268],[0,.267]],[ironDark,brass,darkGold,black],BRASS,10);
        m.cyl(0,1.35,0,.447,.024,0xf6231b,COAL,10);
        m.hoop(0,1.839,0,.417,.039,brass,BRASS,17,5,true);
        m.lathe(0,1.814,0,[[0,-.26],[.127,.065],[0,.28]],[0xfe3942,0xf5a688],GLOW,5);
        m.box(0,1.468,0,.075,.267,.064,gold,BRASS,.009);
      }else if(f.type==='statue')monument(m,theme);
      else if(f.type==='willow')willow(m,theme);
      else if(f.type==='beacon')lighthouse(m,theme);
      else if(f.type==='capstan')capstan(m);
      else if(f.type==='crucible')crucible(m,theme);
      else if(f.type==='rubble'){
        const h=m.rand.range(.731,1.68);
        pillar(m,0,0,0,h,1.101,theme.wall,1,false);
        for(let j=0;j<6;j++)m.local(m.rand.range(-.552,.635),m.rand.range(h-.33,h-.14),m.rand.range(-.6,.6),m.rand()*TAU,()=>{
          m.block(0,0,0,.384,.31,.416,tone(theme.trim,m.rand.range(.71,1.36)),.042,.073);
        },m.rand.range(-.421,.417),.204);
      }else if(f.type==='column'){
        pillar(m,0,0,0,2.333*s,1.026,theme.trim,2);
        m.cyl(0,2.386*s,0,.817,.223,theme.wall,STONE,8,.738);
        m.cyl(0,2.579*s,0,.616,.329,theme.trim,STONE,8,.451);
        m.cyl(0,2.812*s,0,.413,.317,ironDark,IRON,9,.286);
        m.cyl(0,2.948*s,0,.347,.132,brass,BRASS,9,.427);
      }else if(f.type==='standard'){
        pillar(m,0,0,0,.717,.555,theme.wall);
        m.cyl(0,1.927,0,.064,3.424,ironDark,IRON,8);
        m.cyl(0,3.769,0,.151,.672,brass,BRASS,6,.006);
        standard(m,0,3.194,.117,0,1.266,2.071,theme);
      }
    });
    if(f.type==='beacon')scene.lanterns.push({x,z,y:2.39});
    if(f.type==='column')scene.lamps.push({x,z,y:3.063*s,size:.81,color:theme.fire});
    if(f.type==='crucible')scene.lamps.push({x,z,y:1.377,size:1.82,color:theme.fire});
    scene.shadows.push([x,z,1.74*f.r,1.74*f.r,.827]);
  }
  m.tag=0;
}

