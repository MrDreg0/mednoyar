import {stamps} from './enamel.js';
import {masks,maskKeys,rank} from './masks.js';
import {districtAt,invitation} from './court.js';
import {familiars} from './flock.js';
import {Run,VERSION,capacity,blessings} from './run.js';
import {elements,perks,slots,stats,uniques,vows,weapons} from './catalog.js';
import {enemies} from './encounters.js';
import {goals,curses,rewards,crossingStage,finalStage} from './rooms.js';

export const archiveTag='mednoyar-journey';
export const emptyBook=()=>({voices:0,found:[],maxKills:0,wins:0,best:0,maxDanger:0,returns:0,bestReturn:0,boats:0});
export const keys=(version=VERSION)=>({
  journey:'mednoyar.journey.'+version,
  book:'mednoyar.chronicle.'+version,
  prefs:'mednoyar.preferences.'+version
});
const requireValue=ok=>{if(!ok)throw new Error('Повреждённая или несовместимая запись');};
const has=(obj,id)=>typeof id==='string'&&Object.hasOwn(obj,id);
const record=o=>o!=null&&typeof o==='object'&&!Array.isArray(o);
const finite=(...nums)=>nums.every(Number.isFinite);
const natural=(n,max=1e8)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const point=p=>p&&Number.isFinite(p.x)&&Math.abs(p.x)<150&&Number.isFinite(p.z)&&Math.abs(p.z)<150;
export function cleanBook(p){
  const b=emptyBook();
  for(const k of ['maxKills','wins','maxDanger','voices','returns'])if(natural(p?.[k]))b[k]=p[k];
  b.maxDanger=Math.min(10,b.maxDanger);b.voices=Math.min(3,b.voices);
  b.best=Number.isFinite(p?.best)&&p.best>0?p.best:0;
  b.returns=Math.min(b.wins,b.returns);
  if(b.returns&&natural(p?.boats,2))b.boats=p.boats;
  b.bestReturn=b.returns&&Number.isFinite(p?.bestReturn)&&p.bestReturn>0?p.bestReturn:0;
  if(Array.isArray(p?.found))b.found=[...new Set(p.found.filter(k=>typeof k==='string'&&has(uniques,k)))];
  if(b.wins&&b.found.includes(p?.memory))b.memory=p.memory;
  for(const key of maskKeys)if(natural(p?.masks?.[key],3)&&p.masks[key]>0){
    b.masks??={};b.masks[key]=p.masks[key];
  }
  if(b.wins&&natural(p?.summits,b.wins)&&p.summits>0){
    b.summits=p.summits;b.saved=natural(p.saved,2)?p.saved:0;
    b.bestSummit=finite(p.bestSummit)&&p.bestSummit>0?p.bestSummit:0;
  }
  for(const vow of Object.keys(vows))for(const path of ['city','river','spire']){
    const level=p?.medals?.[vow]?.[path];
    if(natural(level,10)){
      b.medals??={};b.medals[vow]??={};b.medals[vow][path]=level;
    }
  }
  return b;
}

export function mergeBooks(a,b){
  const p={...a};
  for(const k of ['maxKills','wins','maxDanger','voices','returns','boats'])p[k]=Math.max(a[k]||0,b[k]||0);
  p.best=a.best&&b.best?Math.min(a.best,b.best):a.best||b.best;
  p.bestReturn=a.bestReturn&&b.bestReturn?Math.min(a.bestReturn,b.bestReturn):a.bestReturn||b.bestReturn||0;
  p.found=Array.from(new Set([...a.found,...b.found]));
  p.summits=Math.max(a.summits||0,b.summits||0);p.saved=Math.max(a.saved||0,b.saved||0);
  p.bestSummit=a.bestSummit&&b.bestSummit?Math.min(a.bestSummit,b.bestSummit):a.bestSummit||b.bestSummit||0;
  p.medals={};
  for(const vow of Object.keys(vows))for(const path of ['city','river','spire']){
    const level=Math.max(a.medals?.[vow]?.[path]??-1,b.medals?.[vow]?.[path]??-1);
    if(level>=0){p.medals[vow]??={};p.medals[vow][path]=level;}
  }
  p.memory=b.memory||a.memory||null;
  p.masks=Object.fromEntries(maskKeys.map(id=>[id,Math.max(a.masks?.[id]||0,b.masks?.[id]||0)]));
  return cleanBook(p);
}

