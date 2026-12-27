import * as T from 'three';
import {clamp,TAU} from '../math.js';

// Solve in the parent's rest space, so armor stays rigid and both a steel
// elbow and a fabric sleeve keep their lengths. The pole chooses which way
// the joint folds. The wrist/sole can then rotate independently at contact.
const point=()=>new T.Vector3();
const axis=point(),elbow=point(),tmp=point(),end=point(),dir=point(),pole=point(),goal=point();
const local=new T.Quaternion(),parent=new T.Quaternion(),orientation=new T.Quaternion();
const euler=new T.Euler(0,0,0,'YXZ');
function reach(start,mid,tip,pole,target,frame){
  parent.copy(frame).invert();
  axis.copy(target).applyQuaternion(parent).sub(start.position);
  const a=mid.position.length(),b=tip.position.length();
  const length=clamp(axis.length(),Math.abs(a-b)+.0001,a+b-.0001);
  if(axis.lengthSq()<1e-9)axis.set(0,-1,0);
  axis.normalize();
  const d=(a*a-b*b+length*length)/(2*length);
  pole.applyQuaternion(parent);
  pole.addScaledVector(axis,-pole.dot(axis));
  if(pole.lengthSq()<1e-8)pole.set(0,1,0).cross(axis);
  if(pole.lengthSq()<1e-8)pole.set(1,0,0);
  elbow.copy(axis).multiplyScalar(d).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,a*a-d*d)));
  end.copy(axis).multiplyScalar(length).sub(elbow);
  start.quaternion.setFromUnitVectors(tmp.copy(mid.position).normalize(),elbow.normalize());
  local.setFromUnitVectors(tmp.copy(tip.position).normalize(),end.normalize());
  mid.quaternion.copy(start.quaternion).invert().multiply(local);
  tip.quaternion.copy(local).invert().multiply(parent);
}
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const pulse=(p,a,b,c)=>ease((p-a)/(b-a))*(1-ease((p-b)/(c-b)));
export function spin(k){
  if(!k?.tech&&!k?.third)return 0;
  const q=clamp(k.elapsed/k.length);
  return TAU*(k.tech?2:1)*(.6*q+.4*ease(q));
}
function gait(r,i,f){
  const {body,legs,knees,feet}=r;
  const {travel=0,speed=0,step=0,roll=0}=f;
  const sign=i?1:-1;
  const phase=((step/TAU+i*.5)%1+1)%1;
  const evade=Math.sin(roll*Math.PI);
  const stride=speed*(1-evade);
  // The planted boot travels back at the speed of the floor. Its heel
  // comes up first, the knee swings, then the toe flattens for landing.
  const land=.324;
  const u=clamp((phase-land)/(1-land));
  const run=phase<land?.405-phase*2.5:-.405+.81*ease(u);
  const swing=Math.sin(Math.PI*u);
  const lift=(.153+.077*(1-u))*swing*stride;
  const reachZ=run*stride;
  const dx=Math.sin(travel),dz=Math.cos(travel);
  const x=sign*(.201+.111*evade)+dx*reachZ;
  const z=sign*(.112*(1-stride)+.241*evade)+dz*reachZ;
  goal.set(x,.093+lift,z).sub(body.position);
  reach(legs[i],knees[i],feet[i],pole.set(sign*.24+dx*.55,0,.986+dz*.38),goal,body.quaternion);
  const pitch=swing*(.211+.482*Math.cos(Math.PI*u))*stride;
  feet[i].quaternion.multiply(orientation.setFromEuler(euler.set(pitch,sign*.156+dx*dz*.61*stride,0)));
}

function hand(r,i,x,y,z,flare=0){
  goal.set(x,y,z).sub(r.body.position).applyQuaternion(parent.copy(r.body.quaternion).invert());
  goal.sub(r.torso.position).applyQuaternion(r.body.quaternion);
  reach(r.arms[i],r.elbows[i],r.wrists[i],pole.set((i?1:-1)*(.47+flare),-.87,-.531),goal,
    orientation.multiplyQuaternions(r.body.quaternion,r.torso.quaternion));
}
function grip(r,pitch,yaw,twist){
  // The tip frames cancel both the upper body and arm rotations.
  r.weapon.rotation.set(pitch,yaw,twist,'YXZ');
  return dir.set(0,0,1).applyQuaternion(r.weapon.quaternion);
}

