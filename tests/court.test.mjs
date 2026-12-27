import test from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/game/run.js';
import {free,nextRoutes} from '../src/game/rooms.js';
import {dist} from '../src/math.js';
import {emptyBook,pack,unpack,mergeBooks,recordProgress} from '../src/game/storage.js';
import {echoMask,feather,maskKeys,masksTick,rank} from '../src/game/masks.js';
import {invitation,enterCourt,challenge} from '../src/game/court.js';
import {damage} from '../src/game/combat.js';
import {pledge} from '../src/game/enamel.js';
import {askRescue,beginRescue} from '../src/game/flock.js';
import {spawn} from '../src/game/encounters.js';

const load=g=>unpack(pack(emptyBook(),g)).game;
function camp(stage=0){
  const g=new Run({seed:848131773,vow:'mage'});
  g.begin();
  if(stage){g.hero.element='frost';g.enter(nextRoutes(g.random,stage-1)[0]);}
  g.foes=[];g.finishRoom();g.gateway();g.attune('storm');
  return g;
}
function duel(id='boar',stage=0){
  const g=camp(stage);
  assert.ok(enterCourt(g));
  assert.ok(challenge(g,id));
  return g;
}
function protect(g){
  const e=g.foes[0];
  e.born=0;damage(g,e,1e4);
  g.step(1/60);
  assert.equal(e.hp,Math.ceil(e.maxHp*.5));assert.equal(g.duel.round,1);
  assert.ok(g.marks.length>=3);assert.ok(g.marks.every(m=>m.guard));
}
function defeat(g){
  protect(g);
  for(let i=0;i<265;i++)g.step(1/60);
  assert.equal(g.duel.round,2);
  damage(g,g.foes[0],1e4);g.step(1/60);
  assert.equal(g.modal,'verdict');assert.ok(g.hero.duels.at(-1).won);
}
test('the invite needs a tuned, cleared district and a real map choice',()=>{
  const g=camp();
  assert.ok(invitation(g));assert.equal(challenge(g,'boar'),false);
  g.modal='';assert.equal(enterCourt(g),false);
  g.gateway();assert.ok(enterCourt(g));assert.ok(!challenge(g,'hidden'));
  assert.equal(load(g).modal,'court');
  assert.ok(challenge(g,'boar'));assert.ok(!enterCourt(g));
  assert.equal(g.forge,false);assert.ok(!g.buy('gear'));
  assert.ok(!invitation(camp(12)));
});
test('each of the four corners leaves the master room for a real opening attack',()=>{
  for(const id of maskKeys)for(const x of [-6.91,10.51])for(const z of [-4.73,8.05]){
    const g=camp();Object.assign(g.hero,{x,z});enterCourt(g);challenge(g,id);
    const e=g.foes[0];
    assert.ok(free(g.room,e,e.r));assert.ok(dist(g.hero,e)>4.69);
    for(let j=0;j<280&&!e.cast;j++)g.step(1/60);
    assert.ok(e.cast,id+' cast');
    assert.deepEqual(load(g).foes[0].cast,e.cast);
  }
});
test('a loss and a timeout both return to the same path with the original resources and seed',()=>{
  for(const cause of ['life','clock']){
    const g=camp(1),h=g.hero;pledge(g);
    const expected=JSON.stringify([g.shop,g.routes,g.drops,g.trial,h.xp,h.revives,h.kills,g.random.state()]);
    Object.assign(h,{potions:3,resonance:81,hp:17,mana:34});
    enterCourt(g);challenge(g,'owl');assert.equal(h.potions,1);
    assert.ok(!askRescue(g));assert.ok(!g.nearby()||g.nearby().kind==='bell');
    if(cause==='life'){h.invul=0;g.hurt(4000,h);}
    else g.duel.remaining=.005;
    g.step(1/60);
    assert.equal(load(g).modal,'verdict');assert.equal(h.duels[0].won,false);assert.equal(rank(h,'owl'),0);
    assert.deepEqual([h.hp,h.potions,h.resonance,h.mana],[17,3,81,34]);
    assert.equal(JSON.stringify([g.shop,g.routes,g.drops,g.trial,h.xp,h.revives,h.kills,g.random.state()]),expected);
    assert.equal(g.pledged,true);
    g.modal='map';assert.ok(!invitation(g));
    assert.ok(askRescue(g));assert.ok(beginRescue(g,'rook'));
    assert.equal(load(g).trial.status,'active');
  }
});
test('guarded at half health, the three masters yield to a perfectly timed departure',()=>{
  for(const id of maskKeys){
    let g=duel(id);
    protect(g);
    const blocked=g.foes[0].hp;
    assert.equal(damage(g,g.foes[0],500),0);assert.equal(g.foes[0].hp,blocked);
    g=load(g);const h=g.hero;
    while(g.marks[0].left>.105)g.step(1/60);
    h.techCd=3;g.step(1/60,{roll:true,mx:1});
    for(let i=0;i<8;i++)g.step(1/60);
    assert.ok(h.answer);assert.equal(g.duel.countered,true);assert.equal(h.techCd,0);
    assert.equal(g.marks.length,0);assert.ok(g.foes[0].stun>0);
    damage(g,g.foes[0],500);g.step(1/60);
    assert.equal(g.modal,'verdict');assert.equal(h.answer,null);assert.equal(h.kills,0);
    assert.equal(h.revives,1);assert.equal(rank(h,id),1);
    assert.ok(load(g).hero.duels[0].countered);
  }
});
test('patient footwork can win the duel without a timed counter or a second reward',()=>{
  for(const id of maskKeys){
    const g=duel(id);
    const before=g.drops.length;
    defeat(g);
    assert.ok(!g.hero.duels[0].countered);assert.equal(g.drops.length,before);
    g.modal='map';assert.ok(!enterCourt(g));g.travel(0);
    assert.equal(rank(g.hero,id),1);assert.equal(g.duel,null);
  }
});
test('inconsistent challenger, round, resource reserve, district and duplicate ranks are rejected',()=>{
  const g=duel();protect(g);
  for(const change of [
    q=>q.duel.id='owl',q=>q.duel.guard=0,q=>q.duel.saved.potions=99,q=>q.duel.remaining=99,
    q=>q.duel.chapter=2,q=>q.foes[0].champion=false,q=>q.duel.unit=112,
    q=>q.hero.plumes=1,q=>q.hero.mirrorCd=-7,q=>q.hero.glass={x:0,z:4,left:3,armed:true},
    q=>q.hero.duels=[{won:true,id:'kite',stage:0,countered:false}]
  ]){
    const raw=JSON.parse(pack(emptyBook(),g));
    change(raw.journey.data);assert.throws(()=>unpack(JSON.stringify(raw)));
  }
  const done=duel('owl');defeat(done);
  done.hero.duels.push({...done.hero.duels[0]});
  assert.throws(()=>load(done));
});
function practice(id,n){
  const g=new Run({seed:222});g.begin();
  const h=g.hero;
  h.element='storm';
  h.duels=Array.from({length:n},(_,i)=>({id,won:true,countered:false,stage:4*i}));
  Object.assign(h,{x:-3,z:5,invul:0});
  const e=g.foes[0];
  Object.assign(e,{x:-1,z:5,hp:800,maxHp:800,born:0,stun:8});
  return g;
}
test('boar brands once per technique, pulls ordinary enemies at rank II and explodes twice at III',()=>{
  for(const n of [0,1,2,3]){
    const g=practice('boar',n),h=g.hero,e=g.foes[0],k={tech:true,a:0};
    const other=spawn(g,'husk',{x:1,z:5},{ready:true});
    echoMask(g,k);
    if(!n){assert.equal(h.brand,null);continue;}
    masksTick(g,.21);echoMask(g,k);
    assert.ok(h.brand.left<.6);assert.equal(other.knockX<0,n>=2);
    masksTick(g,.52);assert.ok(e.hp<800&&e.fire>0);
    const hp=e.hp;
    masksTick(g,.56);assert.equal(e.hp<hp,n===3);
    assert.equal(h.rites,n===3?2:1);assert.equal(h.brand,null);
  }
});
test('owl triggers by retracing a step, including dashing back to the print',()=>{
  for(const n of [1,2,3]){
    const g=practice('owl',n),h=g.hero;
    for(let i=0;i<19;i++)g.step(1/60,{mx:1,roll:!i});
    assert.ok(h.glass.armed);assert.equal(h.shield,0);
    for(let i=0;i<19;i++)g.step(1/60,{mx:-1,roll:!i});
    assert.equal(h.rites,1);assert.ok(h.shield>0);assert.equal(h.glass,null);
    assert.equal(g.foes[0].freeze>0,n>=2);assert.equal(h.charges,n===3?1:0);
    if(n===3)assert.ok(h.mirrorCd>4.4);
  }
  const g=practice('owl',1);
  g.step(1/60,{roll:true,mx:1});masksTick(g,4.4);assert.equal(g.hero.glass,null);
});
test('kite feathers are consumed by ordinary strikes with a target and restore spell time only at III',()=>{
  for(const n of [1,2,3]){
    const g=practice('kite',n),h=g.hero,e=g.foes[0];
    const other=spawn(g,'husk',{x:1,z:5},{ready:true}),hp=other.hp;
    const charges=n===3?5:3;
    h.spellCd=8;feather(g);echoMask(g,{tech:true});
    assert.equal(h.plumes,charges);echoMask(g,{});
    assert.equal(h.plumes,charges-1);assert.ok(e.hp<800);
    assert.equal(other.hp<hp,n>=2);assert.equal(h.spellCd,n===3?7.55:8);
    g.foes=[];echoMask(g,{});assert.equal(h.plumes,charges-1);
  }
});
test('the chronicle tracks the best rank per school without lending powers to another run',()=>{
  const book=emptyBook();
  recordProgress(book,practice('boar',2));recordProgress(book,practice('boar',1));
  const p=mergeBooks(book,{...emptyBook(),masks:{kite:3,boar:1,owl:2}});
  assert.deepEqual(p.masks,{boar:2,kite:3,owl:2});
  const fresh=new Run({seed:41});
  assert.deepEqual(fresh.hero.duels,[]);assert.equal(fresh.hero.rites,0);
});