// A three-bell victory survives defeat on either optional path.
// Separate flags prevent re-counting either ending on reload or pagehide.
export function recordProgress(p,g){
  const h=g.hero;
  p.maxKills=Math.max(p.maxKills,h.kills);
  for(const id of maskKeys){
    const level=rank(h,id);
    if(level){p.masks??={};p.masks[id]=Math.max(p.masks[id]||0,level);}
  }
  p.voices=Math.max(p.voices,Math.min(3,h.bosses));
  p.found=Array.from(new Set([...p.found,...g.discoveries]));
  function medal(path){
    p.medals??={};const row=p.medals[h.vow]??={};
    row[path]=Math.max(row[path]||0,g.danger);
  }
  if(g.baseTime!=null)medal('city');
  if(g.baseTime!=null&&!g.recorded){
    g.freshDanger=g.danger>=p.maxDanger&&g.danger<10;
    g.recorded=true;p.wins++;p.best=p.best?Math.min(g.baseTime,p.best):g.baseTime;
    p.maxDanger=Math.max(p.maxDanger,Math.min(10,g.danger+1));
  }
  if(g.modal==='win'&&g.stage===finalStage&&g.sky&&!g.summitRecorded){
    medal('spire');
    p.saved=Math.max(p.saved||0,g.sky.saved);
    g.summitRecorded=true;p.summits=(p.summits||0)+1;
    p.bestSummit=p.bestSummit?Math.min(g.time,p.bestSummit):g.time;
  }
  if(g.modal==='win'&&g.stage===finalStage&&g.tide&&!g.riverRecorded){
    medal('river');
    p.boats=Math.max(p.boats||0,g.tide.convoy.length);
    g.riverRecorded=true;p.returns++;p.bestReturn=p.bestReturn?Math.min(g.time,p.bestReturn):g.time;
  }
}

// Store the larger entry first. A failed setItem leaves that entry alone.
// If the second write hits quota, put the original journey back as well.
// Earlier generations are never edited, including on the migration path.
export function writeProgress(storage,profile,game){
  const k=keys(),before=storage.getItem(k.journey);
  const journal=JSON.stringify(profile);
  const after=game?.started&&!game.over?game.snapshot():null;
  const change=value=>value===null?storage.removeItem(k.journey):storage.setItem(k.journey,value);
  if(after!==before)change(after);
  try{storage.setItem(k.book,journal);}
  catch(error){
    if(after!==before)change(before);
    throw error;
  }
}

// A book also marks a generation with *no* active run. Once the player has
// finished, an older active run must never be resurrected on the next load.
export function readState(storage){
  for(let v=VERSION;v>=1;v--){
    const k=keys(v);
    const journal=storage.getItem(k.book),raw=storage.getItem(k.journey);
    if(journal===null&&raw===null)continue;
    const profile=cleanBook(journal?JSON.parse(journal):null);
    const game=raw?unpack(JSON.stringify({format:archiveTag,version:v,profile,journey:JSON.parse(raw)})).game:null;
    return {profile,game:game&&!game.over?game:null,version:v};
  }
  return {profile:emptyBook(),game:null,version:VERSION};
}
export function readPreferences(storage,base){
  for(let v=VERSION;v>=1;v--){
    const data=storage.getItem(keys(v).prefs);
    if(!data)continue;
    const obj=JSON.parse(data);
    for(const key in base)if(typeof obj[key]===typeof base[key])base[key]=obj[key];
    break;
  }
  return base;
}
export function pack(profile,game){
  return JSON.stringify({format:archiveTag,version:VERSION,profile:cleanBook(profile),
    journey:game?.started&&!game.over?JSON.parse(game.snapshot()):null});
}

