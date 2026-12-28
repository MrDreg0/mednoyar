import {rng,dist,angle,TAU,shift,clamp} from '../math.js';
import {vows,elements,derive,perks,rollItem,initialWeapon,perkChoices,salvageValue,smithCost,slots,riverGifts,skyGifts,uniques} from './catalog.js';
import {makeRoom,safePoint,Flow,nextRoutes,spireRoutes,crossingStage,finalStage} from './rooms.js';
import {beginEncounter,wave,spawn,enemies} from './encounters.js';
import {echoDefaults,eraseTape} from './echo.js';
import {fellTwin} from './spire.js';
import {action} from './movement.js';
import {answerDefaults} from './answer.js';
import {newMarks,maskDefaults} from './masks.js';
import {judge} from './court.js';
import {heal,hurt,peal} from './combat.js';

import {wizardDefaults} from './stars.js';

import {flockDefaults,resetPet,dropKey,offerRescue,askRescue} from './flock.js';

import {smithDefaults} from './enamel.js';

export const VERSION=11;
export function reserveDefaults(){
  return {reserve:null,reserveCd:0,switchCd:0,linkWindow:0,comboReady:0,swapCount:0,linked:0};
}
export const capacity=12;
export const maxPotions=4;
export const needed=level=>53+level*18;
export const blessings={
  wolf:{name:'Клык',text:'Урон выше на 27%'},
  iron:{name:'Чугун',text:'Входящий урон ниже на 30%'},
  rush:{name:'Стрела',text:'Скорость бега выше на 17%'}
};
function createHero(vow) {
  return {
    x:0,z:0,r:.336,facing:0,step:0,speed:0,vow,level:1,xp:0,maxBonus:0,
    equip:{weapon:initialWeapon(vows[vow].gear),chest:null,charm:null,boots:null},
    ...reserveDefaults(),...answerDefaults(),...echoDefaults(),...maskDefaults(),...wizardDefaults(),...flockDefaults(),...smithDefaults(),perks:{},bag:[],gold:0,kills:0,elites:0,bosses:0,hitCount:0,lightningHits:0,
    potions:vow==='pilgrim'?4:2,resonance:vow==='monk'?100:26,
    charges:2,dash:0,attack:null,element:null,shield:0,invul:0,shieldTime:0,
    techCd:0,spellCd:0,attackCd:0,potionCd:0,comboTime:0,combo:0,dashCd:0,
    pain:0,arcCd:0,mercy:0,echo:0,impactCooldown:0,foot:0,revives:1
  };
}
export class Run {
  constructor({seed=Date.now()|0,vow='pilgrim',danger=0,assist=false,memory=null}={}){
    this.seed=seed;this.danger=danger;this.assist=assist;
    this.random=rng(seed);
    this.baseTime=null;this.tide=null;this.duel=null;
    this.id=1;this.time=0;this.stage=0;this.fxId=1;
    this.hero=createHero(vow);this.hero.memory=memory;
    this.stats=derive(this.hero);this.hero.hp=this.stats.maxHp;
    this.choices=[];this.history=[];this.bestiary={};this.discoveries=[];
    this.events=[];this.effects=[];this.modal='';this.inspect=null;
    this.pendingLevels=0;this.reroll=1;this.shake=0;this.hitstop=0;
    this.numbers=true;this.started=false;
    this.enter();
  }
  get over(){return this.modal==='lost'||this.modal==='win';}
  get item(){return this.drops.find(d=>d.id===this.inspect)?.item;}
  get boss(){return this.foes.find(e=>e.boss&&!e.dead);}
  get possibleRevive(){return this.hero.revives>0;}
  get shrineCost(){return Math.ceil(this.stats.maxHp*.134);}
  get forge(){return this.clear;}
  get refreshCost(){return 24+14*(this.shop?.visits||0);}
  get salvageLeft(){return this.drops.reduce((a,d)=>a+salvageValue(d.item),0);}
  get weapon(){return this.hero.equip.weapon.gear;}
  emit(type,data){this.events.push({type,data});}
  takeEvents(){const q=this.events;this.events=[];return q;}
  // Keep variable parts separate until the HUD chooses a language.
  tell(...parts){this.emit('notice',parts);}
  fx(kind,at,duration,extra={}){
    if(this.effects.length>280)this.effects.shift();
    this.effects.push({id:this.fxId++,kind,x:at.x,z:at.z,duration,life:duration,...extra});
  }
  mark(kind,at,extra={}){
    this.marks.push({kind,x:at.x,z:at.z,style:'red',left:extra.wait,...extra});
  }
  shoot(from,a,speed,mult,color,extra={}){
    this.projectiles.push({x:from.x,z:from.z,a,speed,mult,color,enemy:false,hitIds:[],...extra});
  }
  hurt(amount,source,enemy){return hurt(this,amount,source,enemy);}
  peal(at,power,r){peal(this,at,power,r);}
  statRefresh(restore=false){
    const prev=this.stats,h=this.hero;
    this.stats=derive(h);
    if(restore)h.hp+=Math.max(0,this.stats.maxHp-prev.maxHp);
    h.hp=Math.min(h.hp,this.stats.maxHp);
  }
  begin(){
    if(this.started)return;
    this.started=true;this.emit('start');this.saveSoon();
  }
  enter(route){
    const h=this.hero;
    this.room=makeRoom(route);this.stage=this.room.stage;
    this.flow=new Flow(this.room);
    this.history.push({...this.room,features:undefined,blocks:undefined,gates:undefined});
    this.trial=null;this.pledged=false;this.duel=null;Object.assign(h,newMarks());
    this.roomTime=0;this.clear=false;this.fullChime=false;
    this.shop=null;this.blessing=null;this.bellTime=0;this.inspect=null;
    this.projectiles=[];this.foes=[];this.fields=[];this.marks=[];this.drops=[];this.routes=[];
    this.effects=[];this.orbs=[];this.hitstop=0;this.shake=0;
    Object.assign(h,this.room.start,{dash:0,departure:null,answer:null,chant:0,travel:0,charges:2,attack:null,techCd:0,spellCd:0,attackCd:0,
      comboTime:0,combo:0,reserveCd:0,switchCd:0,linkWindow:0,comboReady:0,shield:0,shieldTime:0,invul:1.21,speed:0,pain:0,dashCd:this.stats.dashTime,echo:0});
    h.wind=0;h.stars=[];h.starCd=0;h.manaCd=0;h.filament=0;
    if(h.vow==='mage')h.mana=Math.max(h.mana,72);
    if(this.stage>0)h.hp=Math.min(this.stats.maxHp,h.hp+this.stats.maxHp*(this.assist?.31:.119));
    eraseTape(this);beginEncounter(this);
    h.facing=angle(h,this.foes[0]);resetPet(this);
    this.modal='';
    this.emit('room',this.stage);
    if(this.started)this.saveSoon();
  }
  drop(pos,opts={}){
    const q=safePoint(this.room,pos,.52);
    const id=this.id++;
    const level=Math.max(1,this.stage+1);
    const item=rollItem(this.random,id,level,opts);
    if(item.unique&&!this.discoveries.includes(item.unique))this.discoveries.push(item.unique);
    const d={...q,id,item,spawn:this.time};
    this.drops.push(d);
    this.emit(item.tier>=2?'rare':'loot');
    this.fx('sparks',q,.663,{size:1,color:[0xffdd9e,0x6adeff,0xce7cff,0xff9933][item.tier],count:16});
    return d;
  }
  killed(e){
    if(e.champion)return;
    if(e.twin){fellTwin(this,e);return;}
    const h=this.hero;
    dropKey(this,e);
    h.kills++;
    this.counts.kills++;
    if(e.elite){h.elites++;if(!e.crucible)this.counts.elites++;}
    if(e.boss)h.bosses++;
    this.bestiary[e.type]=(this.bestiary[e.type]||0)+1;
    this.fx('death',e,.528,{size:e.scale,color:e.boss?0xf1ab4d:0xab4644,count:e.boss?46:15,unit:e.id});
    this.emit(e.boss?'roar':'kill');
    if(this.room.curse==='sparks')this.mark('circle',e,{r:1.432,wait:1.136,hit:13+this.stage*1.21,style:'ember'});
    if(e.type==='anchor'){
      this.counts.anchors++;
      if(this.counts.anchors===2)wave(this,++this.wave);
      this.tell('Разбито якорей • ',this.counts.anchors,' из 3');
    }
    this.orbs.push({x:e.x,z:e.z,id:this.id++,kind:'coin',worth:e.boss?35:e.elite?8:this.random.int(1,3),start:this.time});
    if(h.hp<this.stats.maxHp*.857&&this.random()<.112){
      this.orbs.push({x:e.x+.218,z:e.z+.167,id:this.id++,kind:'heart',worth:.078,start:this.time});
    }
    if(this.stage===0&&e.type==='brute')this.drop(e,{slot:'weapon',gear:this.random.pick(['pike','crossbow']),tier:1});
    else if(e.elite&&!e.crucible)this.drop(e,{tier:this.random()<.38?2:1});
    else if(!e.boss&&this.stage>0&&this.random()<.096)this.drop(e,{luck:Math.min(.06,this.stage*.004)});
    h.xp+=e.xp;
    while(h.xp>=needed(h.level)){
      h.xp-=needed(h.level);h.level++;this.pendingLevels++;
      this.statRefresh(true);
      heal(this,this.stats.maxHp*.162);
    }
  }
  finishRoom(){
    const h=this.hero;
    eraseTape(this);this.hero.stars=[];Object.assign(h,newMarks());
    this.clear=true;this.hero.departure=null;this.hero.answer=null;this.fields=[];this.marks=[];this.projectiles=[];
    const loc=this.room.goal==='intro'?{x:.04,z:2.356}:this.room.exit;
    let i=0;
    const place=()=>safePoint(this.room,shift(loc,-1.755+i++*.788,1.937),.54);
    for(const reward of this.room.rewards){
      if(reward==='river'||reward==='spire'){
        const unique=(reward==='river'?riverGifts:skyGifts)[this.room.goal],slot=uniques[unique].slot;
        const gear=slot==='weapon'?{gear:this.weapon}:{};
        this.drop(place(),{unique,tier:3,slot,...gear});
      }
      if(reward==='boss')this.drop(place(),{tier:3});
      if(reward==='steel'){
        // The armory offers a way for a mage to replace a starter staff.
        const staff=h.vow==='mage'&&(![h.equip.weapon,h.reserve].some(w=>w?.gear==='staff'&&w.level>=this.stage-1)||this.stage<3);
        this.drop(place(),{slot:'weapon',tier:this.random()<.384?2:1,...(staff?{gear:'staff'}:{})});
      }
      if(reward==='ward')this.drop(place(),{slot:this.random.pick(['chest','boots']),tier:this.random()<.6?2:1});
      if(reward==='altar')this.pendingLevels++;
      if(reward==='copper'){h.gold+=50;h.potions=Math.min(maxPotions,h.potions+1);}
      if(reward==='heart'){h.maxBonus+=18;this.statRefresh(true);heal(this,this.stats.maxHp);}
      if(reward==='vault')this.drop(place(),{tier:this.random()<.323?3:2});
    }
    if(this.stage===0){this.drop(place(),{slot:'chest',tier:1});h.enamel+=2;}
    if(this.room.goal==='boss')h.enamel++;
    if(this.room.ordeal){
      h.enamel++;h.ordeals++;
      this.drop(place(),{tier:this.random()<.21?3:2});
    }
    if(this.stage===0||this.room.goal==='boss'){
      h.hp=this.stats.maxHp;h.potions=maxPotions;
    }else h.potions=Math.min(maxPotions,h.potions+1);
    const staffOffer=h.vow==='mage'&&[4,8].includes(this.stage);
    this.shop={rest:false,visits:0,offer:rollItem(this.random,this.id++,this.stage+2,
      {tier:this.stage>=4?2:1,...(staffOffer?{gear:'staff',slot:'weapon'}:{})})};
    // Route offers depend on the world and prior choices, not combat RNG.
    this.routes=nextRoutes(rng(this.seed^Math.imul(this.stage+1,0x45d9f3b)),this.stage,this.history);
    this.clearAt=this.time;offerRescue(this);
    this.emit('cleared');
    this.tell(this.trial?'Отворите клетку • F рядом или G на карте':this.stage===finalStage?this.sky?'Башня открыта рассвету • G':'Челнок ждёт у причала':this.stage===crossingStage?'Последний путь открыт':this.stage===0?'Ударьте в колокол • F':'Путь открыт • F у ворот');
    this.saveSoon();
  }
  levelUp(){
    if(this.pendingLevels<=0||this.modal||this.hero.hp<=0)return;
    this.choices=perkChoices(this.random,this.hero);
    this.modal='talent';this.emit('level');
    this.saveSoon();
  }
  chooseTalent(key){
    if(this.modal!=='talent'||!this.choices.includes(key))return false;
    const h=this.hero;
    h.perks[key]=(h.perks[key]||0)+1;
    this.pendingLevels--;this.choices=[];this.statRefresh(true);
    this.modal='';this.emit('equip');
    this.fx('burst',h,.63,{size:1.95,color:0xffcf64});this.levelUp();
    this.saveSoon();
    return true;
  }
  rerollChoices(){
    if(this.modal!=='talent'||this.reroll<1)return;
    this.reroll--;
    const old=this.choices.join(',');
    for(let i=0;i<5;i++){this.choices=perkChoices(this.random,this.hero);if(old!==this.choices.join(','))break;}
    this.saveSoon();
  }
  updateOrbs(dt){
    const h=this.hero;
    for(const o of this.orbs){
      const m=dist(h,o),age=this.time-o.start;
      if(age<.235)continue;
      if(m<.48||age>8.943){
        if(o.kind==='coin')h.gold+=o.worth;
        else heal(this,o.worth*this.stats.maxHp);
        o.taken=true;
        this.emit('coin');
      }else if(m<3.724||age>4||this.clear){
        const f=Math.min(1,dt*(7.313+age*4.311)/m);
        o.x+=(h.x-o.x)*f;o.z+=(h.z-o.z)*f;
      }
    }
    this.orbs=this.orbs.filter(o=>!o.taken);
  }
  nearby(){
    const h=this.hero;
    if(this.duel)return this.room.bell&&dist(h,this.room.bell)<3.41&&this.bellTime<=0?{kind:'bell',target:this.room.bell,label:'Ударить в колокол'}:null;
    let closest=null;
    for(const d of this.drops)if(dist(h,d)<1.822&&(!closest||dist(h,d)<dist(h,closest)))closest=d;
    if(closest)return {kind:'loot',target:closest,label:closest.item.name};
    if(this.clear&&this.stage===0&&dist(h,this.room.bell)<4.87)return {kind:'exit',target:this.room.bell,label:'Ударить в колокол'};
    if(this.clear&&this.stage&&dist(h,this.room.exit)<2.71)return {kind:'exit',target:this.room.exit,label:this.stage===finalStage?'Встретить рассвет':this.stage===crossingStage?'Выбрать последний путь':'Перейти дальше'};
    if(this.clear&&this.trial?.status==='ready'&&dist(h,this.trial)<2.517)return {kind:'rescue',target:this.trial,label:'Клетка • Вылазка'};
    if(!this.clear&&!this.blessing&&this.room.shrine&&dist(h,this.room.shrine)<2.38)return {kind:'shrine',target:this.room.shrine,label:'Кровная клятва'};
    if(!this.clear&&this.room.bell&&dist(h,this.room.bell)<3.41&&this.bellTime<=0)return {kind:'bell',target:this.room.bell,label:'Оглушить врагов'};
    return null;
  }
  interact(id){
    if(this.modal)return;
    const drop=!this.duel&&id!=null&&this.drops.find(d=>d.id===id&&dist(this.hero,d)<1.822);
    const a=drop?{kind:'loot',target:drop}:this.nearby();
    if(!a)return;
    if(a.kind==='bell')this.peal(a.target,.582,5.66);
    if(a.kind==='exit')this.gateway();
    if(a.kind==='rescue')askRescue(this);
    if(a.kind==='shrine')this.modal='shrine';
    if(a.kind==='loot'){this.modal='loot';this.inspect=a.target.id;this.emit('bag');}
  }
  acceptShrine(){
    if(this.modal!=='shrine'||this.hero.hp<=this.shrineCost||this.blessing)return;
    this.hero.hp-=this.shrineCost;
    this.blessing=this.room.shrine.blessing;
    this.modal='';
    this.fx('peal',this.room.shrine,.527,{size:3.38,color:0xf25958});
    this.emit('cast');this.tell(blessings[this.blessing].text);
    this.saveSoon();
  }
  gateway(){
    if(!this.clear||this.modal)return;
    this.updateOrbs(1);
    for(const o of this.orbs){if(o.kind==='coin')this.hero.gold+=o.worth;else heal(this,o.worth*this.stats.maxHp);}
    this.orbs=[];
    if(this.stage===0&&!this.hero.element){
      this.modal='element';this.emit('bell');this.bellTime=2.251;
    }else if(this.stage===crossingStage){
      this.modal='crossing';
    }else if(this.stage===finalStage){
      this.hero.gold+=this.salvageLeft;
      this.drops=[];
      this.modal='win';this.emit('win');
    }else this.modal='map';
    this.saveSoon();
  }
  cross(descend){
    if(this.modal!=='crossing'||!this.clear||this.stage!==crossingStage)return false;
    this.baseTime??=this.time;
    if(descend){
      // A 1.0–1.4 save at the final gate has no more offers yet.
      const branch=descend==='spire'?4:3;
      if(this.routes[0]?.act!==branch){
        const random=rng(this.seed^Math.imul(this.stage+1,0x45d9f3b));
        this.routes=branch===4?spireRoutes(random,this.stage):nextRoutes(random,this.stage,this.history);
      }
      this.modal='map';this.emit('bell');
    }else{
      this.hero.gold+=this.salvageLeft;
      this.drops=[];this.routes=[];this.modal='win';this.emit('win');
    }
    this.saveSoon();return true;
  }
  attune(key){
    if(this.modal!=='element'||!elements[key])return;
    this.hero.element=key;this.hero.resonance=100;
    this.statRefresh();this.modal='map';this.emit('cast');this.saveSoon();
  }
  travel(index){
    if(this.modal!=='map'||!this.routes[index])return;
    this.hero.gold+=this.salvageLeft;
    const r=this.routes[index];
    this.enter(this.pledged&&r.goal!=='boss'?{...r,ordeal:true}:r);
  }