function portrait(r,t){
  const {legs,arms,body,torso,cape,head}=r;
  body.position.set(0,.017*Math.sin(t*3.13),0);
  body.rotation.set(0,0,0);
  torso.rotation.set(.057+.021*Math.cos(t*2.452),-.159,0);
  for(let i=0;i<2;i++){
    const sign=i?1:-1;
    legs[i].rotation.set(-.077+sign*.096,sign*.17,sign*.09);
    arms[i].rotation.set(-.058-sign*.027,sign*.14,sign*(.137+.051*Math.cos(3.04*t)));
    for(const joint of [r.elbows[i],r.wrists[i],r.knees[i],r.feet[i]])joint.quaternion.identity();
  }
  head.rotation.set(-.055+.03*Math.sin(2.63*t),.116,0);
  cape.rotation.set(.123+.036*Math.sin(t*3.3),.024,0);
  if(r.gear==='staff'){
    torso.rotation.y=-.183;
    arms[0].rotation.set(-.227,-.335,-.37);
    arms[1].rotation.set(-.331,-.35,-.17);
  }
}
export function dance(r,f,t,officePose){
  if(f.portrait){
    portrait(r,t);officePose(r,t,0,0);return;
  }
  const {speed=0,step=0,slash=0,roll=0,side=1,injury=0,tech=false,third=false,chant=0}=f;
  const {body,torso,cape,head,gear}=r;
  const bow=gear==='crossbow',pike=gear==='pike',staff=gear==='staff';
  const whirl=gear==='sword'&&(tech||third);
  const evade=Math.sin(roll*Math.PI);
  const gaitWave=Math.cos(step+.21)*speed;
  const breath=Math.sin(t*2.716);
  const crouch=evade*.284,run=speed*(1-evade);
  const active=pulse(slash,0,.154,1);
  const pull=pulse(slash,0,.109,.287);
  const hit=tech&&pike?pulse(slash,0,.15,.482)+pulse(slash,.436,.69,1):pulse(slash,.086,.268,.846);
  const follow=pulse(slash,.248,.47,1);
  const sweep=(follow*.676+hit*.274-pull*.713)*side;
  const recoil=tech&&bow?pulse(slash,.07,.156,.447)+pulse(slash,.473,.583,.971):pulse(slash,.221,.328,.753);
  const cast=Math.sin(Math.PI*chant);
  const lift=Math.max(active,cast);
  const brace=whirl?active:bow?recoil*.61:staff?lift*.39:hit;
  const rise=-.04-.059*run-.036*Math.sin(step*2+.47)*run+.011*breath;
  body.position.set(.047*gaitWave,rise-crouch-.071*brace,.041*brace+.108*evade);
  body.rotation.set(.036+.11*run+.474*evade-.153*injury-(bow?.113*recoil:0),0,-.045*gaitWave+.17*evade);
  const twist=gear==='sword'&&!whirl?sweep:pike?hit*.292:bow?-.264:staff?.29*lift:0;
  torso.rotation.set(.034+.036*run+.157*brace+.018*breath,-.121+.143*gaitWave+twist,.04*gaitWave-.134*injury-.054*brace);
  head.rotation.set(-body.rotation.x*.593-.044+.035*Math.cos(2.773*t)-.101*cast,-torso.rotation.y*.763,-gaitWave*.084);
  cape.rotation.set(.117+.46*run+.044*Math.sin(t*3.716)+.674*evade+.278*brace,
    -.418*torso.rotation.y-(whirl?.785*active:0),Math.sin(step-.632)*speed*.169+.18*sweep);
  officePose(r,t,gaitWave,lift);
  gait(r,0,f);gait(r,1,f);
  r.weapon.position.set(0,0,0);
  const chest=.925+.029*breath-crouch*.92;
  if(bow||pike){
    const yaw=pike?.216-.124*hit+.114*pull:.146-.066*recoil;
    const pitch=pike?-.267-.119*pull+.214*hit:-.028-.189*recoil+.083*gaitWave*(1-active);
    const x=pike?-.237-.076*pull:-.142;
    const y=chest+(pike?.089+.064*hit:.219+.066*active)-.037*gaitWave;
    const z=pike?.093+.337*hit-.213*pull:.293-.199*recoil+.062*active;
    const along=grip(r,pitch,yaw,pike?-.048:.027-gaitWave*.051);
    hand(r,0,x,y,z,pike?.416:.12);
    // The support hand slides along the shaft on thrust, under the stock on recoil.
    const separation=pike?.42-.257*hit:.268;
    hand(r,1,x+along.x*separation,y+along.y*separation-(bow?.031:0),z+along.z*separation);
  }else if(staff){
    const wave=tech?pulse(slash,.018,.219,.879):hit;
    const create=Math.max(wave,cast);
    hand(r,0,-.438-.18*pull+.107*wave,chest+.097+.267*pull+.057*wave+.095*cast,.326+.17*wave-.179*pull);
    hand(r,1,.39-.199*create,chest-.065+.388*create,.368+.243*create,.297);
    grip(r,-1.149+.906*wave-.485*pull-.316*cast+.083*gaitWave+.786*evade,.053-.377*lift,.163+.053*breath);
  }else{
    const drawn=whirl?-.746*active:side*(-1.051*pull+.466*hit+1.829*follow);
    const y=chest-.052+.181*pull+.132*hit-.057*follow+.041*gaitWave;
    const x=-.414+.476*Math.sin(drawn)*lift+.168*hit;
    const z=.349+.219*hit-.17*pull-.158*gaitWave*(1-lift);
    hand(r,0,x,y,z,.277*lift);
    hand(r,1,.471-.194*cast+.108*lift,chest+.155*lift+.362*cast,.38+.078*gaitWave+.132*evade+.133*cast,.193);
    grip(r,-.265-.537*pull+.174*hit+.382*follow-.114*gaitWave*(1-lift),-.24+drawn,-.21+1.34*side*lift);
    if(r.shield)r.shield.rotation.y+=.582*evade+.429*follow;
  }
}

// Enemies wind back during the warning. The weapon arrives at the end
// of that warning and follows through during the existing recovery timer.
// Bows stay level at release. Hammer blows come down from overhead.
export function attackBeat(f){
  if(f.cast){
    const {wait,left}=f.cast,shot=f.type==='bow';
    const drop=Math.min(wait*.35,shot?.081:f.boss?.194:.133);
    const hold=ease((wait-left)/Math.max(.01,wait-drop));
    const release=ease(1-left/drop);
    return {windup:hold*(1-release*(shot?.14:1)),slash:release*.5};
  }
  const remain=clamp((f.hitAnim||0)/.283);
  return {windup:f.type==='bow'?.86*ease(remain):0,slash:.5*ease(remain)};
}
