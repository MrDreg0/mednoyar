// Headless balance harness. The driver sends the same actions as a player.
// No damage, inventory, RNG or clock overrides.
import {skyTarget} from '../src/game/spire.js';
import {riverTarget} from '../src/game/river.js';
import {engrave,pledge} from '../src/game/enamel.js';
import {beginRescue,askRescue} from '../src/game/flock.js';
import {Run} from '../src/game/run.js';
import {Flow,clearSight} from '../src/game/rooms.js';
import {dist,shift,angle,unit} from '../src/math.js';
import {districtAt,invitation,enterCourt,challenge} from '../src/game/court.js';
import {nearest} from '../src/game/combat.js';
import {touches} from '../src/game/ai.js';
import {derive,perks} from '../src/game/catalog.js';
export const scoreItem=(item,gear)=>{
  if(!item)return 0;
  let n=10+item.tier*5+item.boost*5;
  for(const [k,v] of item.rolls)n+=v*({damage:3.16,armor:1,maxHp:.48,speed:.5,crit:2,critPower:.3,haste:1.57,magic:.55}[k]||.3);
  return n+Number(item.gear===gear)*23;
};
export function drive({seed=1,gear='sword',element='ember',path=0,assist=false,danger=0,skill=1,max=1500,verbose=false,duels=[],heroClass=null,pets=[],forge=null,hardPath=false,river='',spire='',echo=true,memory=null,riverDodge=true,onStep}={}){
  const vow=heroClass||{sword:'pilgrim',pike:'lance',crossbow:'scout',staff:'mage'}[gear];
  const g=new Run({seed,vow,assist,danger,memory});
  const h=g.hero,summary=[];
  let flow,stage=-1,lastTarget=-1,tactic=0;
  let ii=0;
  g.begin();
  for(;ii<max*60;ii++){
    if(stage!==g.stage){
      flow=new Flow(g.room);
      stage=g.stage;
    }
    if(onStep)onStep(g);
    g.takeEvents();
    if(g.modal){
      if(g.modal==='loot'){
        const it=g.item;
        g.take(scoreItem(it,gear)>scoreItem(h.equip[it.slot],gear)?'equip':'smelt');
      }else if(g.modal==='revive')g.revive();
      else if(g.modal==='crossing')g.cross(spire?'spire':!!river);
      else if(g.modal==='element')g.attune(element);
      else if(g.modal==='talent'){
        const best=g.choices.find(k=>perks[k].element===element)||g.choices.find(k=>['blade','fury','tempo','orbit','blood'].includes(k))||g.choices.at(-1);
        g.chooseTalent(best);
      }else if(g.modal==='rescue'){
        beginRescue(g,pets[g.room.act]);
      }else if(g.modal==='verdict'){
        g.modal='map';
      }else if(g.modal==='court'){
        if(!challenge(g,duels[districtAt(g.stage)]))throw Error('No duelist');
      }else if(g.modal==='map'){
        if(duels[districtAt(g.stage)]&&invitation(g)){enterCourt(g);continue;}
        if(g.trial?.status==='ready'&&pets[g.room.act]){askRescue(g);continue;}
        for(const old of h.bag.slice())g.bagAction(old.id,'smelt');
        if(h.hp<g.stats.maxHp*.72)g.buy('rest');
        if(h.potions===0)g.buy('potion');
        if(skill>0){
          g.bagAction(h.equip.weapon.id,'upgrade');
          if(h.equip.chest)g.bagAction(h.equip.chest.id,'upgrade');
        }
        if(forge){
          g.modal='engrave';
          for(const [i,k] of ['weapon','chest'].entries()){
            const it=h.equip[k];if(it&&it.stamp!==forge[i])engrave(g,k,forge[i]);
          }
          g.modal='map';
        }
        if(hardPath)pledge(g);
        const n=stage>=12?Number((spire||river)[stage-12]||0):path===2?(stage%2):path===3?((seed+stage*7)%2):path;
        g.travel(g.routes[n]?n:0);
      }else if(g.over)break;
      else throw Error(g.modal);
      continue;
    }
    const i={};
    let target;
    if(g.clear){
      if(!summary[g.stage]){
        const row=[g.stage,g.room.goal,Math.round(g.roomTime*10)/10,h.level,Math.round(h.hp)+'/'+g.stats.maxHp,h.revives,h.kills,h.equip.weapon.gear,g.stats.damage,g.drops.length];
        summary.push(row);
        if(verbose)console.log(row.join('  '));
      }
      const near=g.nearby();
      i.interact=!!near&&near.kind!=='rescue';
      target=g.drops.slice().sort((a,b)=>dist(a,h)-dist(b,h))[0]||(g.stage?g.room.exit:g.room.bell);
    }else{
      const enemy=nearest(g,h,30,null,true)||nearest(g,h);
      i.aim=enemy;
      target=enemy;
      const d=enemy?dist(h,enemy):99;
      const w=g.stats.weapon;
      i.attack=d<w.reach+1;
      i.tech=d<(h.equip.weapon.gear==='crossbow'?7:w.reach+.2);
      i.spell=skill>0&&d<(element==='frost'?5.39:7.35);
      if(skill>0&&h.vow==='mage'){
        i.star=d<7.4&&h.stars.length<3&&h.stars.every(s=>dist(s,h)>1.89);
        i.spell=i.spell&&(h.stars.length===3||g.roomTime>9);
      }
      i.ring=skill>0&&d<5.94;
      i.potion=skill>0&&h.hp<g.stats.maxHp*.506;
      if(g.nearby()?.kind==='bell'&&d<4)i.interact=true;
      const center=g.room.centre;
      if(d<w.reach*.637&&clearSight(g.room,h,enemy,.27))target=null;
      if(skill>0&&h.vow==='mage'&&enemy&&!target&&h.mana>=24&&h.stars.length&&h.stars.length<3&&h.stars.some(s=>dist(s,h)<2.15)){
        target=shift(h,angle(h,enemy)+(h.stars.length===1?.981:-.683),2.73);
      }
      if(!g.duel&&g.room.goal==='chime'&&g.chime<1&&dist(h,center)>g.room.radius-.617)target=center;
      const lock=g.sky?.lock,sky=lock&&!echo?lock.sun:skyTarget(g);
      i.echo=echo&&!!g.tape&&g.tape.cool<=0&&(lock?!lock.lunar&&!lock.imprinted&&dist(h,lock.moon)<1.142:g.tape.frames.length>51&&d<8.4);
      if(lock)i.attack=i.tech=i.spell=i.ring=i.star=false;
      if(sky)target=dist(h,sky)>1.04?sky:null;
      const port=riverTarget(g);
      if(port)target=dist(h,port)>(port.surge?1.91:port.progress!=null?2.145:1.37)?port:null;
      if(g.trial?.status==='active'){
        if(g.trial.found===2)target=g.trial;
        else if(g.trial.keys.length)target=g.trial.keys.slice().sort((a,b)=>dist(h,a)-dist(h,b))[0];
      }
      if(skill>0&&(riverDodge||g.stage<=12)&&h.charges>0&&h.invul<=0){
        const impending=[...g.marks,...g.foes.map(e=>e.cast)].find(t=>t&&!t.friendly&&t.left<.166&&touches(h,t));
        if(impending){
          i.roll=true;
          const dir=angle(impending,h)+(impending.kind==='lane'?1.576:0);
          target=shift(h,dir,3.392);
        }
      }
    }
    if(target){
      const a=i.roll?angle(h,target):flow.towards(h,target);
      i.mx=Math.sin(a);i.mz=Math.cos(a);
    }
    g.step(1/60,i);
    if(!Number.isFinite(h.x+h.z+h.hp))throw Error('Nonfinite hero');
    if(g.roomTime>260){if(verbose)console.log('stuck',stage,g.room.goal,h.x,h.z,target,g.chime,g.foes.length,g.drops.length);break;}
  }
  if(verbose)console.log(g.modal,'total',g.time.toFixed(1),'s',h.kills,'kills',h.level,'level',h.perks);
  return {game:g,win:g.modal==='win',stage:g.stage,time:g.time,kills:h.kills,revives:1-h.revives,summary};
}