  setReserve(item){
    const h=this.hero;
    if(item?.slot!=='weapon'||item===h.equip.weapon||item===h.reserve)return false;
    const i=h.bag.indexOf(item);
    if(h.reserve&&i<0&&h.bag.length>=capacity)return false;
    if(i>=0)h.bag.splice(i,1);
    if(h.reserve)h.bag.push(h.reserve);
    h.reserve=item;h.reserveCd=this.clear?0:Math.max(h.reserveCd,h.techCd);
    this.emit('equip');this.tell('Второе оружие готово • V');
    return true;
  }
  switchArms(){
    const h=this.hero;
    if(!h.reserve||h.dash>0||h.switchCd>0&&!this.clear||h.hp<=0)return false;
    const previous=this.weapon;
    [h.equip.weapon,h.reserve]=[h.reserve,h.equip.weapon];
    [h.techCd,h.reserveCd]=[h.reserveCd,h.techCd];
    const linked=!this.clear&&previous!==this.weapon&&h.linkWindow>0;
    h.comboReady=linked?3.18:0;h.linkWindow=0;
    h.combo=0;h.comboTime=0;h.attack=null;
    h.attackCd=this.clear?0:linked?.031:.126;h.switchCd=this.clear?0:1.17;
    h.swapCount++;this.statRefresh();
    this.emit('change');this.fx('burst',h,.284,{size:linked?1.911:1.02,color:linked?0xffcc5c:0xe2dbcb});
    if(linked)this.tell('Связка • ',this.stats.weapon.swing);
    this.saveSoon();
    return true;
  }
  swap(item){
    const h=this.hero,k=item.slot,old=h.equip[k];
    const index=h.bag.indexOf(item);
    if(index!==-1)h.bag.splice(index,1);
    if(old){
      if(h.bag.length>=capacity)return false;
      h.bag.push(old);
    }
    h.equip[k]=item;
    h.attack=null;h.comboTime=0;
    if(k==='weapon'){h.linkWindow=0;h.comboReady=0;}
    this.statRefresh();
    this.emit('equip');
    return true;
  }
  take(mode) {
    if(this.modal!=='loot'||!this.item)return false;
    const h=this.hero,item=this.item;
    if(mode==='reserve'){if(!this.setReserve(item))return false;}
    else if(mode==='smelt'){h.gold+=salvageValue(item);this.emit('coin');}
    else if(mode==='bag'){
      if(h.bag.length>=capacity)return false;
      h.bag.push(item);this.emit('bag');
    }else if(mode==='equip'){if(!this.swap(item))return false;}
    else return false;
    this.drops=this.drops.filter(d=>d.id!==this.inspect);
    this.modal='';this.inspect=null;
    this.saveSoon();
    return true;
  }
  bagAction(id,mode){
    const h=this.hero;
    if(this.modal!=='bag'&&this.modal!=='map')return false;
    const item=[...h.bag,h.reserve,...Object.values(h.equip)].find(it=>it&&String(it.id)===String(id));
    if(!item)return false;
    const idx=h.bag.indexOf(item);
    if(mode==='reserve'&&idx>=0){if(!this.setReserve(item))return false;}
    else if(item===h.reserve&&mode==='equip')return this.switchArms();
    else if(item===h.reserve&&mode==='store'&&h.bag.length<capacity){
      h.bag.push(item);h.reserve=null;h.linkWindow=0;h.comboReady=0;
    }
    else if(mode==='equip'&&idx>=0)this.swap(item);
    else if(mode==='smelt'&&idx>=0){h.bag.splice(idx,1);if(item.stamp)h.enamel++;h.gold+=salvageValue(item);this.emit('coin');}
    else if(mode==='upgrade'&&this.forge&&item.boost<3&&h.gold>=smithCost(item)){
      h.gold-=smithCost(item);item.boost++;
      this.statRefresh(true);this.emit('forge');
    }else return false;
    this.saveSoon();return true;
  }
  buy(which){
    if(!this.shop||!this.forge||!['bag','map'].includes(this.modal))return false;
    const h=this.hero;
    if(which==='rest'&&h.gold>=12&&h.hp<this.stats.maxHp&&!this.shop.rest){
      h.gold-=12;h.hp=this.stats.maxHp;this.shop.rest=true;this.emit('drink');
    }else if(which==='potion'&&h.gold>=10&&h.potions<maxPotions){
      h.gold-=10;h.potions++;this.emit('drink');
    }else if(which==='gear'&&this.shop.offer&&h.gold>=32&&h.bag.length<capacity){
      h.gold-=32;h.bag.push(this.shop.offer);this.shop.offer=null;this.emit('equip');
    }else if(which==='refresh'&&h.gold>=this.refreshCost){
      h.gold-=this.refreshCost;
      this.shop.visits=(this.shop.visits||0)+1;
      const r=this.random();
      const tier=this.stage>=4?(r<.197?3:2):(r<.4?2:1);
      const it=rollItem(this.random,this.id++,this.stage+2,{tier});
      if(it.unique&&!this.discoveries.includes(it.unique))this.discoveries.push(it.unique);
      this.shop.offer=it;this.emit('forge');
    }else return false;
    this.saveSoon();return true;
  }
  fall(){
    if(this.duel)return;
    const h=this.hero;
    if(this.possibleRevive){
      this.modal='revive';this.emit('down');
    }else{
      this.modal='lost';this.emit('lost');
    }
    this.saveSoon();
  }
  revive(){
    const h=this.hero;
    if(this.modal!=='revive'||h.revives<=0)return;
    eraseTape(this);Object.assign(h,newMarks());h.revives--;h.answer=null;h.departure=null;
    h.hp=this.stats.maxHp*.68;h.invul=2.686;h.potions=Math.max(h.potions,1);
    h.resonance=100;h.spellCd=0;h.techCd=0;h.pain=0;
    this.hitstop=0;
    this.projectiles=this.projectiles.filter(p=>!p.enemy);
    this.marks=this.marks.filter(p=>p.friendly);
    this.modal='';this.peal(h,.58,5.31);
    this.saveSoon();
  }
  step(dt,input={}){
    if(!this.started||this.modal)return;
    this.time+=dt;this.roomTime+=dt;
    this.shake=Math.max(0,this.shake-dt*1.513);
    this.bellTime=Math.max(0,this.bellTime-dt);
    for(const f of this.effects)f.life-=dt;
    this.effects=this.effects.filter(f=>f.life>0);
    action(this,dt,input);
    if(this.duel)judge(this,dt);
    if(!this.duel)this.updateOrbs(dt);
    if(this.modal)return;
    if(this.pendingLevels>0)this.levelUp();
    if(input.interact&&!this.modal)this.interact(input.targetId);
  }
  saveSoon(){this.emit('save');}
  snapshot(){
    const {flow,stats,events,random,effects,...data}=this;
    return JSON.stringify({version:VERSION,state:random.state(),data});
  }
  static restore(raw){
    const {version,state,data}=JSON.parse(raw);
    if(!Number.isInteger(version)||version<1||version>VERSION||!data.started||!data.room||data.stage<0||data.stage>(version<6?crossingStage:finalStage)||!Number.isFinite(data.hero?.hp)||!data.hero.equip?.weapon)throw new Error('Некорректная запись похода');
    const g=Object.assign(Object.create(Run.prototype),data);
    g.hero={...smithDefaults(),...flockDefaults(),...wizardDefaults(),...reserveDefaults(),...answerDefaults(),...g.hero};
    if(version<11){g.tape=null;g.sky=null;Object.assign(g.hero,echoDefaults());}
    if(version<10){g.duel=null;Object.assign(g.hero,maskDefaults());}
    if(version<9)Object.assign(g.hero,answerDefaults());
    if(version<6){g.baseTime=null;g.tide=null;g.hero.wind=0;}
    if(version<5){
      // Credit enamel already earned by a pre-smith journey.
      g.hero.enamel=(g.stage>0||g.clear?2:0)+g.hero.bosses;
      g.pledged=false;
    }
    if(version<2){
      // Earlier builds let actors and drops slip behind the back wall.
      // Keep combat data and reposition only the out-of-bounds objects.
      for(const q of [g.hero,...g.foes,...g.drops,...g.orbs]){
        const r=q.r||.39;
        if(q.z<g.room.back+1.164+r)Object.assign(q,safePoint(g.room,q,r));
      }
    }
    g.random=rng(state);g.stats=derive(g.hero);
    g.flow=new Flow(g.room);
    g.effects=[];g.events=[];g.hitstop=0;
    if(['bag','engrave','pause','settings','help','codex','confirm'].includes(g.modal))g.modal='';
    g.emit('room',g.stage);return g;
  }
}
