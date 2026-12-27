import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,capacity,needed} from '../src/game/run.js';
import {rng,dist,screenVector,RX,RZ,DX,DZ} from '../src/math.js';
import {Flow,free,clearSight,makeRoom,nextRoutes,safePoint} from '../src/game/rooms.js';
import {spawn,encounterTick} from '../src/game/encounters.js';
import {touches} from '../src/game/ai.js';
import {initialWeapon,smithCost,rollItem,salvageValue,derive,perks,perkChoices,uniques} from '../src/game/catalog.js';
import {castElement,damage,chill} from '../src/game/combat.js';
import {drive} from './driver.mjs';
const start=(seed=1)=>{const g=new Run({seed});g.begin();g.takeEvents();return g;};
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.step(1/60,input);};
const equip=(g,id)=>{const slot=uniques[id].slot;g.hero.equip[slot]=rollItem(g.random,g.id++,8,{tier:3,slot,unique:id});g.statRefresh(true);};
test('screen controls and world camera are inverse rotations',()=>{
  for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[4,-3]]){
    const q=screenVector(x,y);
    assert.ok(Math.abs(q.x*RX+q.z*RZ-x)<1e-10);
    assert.ok(Math.abs(q.x*DX+q.z*DZ-y)<1e-10);
  }
});
test('the held opening frame is idle, a pause stops simulation',()=>{
  const g=new Run({seed:9});
  const initial=g.snapshot();tick(g,200,{attack:true,mx:1});
  assert.equal(g.snapshot(),initial);
  g.begin();tick(g,17,{mx:1});
  assert.ok(g.time>0);assert.ok(g.hero.x>g.room.start.x);
  g.modal='bag';const now=g.snapshot();tick(g,300,{roll:true});
  assert.equal(g.snapshot(),now);assert.equal(Run.restore(now).modal,'');
});
test('one saved mid-attack run resumes with the same RNG, enemies and cooldowns',()=>{
  const a=start(483812);
  tick(a,61,{mx:.6,mz:-.8,attack:true});
  const b=Run.restore(a.snapshot());
  assert.ok(b.flow instanceof Flow);
  for(let i=0;i<410;i++){
    const input={attack:true,tech:i%200===0,ring:i%156===0,roll:i===100,mx:i<60?.81:0,mz:i<60?.583:0};
    a.step(1/60,input);b.step(1/60,input);
  }
  assert.deepEqual(JSON.parse(a.snapshot()),JSON.parse(b.snapshot()));
  assert.throws(()=>Run.restore('{}'));
  assert.throws(()=>Run.restore('bad save'));
});
test('all branches are accessible, distinct per chapter and deterministic for the world seed',()=>{
  const goals=new Set(),layouts=new Set(),curses=new Set();
  for(let seed=1;seed<=24;seed++){
    const random=rng(seed),history=[];
    for(let stage=0;stage<12;stage++){
      const choices=nextRoutes(random,stage,history);
      assert.equal(choices.length,stage%4===3?1:2);
      if(choices.length===2){assert.notEqual(choices[0].layout,choices[1].layout);assert.notEqual(choices[1].curse,'none');}
      for(const route of choices){
        const r=makeRoom(route);
        assert.ok(!history.some(p=>p.act===r.act&&p.layout===r.layout));
        goals.add(r.goal);layouts.add(r.layout);curses.add(r.curse);
        assert.ok(free(r,r.start,.336),'unsafe start '+r.title);
        assert.ok(free(r,r.exit,.336),'unsafe exit '+r.title);
        const flow=new Flow(r);
        flow.refresh(r.exit);
        assert.ok(Number.isFinite(flow.closest(r.start).cost),'route cut off '+r.title);
        for(const block of r.blocks){
          const p=safePoint(r,block,.64);
          assert.ok(free(r,p,.64));
          assert.ok(Number.isFinite(flow.closest(p).cost),'loot unreachable '+r.title);
        }
      }
      history.push(random.pick(choices));
    }
  }
  assert.deepEqual([...goals].sort(),['boss','chase','chime','hunt','seal']);
  assert.equal(layouts.size,6);assert.equal(curses.size,6);
  const a=start(1020),b=start(1020);
  for(let i=0;i<215;i++)b.random();
  a.finishRoom();b.finishRoom();
  assert.deepEqual(a.routes,b.routes);
});
test('bell, architecture and charge have real collision geometry',()=>{
  const g=start();
  assert.equal(clearSight(g.room,{x:-4,z:0},{x:4,z:0}),false);
  Object.assign(g.hero,{x:0,z:3.2,invul:0});
  g.step(1/60,{mz:-1,roll:true});
  assert.equal(g.hero.charges,1);
  assert.equal(g.hurt(10,g.hero),false);
  tick(g,18,{mz:-1});
  assert.ok(dist(g.hero,g.room.bell)>1.9);
  assert.equal(g.hurt(10,g.hero),true);
  const hp=g.hero.hp;
  assert.equal(g.hurt(100,g.hero),false);
  assert.equal(g.hero.hp,hp);
  tick(g,103);
  assert.equal(g.hero.charges,2);
  const line={kind:'lane',x:0,z:0,r:6,width:.6,a:0},ring={kind:'ring',x:0,z:0,r:5,inner:1.8};
  assert.ok(touches({x:.3,z:2,r:.3},line));
  assert.ok(!touches({x:0,z:-1,r:.3},line));
  assert.ok(!touches({x:0,z:1,r:.3},ring));
  assert.ok(touches({x:0,z:3,r:.3},ring));
});
test('attunement, ranked talents and reroll cannot be taken twice',()=>{
  const g=start();g.finishRoom();g.gateway();g.attune('storm');g.attune('ember');
  assert.equal(g.hero.element,'storm');
  g.travel(0);g.pendingLevels=2;g.levelUp();
  assert.equal(g.modal,'talent');
  const before=g.choices.join();g.rerollChoices();
  assert.notEqual(g.choices.join(),before);assert.equal(g.reroll,0);
  const after=g.choices.join();g.rerollChoices();assert.equal(g.choices.join(),after);
  assert.equal(g.chooseTalent('ash'),false);
  assert.ok(g.chooseTalent(g.choices[0]));assert.equal(g.modal,'talent');
  assert.ok(g.chooseTalent(g.choices[1]));assert.equal(g.modal,'');
  assert.equal(g.pendingLevels,0);assert.equal(g.chooseTalent('blade'),false);
  for(let i=0;i<30;i++){
    const cards=perkChoices(g.random,g.hero);
    assert.equal(cards.length,3);assert.equal(new Set(cards).size,3);
    for(const key of cards){
      const p=perks[key];assert.ok(!p.element||p.element==='storm');assert.ok((g.hero.perks[key]||0)<p.limit);
    }
    const k=g.random.pick(cards);g.hero.perks[k]=(g.hero.perks[k]||0)+1;
  }
});
test('equipment capacity, replacement, salvage, paid rest and forge are transactional',()=>{
  const g=start(),h=g.hero,q=g.drop(h,{slot:'weapon',gear:'pike',tier:2});
  g.interact();assert.equal(g.modal,'loot');
  const loaded=Run.restore(g.snapshot());assert.equal(loaded.item.name,q.item.name);
  h.bag=Array.from({length:capacity},(_,i)=>rollItem(g.random,1000+i,2));
  assert.equal(g.take('equip'),false);assert.equal(g.take('bag'),false);assert.equal(h.equip.weapon.id,'origin');
  h.bag.pop();assert.equal(g.take('equip'),true);assert.equal(h.bag.length,capacity);assert.equal(g.weapon,'pike');
  assert.equal(g.take('smelt'),false);assert.equal(g.drops.length,0);
  h.gold=999;g.modal='bag';
  assert.equal(g.bagAction(q.id,'upgrade'),false);
  g.finishRoom();
  const startGold=h.gold,init=g.stats.damage;
  let price=0;
  for(let i=0;i<3;i++){
    price+=smithCost(q.item);assert.ok(g.bagAction(q.id,'upgrade'));
  }
  assert.equal(h.gold,startGold-price);assert.equal(g.bagAction(q.id,'upgrade'),false);assert.ok(g.stats.damage>init);
  assert.equal(g.bagAction(q.id,'smelt'),false);
  assert.ok(g.bagAction('origin','smelt'));assert.equal(h.gold,startGold-price+salvageValue(initialWeapon()));
  const reward=g.shop.offer.id;
  assert.ok(g.buy('gear'));assert.equal(g.buy('gear'),false);assert.ok(h.bag.some(it=>it.id===reward));
  h.hp=20;assert.ok(g.buy('rest'));h.hp=20;assert.equal(g.buy('rest'),false);
  assert.equal(g.buy('potion'),false);
});
test('abandoned drops and travelling coins are credited exactly once',()=>{
  const g=start();g.finishRoom();
  g.orbs.push({...g.hero,kind:'coin',start:g.time,worth:11});
  const value=g.salvageLeft;
  g.gateway();assert.equal(g.hero.gold,11);g.attune('frost');g.travel(0);
  assert.equal(g.hero.gold,11+value);
  const stage=g.stage;g.travel(0);
  assert.equal(g.stage,stage);assert.equal(g.hero.gold,11+value);
});
test('chime enemies are finite even when the player stays outside',()=>{
  const g=start();const r=nextRoutes(rng(2),1)[1];g.enter(r);
  for(let i=0;i<80;i++){g.foes=[];encounterTick(g,1);}
  assert.equal(g.chime,0);assert.equal(g.wave,6);assert.equal(g.clear,false);
  Object.assign(g.hero,{x:0,z:3});g.foes=[];
  for(let i=0;i<1500;i++)encounterTick(g,1/60);
  assert.ok(g.fullChime);assert.ok(g.clear);
});
test('fire spreads on kill, ice shatters, lightning chains to another target',()=>{
  const same=element=>{
    const g=start(836),a=g.foes[0];g.hero.element=element;g.statRefresh();
    const b=spawn(g,'brute',{x:a.x+1.5,z:a.z},{ready:true});return {g,a,b};
  };
  {
    const {g,a,b}=same('ember');g.hero.perks.ash=1;a.hp=1;
    damage(g,a,1,{third:true});assert.ok(a.dead);assert.ok(b.hp<b.maxHp);
  }
  {
    const {g,a,b}=same('frost');g.hero.perks.shard=1;g.hero.perks.winterguard=1;
    chill(g,a,4);assert.ok(a.freeze>0);
    damage(g,a,1);assert.ok(g.hero.shield>0);assert.ok(b.hp<b.maxHp);
    assert.ok(a.freeze===0&&a.chill===1);
  }
  {
    const {g,a,b}=same('storm');damage(g,a,1,{crit:true});
    assert.ok(b.hp<b.maxHp);assert.ok(g.effects.some(f=>f.kind==='lightning'));
    castElement(g,a);assert.equal(g.fields[0].kind,'storm');
  }
});
test('the last chance relic, resurrection and permanent defeat work in that order',()=>{
  const g=start(),h=g.hero;equip(g,'mercy');h.invul=0;
  g.hurt(2000,h);assert.equal(h.hp,1);assert.equal(g.modal,'');
  h.invul=0;g.hurt(2000,h);assert.equal(g.modal,'revive');
  const b=Run.restore(g.snapshot());b.revive();
  assert.equal(b.hero.revives,0);assert.ok(b.hero.hp>0);assert.equal(b.hero.resonance,100);
  b.hero.invul=0;b.hurt(2000,h);assert.equal(b.modal,'lost');assert.equal(b.over,true);
  b.revive();assert.equal(b.hero.hp,0);
});
test('each named relic grants its advertised trait, item stats scale with tempering',()=>{
  for(const name of Object.keys(uniques)){
    const g=start(17);equip(g,name);const h=g.hero,it=h.equip[uniques[name].slot];
    assert.equal(derive(h).traits[name],true);
    const sum=i=>Object.values(derive(i)).filter(Number.isFinite).reduce((a,b)=>a+b);
    const s0=sum(h);it.boost=3;assert.ok(sum(h)>s0);
  }
});
for(const [element,gear,path,seed] of [['ember','sword',0,5],['storm','crossbow',1,7],['frost','pike',2,41]]){
  test('legal controls finish all thirteen rooms and see every boss phase · '+gear+' / '+element,()=>{
    const phases=new Set();
    const end=drive({element,gear,path,seed,onStep(g){const e=g.boss;if(e)phases.add(e.type+e.phase);}});
    assert.ok(end.win,'stopped at '+end.stage+' '+end.game.modal);
    assert.equal(end.game.hero.bosses,3);assert.equal(end.game.history.length,13);
    assert.equal(phases.size,9);
    assert.ok(end.kills>100);assert.ok(end.game.hero.level>=8);
    assert.ok(end.game.hero.xp<needed(end.game.hero.level));
    assert.ok(end.summary.every(r=>r[2]<98));assert.ok(end.time<650);
    assert.ok(!end.game.routes.length);
  });
}