function safeData(obj,d=0){
  requireValue(d<30);
  if(obj===null)return;
  if(typeof obj==='string')requireValue(obj.length<360&&!/[<>&"'\u0000-\u001f]/.test(obj));
  if(typeof obj==='number')requireValue(Number.isFinite(obj)&&Math.abs(obj)<1e14);
  if(typeof obj!=='object')return;
  if(Array.isArray(obj))requireValue(obj.length<=1500);
  for(const [k,v] of Object.entries(obj)){
    requireValue(/^[\w-]{1,80}$/.test(k)&&!['__proto__','prototype','constructor'].includes(k));
    safeData(v,d+1);
  }
}
function validItem(item){
  requireValue(item&&(natural(item.id)||item.id==='origin')&&natural(item.tier,3)&&natural(item.boost,3)&&natural(item.level,150));
  requireValue(has(slots,item.slot)&&typeof item.name==='string'&&item.name.length<=100);
  requireValue(item.slot==='weapon'?has(weapons,item.gear):item.gear==null);
  if(item.stamp!=null)requireValue(['weapon','chest'].includes(item.slot)&&typeof item.stamp==='string'&&has(stamps,item.stamp));
  if(item.unique)requireValue(has(uniques,item.unique)&&uniques[item.unique].slot===item.slot);
  requireValue(Array.isArray(item.rolls)&&item.rolls.length<=12&&item.rolls.every(row=>Array.isArray(row)&&has(stats,row[0])&&natural(row[1],100000)));
}
function validPlan(r,stage,version){
  const expected=Math.max(0,Math.floor((stage-1)/4));
  requireValue(record(r)&&stage<=finalStage&&r.stage===stage&&(r.act===expected||version>=11&&stage>crossingStage&&r.act===4));
  requireValue(typeof r.title==='string'&&r.title.length>0&&has(goals,r.goal)&&has(curses,r.curse));
  requireValue(Array.isArray(r.rewards)&&r.rewards.length<=4&&r.rewards.every(id=>has(rewards,id)));
  requireValue(r.goal==='intro'?stage===0:stage>0&&natural(r.layout,13)&&Number.isSafeInteger(r.seed));
  if(stage>crossingStage){
    requireValue(r.reflection==null||r.reflection===1||r.reflection===-1);
    const above=r.act===4,layouts=above?{hands:10,twins:11,comets:12,boss:13}:{lights:6,ferry:7,brine:8,boss:9};
    requireValue(r.layout===layouts[r.goal]&&r.rewards.includes(above?'spire':'river')&&!r.rewards.includes(above?'river':'spire'));
    requireValue((stage===finalStage)===(r.goal==='boss'));
  }else requireValue(!['lights','ferry','brine','hands','twins','comets'].includes(r.goal)&&!r.rewards.some(k=>k==='river'||k==='spire')&&(!stage||r.layout<=5));
}
function validateSpire(g,h){
  const s=g.sky,t=g.tape,r=g.room,spires=['midnight','swift','armiger','astrologer'];
  requireValue(natural(h.reprises)&&natural(h.replayed)&&finite(h.shardCd)&&h.shardCd>=0&&h.shardCd<=9);
  const boolean=n=>typeof n==='boolean';
  const validFilm=(track,start,end)=>{
    const f=track.frames,b=track.beats;
    requireValue(Array.isArray(f)&&f.length>0&&f.length<=86&&Array.isArray(b)&&b.length<=106);
    requireValue(f.every((p,i)=>Array.isArray(p)&&p.length===12&&finite(...p.slice(0,11))&&Math.abs(p[1])<150&&Math.abs(p[2])<150
      &&has(weapons,p[11])&&natural(p[10],7)&&p[0]>=start-.101&&p[0]<=end&&(!i||f[i-1][0]<p[0])));
    requireValue(b.every((p,i)=>point(p)&&finite(p.time,p.a,p.power)&&p.power>0&&p.power<1e7&&p.time>=start-1e-5&&p.time<=end
      &&(!i||b[i-1].time<=p.time)&&[1,-1].includes(p.side)&&[p.tech,p.third,p.linked].every(boolean)
      &&(has(weapons,p.kind)||p.kind==='spell'||p.kind==='peal')&&(p.kind==='spell'?point(p.at):p.at===null||point(p.at))));
  };
  if(t!==null){
    requireValue(record(t)&&!g.clear&&finite(t.cool)&&t.cool>=0&&t.cool<=12);
    validFilm(t,g.time-4,g.time);
    const a=t.actor;
    if(a!==null){
      requireValue(record(a)&&finite(a.end,a.at)&&a.end>=g.time-4.08&&a.end<=g.time&&a.at<=a.end&&a.at>=a.end-4);
      validFilm(a,a.end-4,a.end);
      requireValue(natural(a.next,a.beats.length)&&a.frames.at(-1)[0]===a.end);
    }
  }
  requireValue(g.foes.every(e=>!spires.includes(e.type)||r.act===4&&(e.type!=='midnight'||r.goal==='boss'&&e.boss&&natural(e.phase,2))));
  requireValue(g.projectiles.every(p=>p.reverse==null||finite(p.reverse)&&p.reverse>0&&p.reverse<=1.176));
  if(r.act!==4){requireValue(s===null);return;}
  requireValue(record(s)&&r.reflection**2===1&&finite(s.turn,s.pulse)&&natural(s.saved,r.goal==='boss'?2:0)
    &&natural(s.missed,3)&&natural(s.rebirths,2)&&natural(s.next,3)&&!g.pledged&&!g.trial&&!g.duel);
  requireValue(g.routes.every(route=>route.act===4));
  requireValue(r.goal==='comets'&&s.next<3?point(s.star)&&finite(s.star.left)&&s.star.left>=-3.31&&s.star.left<=3.17&&!g.clear:s.star===null);
  requireValue(r.goal!=='twins'||s.next<=2);
  if(s.twin!==null)requireValue(r.goal==='twins'&&s.next===1&&s.rebirths<2&&[1,-1].includes(s.twin.side)&&point(s.twin)
    &&finite(s.twin.left)&&s.twin.left>0&&s.twin.left<=9&&!g.clear);
  const p=s.lock;
  if(p!==null){
    const e=g.foes.find(e=>e.type==='midnight');
    requireValue(record(p)&&r.goal==='boss'&&!g.clear&&e&&e.phase>0&&!e.dead&&s.saved<e.phase&&point(p.moon)&&point(p.sun)
      &&[p.lunar,p.solar,p.imprinted].every(boolean)&&finite(p.left,p.duration)&&p.left>0&&p.left<=p.duration&&p.duration<=12
      &&e.hp===Math.floor(e.maxHp*(e.phase===1?.689:.346)));
  }
}
function validateCourt(g,h){
  requireValue(Array.isArray(h.duels)&&h.duels.length<=3&&natural(h.rites));
  let last=-1;
  for(const d of h.duels){
    requireValue(record(d)&&has(masks,d.id)&&typeof d.won==='boolean'&&typeof d.countered==='boolean'&&natural(d.stage,Math.min(g.stage,11))&&districtAt(d.stage)>last);
    last=districtAt(d.stage);
  }
  requireValue(natural(h.plumes,rank(h,'kite')===3?5:rank(h,'kite')?3:0)&&Number.isFinite(h.mirrorCd)&&h.mirrorCd>=0&&h.mirrorCd<=5);
  requireValue(!h.brand||rank(h,'boar')&&point(h.brand)&&typeof h.brand.pulse==='boolean'&&Number.isFinite(h.brand.left)&&h.brand.left>0&&h.brand.left<=.72);
  requireValue(!h.glass||rank(h,'owl')&&point(h.glass)&&typeof h.glass.armed==='boolean'&&Number.isFinite(h.glass.left)&&h.glass.left>0&&h.glass.left<=4);
  requireValue(g.modal!=='court'||invitation(g));
  requireValue(g.modal!=='verdict'||g.clear&&h.duels.at(-1)?.stage===g.stage);
  const t=g.duel;
  if(!t)return;
  requireValue(record(t)&&has(masks,t.id)&&t.chapter===districtAt(g.stage)&&g.stage<12&&t.chapter>last&&t.level===rank(h,t.id));
  requireValue(g.foes.length===1&&g.foes[0].id===t.unit&&g.foes[0].type===t.id&&g.foes[0].champion===true&&!g.foes[0].dead);
  requireValue(!g.clear&&g.trial?.status!=='active'&&!!h.element&&g.routes.length>0&&record(g.shop));
  requireValue(natural(t.beat,40)&&Number.isSafeInteger(t.state)&&finite(t.remaining,t.elapsed,t.pulse)&&t.remaining>0&&t.elapsed>=0&&Math.abs(t.remaining+t.elapsed-42)<1e-6);
  requireValue(natural(t.round,2)&&natural(t.read,h.evades)&&typeof t.countered==='boolean');
  requireValue(Number.isFinite(t.guard)&&t.guard>=0&&t.guard<=3.925&&(t.round===1)===(t.guard>0));
  requireValue(!t.guard||g.foes[0].hp===Math.ceil(g.foes[0].maxHp*.5));
  const s=t.saved;
  requireValue(record(s)&&finite(s.hp,s.resonance,s.mana)&&s.hp>0&&s.mana>=0&&s.mana<=148&&s.resonance>=0&&s.resonance<=100&&natural(s.potions,4));
}
function validCall(mark){
  return point(mark)&&finite(mark.left,mark.wait,mark.r)&&mark.wait>0&&mark.r>0
    &&['circle','ring','cone','lane'].includes(mark.kind)
    &&(mark.kind!=='ring'||finite(mark.inner))&&(mark.kind!=='lane'||finite(mark.width,mark.a));
}
export function unpack(raw){
  requireValue(typeof raw==='string'&&raw.length<=1600000);
  const parsed=JSON.parse(raw);
  safeData(parsed);
  requireValue(parsed.format===archiveTag&&natural(parsed.version,VERSION)&&parsed.version>0&&record(parsed.profile));
  const profile=cleanBook(parsed.profile);
  if(parsed.journey===null)return {game:null,profile};
  requireValue(record(parsed.journey)&&parsed.journey.version===parsed.version&&Number.isSafeInteger(parsed.journey.state));
  const {data:g}=parsed.journey;
  requireValue(g&&g.room&&g.hero&&g.started&&natural(g.stage,parsed.journey.version<6?crossingStage:finalStage)&&g.room.stage===g.stage);
  const r=g.room,h=g.hero;
  requireValue(record(g)&&record(h)&&g.started===true&&typeof g.clear==='boolean'&&natural(g.danger,10));
  requireValue(Number.isSafeInteger(g.seed)&&natural(g.id)&&natural(g.fxId)&&record(g.bestiary)&&record(g.counts));
  requireValue(finite(g.time,g.roomTime,g.bellTime,g.chime,g.shake)&&g.time>=0&&g.roomTime>=0);
  requireValue(!Object.keys(g).some(key=>Object.hasOwn(Run.prototype,key)));
  validPlan(r,g.stage,parsed.version);
  requireValue(point(r.centre)&&point(r.start)&&point(r.exit));
  requireValue(!r.shrine||point(r.shrine)&&has(blessings,r.shrine.blessing));
  requireValue(!r.bell||point(r.bell));
  requireValue([r.left,r.right,r.back,r.front].every(Number.isFinite)&&r.right>r.left&&r.front>r.back&&r.right-r.left<=60&&r.front-r.back<=60);
  requireValue(Array.isArray(r.blocks)&&Array.isArray(r.gates)&&Array.isArray(r.features)&&Array.isArray(r.rewards)&&r.blocks.every(point));
  requireValue(has(vows,h.vow)&&(!h.element||has(elements,h.element))&&point(h)&&h.perks&&Number.isFinite(h.hp)&&natural(h.level,120));
  requireValue(r.blocks.length<=80&&r.blocks.every(p=>p.r>0&&p.r<12)&&r.features.length<=120&&r.features.every(point));
  requireValue(r.gates.length>0&&r.gates.length<=16&&r.gates.every(p=>point(p)&&finite(p.width,p.yaw)));
  requireValue(record(h.perks)&&record(h.equip)&&h.level>=1&&h.r>0&&h.r<=1&&h.hp>=0);
  requireValue(finite(h.step,h.facing,h.pain,h.invul,h.shield,h.shieldTime,h.dash,h.charges,h.techCd,h.spellCd,h.attackCd,h.xp,h.gold,h.resonance));
  requireValue(!h.memory||has(uniques,h.memory));
  requireValue(!h.reserve||h.reserve.slot==='weapon');
  requireValue(!h.attack||finite(h.attack.elapsed,h.attack.a,h.attack.length)&&Array.isArray(h.attack.hits)&&h.attack.hits.every(Number.isFinite));
  requireValue(g.modal!=='shrine'||r.shrine);
  requireValue(g.modal!=='rescue'||g.trial?.status==='ready');
  requireValue(g.modal!=='map'||g.clear&&g.routes.length>0);
  requireValue(g.modal!=='talent'||g.choices.length>0);
  if(parsed.journey.version>=9){
    requireValue(natural(h.evades)&&natural(h.answers,h.evades)&&finite(h.chant,h.travel));
    requireValue(!h.departure||point(h.departure)&&h.departure.r===h.r);
    requireValue(!h.answer||point(h.answer)&&Number.isFinite(h.answer.left)&&h.answer.left>0&&h.answer.left<=2.8&&!g.clear);
  }
  if(parsed.journey.version>=6){
    requireValue(g.baseTime==null||Number.isFinite(g.baseTime)&&g.baseTime>=0&&g.baseTime<=g.time&&g.stage>=crossingStage);
    requireValue(r.act<3||g.baseTime!=null);
    if(r.act===3){
      const t=g.tide;
      requireValue(t&&Number.isFinite(t.crest)&&t.crest>=0&&t.crest<=1&&r.reflection**2===1&&natural(t.next,4)&&Number.isFinite(t.turn)&&Number.isFinite(t.pulse)&&Number.isFinite(t.shot));
      requireValue(Array.isArray(t.lanterns)&&t.lanterns.length===(r.goal==='lights'?3:0)&&t.lanterns.every(a=>point(a)&&Number.isFinite(a.charge)&&a.charge>=0&&a.charge<=1));
      requireValue(t.lanterns.length===0||t.next===t.lanterns.filter(a=>a.charge===1).length);
      requireValue(Array.isArray(t.convoy)&&t.convoy.length<=(r.goal==='boss'?2:0)
        &&t.convoy.every(b=>point(b)&&[1,2].includes(b.id))&&new Set(t.convoy.map(b=>b.id)).size===t.convoy.length);
      requireValue(Array.isArray(t.eddies)&&t.eddies.length===(r.goal==='brine'?2:0)&&t.eddies.every(point));
      requireValue(r.goal==='ferry'?point(t.boat)&&finite(t.boat.a,t.boat.progress)&&t.boat.progress>=0&&t.boat.progress<=1:!t.boat);
    }else requireValue(!g.tide);
    requireValue(g.modal!=='crossing'||g.clear&&g.stage===crossingStage);
  }
  if(parsed.journey.version>=5){
    requireValue(natural(h.enamel,200)&&natural(h.ordeals,30)&&natural(h.chords)&&natural(h.inscriptions)&&natural(h.smallPeal,2));
    requireValue(typeof g.pledged==='boolean'&&(!g.pledged||g.routes.length===2));
  }
  if(parsed.journey.version>=4){
    requireValue(h.friends&&Object.entries(h.friends).every(([k,v])=>has(familiars,k)&&natural(v,3)&&v>0));
    requireValue(!h.companion||has(familiars,h.companion)&&h.friends[h.companion]&&point(h.pet)&&h.pet.type===h.companion);
    if(g.trial){
      const t=g.trial;
      requireValue(point(t)&&['ready','active','free','failed'].includes(t.status)&&natural(t.found,2)&&Array.isArray(t.keys)&&t.keys.every(point));
      requireValue(t.status!=='active'||!g.clear&&has(familiars,t.pick)&&t.left>0&&Number.isFinite(t.left));
    }
  }
  if(parsed.journey.version>=3){
    requireValue(natural(h.starCount)&&Array.isArray(h.stars)&&h.stars.length<=3&&h.stars.every(s=>point(s)&&Number.isFinite(s.left)&&Number.isFinite(s.shot)));
    requireValue(Number.isFinite(h.mana)&&h.mana>=0&&h.mana<=148);
  }
  requireValue(Array.isArray(h.bag)&&h.bag.length<=capacity&&h.equip?.weapon?.slot==='weapon');
  requireValue(Object.entries(h.perks).every(([id,rank])=>has(perks,id)&&natural(rank,perks[id].limit)));
  requireValue(['','loot','bag','map','shrine','revive','element','talent','rescue','engrave','crossing',...(parsed.journey.version>=10?['court','verdict']:[])].includes(g.modal));
  for(const key of ['foes','drops','routes','marks','fields','projectiles','orbs','choices','discoveries','history'])requireValue(Array.isArray(g[key]));
  requireValue(g.marks.every(m=>!m?.surge&&!m?.skiff));
  requireValue(g.foes.every(e=>e&&(!(e.cast?.skiff||e.cast?.surge)||e.type==='pilot'&&g.stage===finalStage&&e.cast.kind==='ring')
    &&(e.type!=='pilot'||g.stage===finalStage&&r.act===3)));
  requireValue(g.fields.every(f=>f&&(f.kind!=='wakeFire'||f.side===0||f.side===1)));
  requireValue(g.routes.length<=2&&g.history.length<=finalStage+1&&g.history.every(r=>record(r)&&natural(r.stage,finalStage)));
  for(const offer of g.routes)validPlan(offer,g.stage+1,parsed.version);
  requireValue(!g.routes.length||g.routes.every(o=>o.act===g.routes[0].act&&(g.stage<=crossingStage||o.act===r.act)));
  if(parsed.version>=11)validateSpire(g,h);
  else requireValue(!g.foes.some(e=>['midnight','swift','armiger','astrologer'].includes(e?.type)));
  if(parsed.journey.version>=10)validateCourt(g,h);
  requireValue(g.foes.every(e=>e&&(has(masks,e.type)?parsed.journey.version>=10&&g.duel?.unit===e.id&&e.champion===true:!e.champion)));
  requireValue(g.foes.length<=240&&g.foes.every(e=>point(e)&&has(enemies,e.type)&&natural(e.id)&&finite(e.hp,e.maxHp,e.facing,e.scale,e.r,e.born)&&(!e.cast||validCall(e.cast))));
  requireValue(g.drops.every(d=>point(d)&&d.item)&&g.choices.every(id=>has(perks,id)));
  requireValue(g.orbs.every(point)&&g.marks.every(validCall)&&g.discoveries.every(id=>has(uniques,id)));
  requireValue(g.fields.every(f=>point(f)&&finite(f.tick,f.left,f.period,f.r)&&f.period>0));
  requireValue(g.projectiles.every(p=>point(p)&&finite(p.speed,p.a,p.r,p.life)&&Array.isArray(p.hitIds)));
  requireValue(!g.shop||record(g.shop)&&natural(g.shop.visits));
  requireValue(!g.clear||record(g.shop));
  for(const [slot,item] of Object.entries(h.equip))requireValue(has(slots,slot)&&(!item||item.slot===slot));
  for(const it of [...Object.values(h.equip),h.reserve,...h.bag,...g.drops.map(d=>d.item),g.shop?.offer])if(it)validItem(it);
  const game=Run.restore(JSON.stringify(parsed.journey));
  requireValue(!game.over&&finite(game.stats.maxHp,game.stats.damage,game.stats.move,game.stats.interval)&&(game.modal!=='loot'||game.item));
  return {game,profile};
}
