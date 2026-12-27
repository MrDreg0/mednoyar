import {stamps} from './enamel.js';
import {familiars} from './flock.js';
import {Run,VERSION,capacity} from './run.js';
import {elements,perks,slots,stats,uniques,vows,weapons} from './catalog.js';
import {enemies} from './encounters.js';
import {goals,curses} from './rooms.js';

export const archiveTag='mednoyar-journey';
export const emptyBook=()=>({voices:0,found:[],maxKills:0,wins:0,best:0,maxDanger:0});
export const keys=(version=VERSION)=>({
  journey:'mednoyar.journey.'+version,
  book:'mednoyar.chronicle.'+version,
  prefs:'mednoyar.preferences.'+version
});
const requireValue=ok=>{if(!ok)throw new Error('Повреждённая или несовместимая запись');};
const has=(obj,id)=>Object.hasOwn(obj,id);
const natural=(n,max=1e8)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const point=p=>p&&Number.isFinite(p.x)&&Math.abs(p.x)<150&&Number.isFinite(p.z)&&Math.abs(p.z)<150;
export function cleanBook(p){
  const b=emptyBook();
  for(const k of ['maxKills','wins','maxDanger','voices'])if(natural(p?.[k]))b[k]=p[k];
  b.maxDanger=Math.min(10,b.maxDanger);b.voices=Math.min(3,b.voices);
  b.best=Number.isFinite(p?.best)&&p.best>0?p.best:0;
  if(Array.isArray(p?.found))b.found=[...new Set(p.found.filter(k=>typeof k==='string'&&has(uniques,k)))];
  if(b.wins&&b.found.includes(p?.memory))b.memory=p.memory;
  return b;
}

export function mergeBooks(a,b){
  const p={...a};
  for(const k of ['maxKills','wins','maxDanger','voices'])p[k]=Math.max(a[k]||0,b[k]||0);
  p.best=a.best&&b.best?Math.min(a.best,b.best):a.best||b.best;
  p.found=Array.from(new Set([...a.found,...b.found]));
  p.memory=b.memory||a.memory||null;
  return cleanBook(p);
}

// A book also marks a generation with *no* active run. Once the player has
// finished, an older active run must never be resurrected on the next load.
export function readState(storage){
  for(let v=VERSION;v>=1;v--){
    const k=keys(v);
    const journal=storage.getItem(k.book),raw=storage.getItem(k.journey);
    if(journal===null&&raw===null)continue;
    const profile=cleanBook(journal?JSON.parse(journal):null);
    const game=raw?Run.restore(raw):null;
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
  if(item.slot==='weapon')requireValue(has(weapons,item.gear));
  if(item.stamp!=null)requireValue(['weapon','chest'].includes(item.slot)&&typeof item.stamp==='string'&&has(stamps,item.stamp));
  if(item.unique)requireValue(has(uniques,item.unique));
  requireValue(Array.isArray(item.rolls)&&item.rolls.length<=12&&item.rolls.every(row=>Array.isArray(row)&&has(stats,row[0])&&Number.isFinite(row[1])));
}
export function unpack(raw){
  requireValue(typeof raw==='string'&&raw.length<=1600000);
  const parsed=JSON.parse(raw);
  safeData(parsed);
  requireValue(parsed.format===archiveTag&&natural(parsed.version,VERSION)&&parsed.version>0&&parsed.profile&&typeof parsed.profile==='object');
  const profile=cleanBook(parsed.profile);
  if(parsed.journey===null)return {game:null,profile};
  const {data:g}=parsed.journey;
  requireValue(g&&g.room&&g.hero&&g.started&&natural(g.stage,12)&&g.room.stage===g.stage);
  const r=g.room,h=g.hero;
  requireValue(has(goals,r.goal)&&has(curses,r.curse)&&natural(r.act,2)&&point(r.centre)&&point(r.start)&&point(r.exit));
  requireValue([r.left,r.right,r.back,r.front].every(Number.isFinite)&&r.right>r.left&&r.front>r.back&&r.right-r.left<=60&&r.front-r.back<=60);
  requireValue(Array.isArray(r.blocks)&&Array.isArray(r.gates)&&Array.isArray(r.features)&&Array.isArray(r.rewards)&&r.blocks.every(point));
  requireValue(has(vows,h.vow)&&(!h.element||has(elements,h.element))&&point(h)&&h.perks&&Number.isFinite(h.hp)&&natural(h.level,120));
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
  requireValue(['','loot','bag','map','shrine','revive','element','talent','rescue','engrave'].includes(g.modal));
  for(const key of ['foes','drops','routes','marks','fields','projectiles','orbs','choices','discoveries','history'])requireValue(Array.isArray(g[key]));
  requireValue(g.foes.every(e=>point(e)&&has(enemies,e.type))&&g.drops.every(point)&&g.choices.every(id=>has(perks,id)));
  for(const [slot,item] of Object.entries(h.equip))requireValue(has(slots,slot)&&(!item||item.slot===slot));
  for(const it of [...Object.values(h.equip),h.reserve,...h.bag,...g.drops.map(d=>d.item),g.shop?.offer])if(it)validItem(it);
  const game=Run.restore(JSON.stringify(parsed.journey));
  requireValue(!game.over&&Number.isFinite(game.stats.maxHp)&&(!game.modal||game.modal!=='loot'||game.item));
  return {game,profile};
}
