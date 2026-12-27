import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run} from '../src/game/run.js';
import {pack,unpack} from '../src/game/storage.js';
import {beginRescue,askRescue,rescueTick,choosePet,cyclePet,petTick,petTechnique} from '../src/game/flock.js';
import {damage,pulseFields} from '../src/game/combat.js';
import {nextRoutes,free} from '../src/game/rooms.js';
import {drive} from './driver.mjs';

function camp(){
  const g=new Run({seed:247});
  g.begin();g.enter(nextRoutes(g.random,0)[0]);g.foes=[];g.finishRoom();
  return g;
}
test('the cage can be passed, opened via F or selected from the route map',()=>{
  const g=camp();
  const t=g.trial;
  assert.equal(t.status,'ready');assert.ok(free(g.room,t));
  Object.assign(g.hero,{x:t.x,z:t.z});
  g.interact();assert.equal(g.modal,'rescue');
  assert.equal(beginRescue(g,'invalid'),false);
  const save=unpack(pack({},g)).game;assert.equal(save.modal,'rescue');
  g.modal='';g.gateway();assert.ok(askRescue(g));
  assert.equal(t.back,'map');g.modal=t.back;
  g.travel(0);assert.equal(g.trial,null);
  assert.equal(g.stage,2);assert.equal(g.hero.rescues,0);
});
test('two key carriers, pickups and the return to the cage persist across saves',()=>{
  let g=camp();
  const roads=JSON.stringify(g.routes),shop=JSON.stringify(g.shop);
  g.gateway();askRescue(g);assert.ok(beginRescue(g,'moth'));
  assert.equal(g.foes.filter(q=>q.hasKey).length,2);
  assert.equal(g.forge,false);
  assert.equal(beginRescue(g,'rook'),false);
  for(const q of g.foes.filter(q=>q.hasKey)){q.born=0;damage(g,q,9000);}
  assert.equal(g.trial.keys.length,2);
  g=unpack(pack({},g)).game;
  while(g.trial.keys.length){
    const k=g.trial.keys[0];Object.assign(g.hero,{x:k.x,z:k.z});rescueTick(g,.01);
  }
  assert.equal(g.trial.found,2);
  Object.assign(g.hero,{x:g.trial.x,z:g.trial.z});rescueTick(g,.01);
  assert.equal(g.trial.status,'free');assert.equal(g.hero.rescues,1);
  assert.ok(g.clear);assert.equal(g.foes.length,0);
  assert.equal(JSON.stringify(g.routes),roads);assert.equal(JSON.stringify(g.shop),shop);
  assert.equal(askRescue(g),false);
  g=unpack(pack({},g)).game;
  assert.equal(g.hero.pet.type,'moth');
  assert.equal(g.hero.friends.moth,1);
  assert.equal(choosePet(g,'newt'),false);
  g.gateway();g.travel(0);assert.equal(g.hero.pet.type,'moth');
});
test('a missed deadline keeps the primary route but yields no companion or second shop',()=>{
  const g=camp(),offer=g.shop.offer.id;
  askRescue(g);beginRescue(g,'rook');
  rescueTick(g,100);
  assert.equal(g.trial.status,'failed');assert.ok(g.clear);
  assert.equal(g.shop.offer.id,offer);assert.equal(g.hero.pet,null);
  assert.equal(g.hero.rescues,0);assert.equal(askRescue(g),false);
  g.gateway();g.travel(0);assert.equal(g.stage,2);
});
test('camp switching, automatic mark, a healing circle and fire coals serve distinct roles',()=>{
  const g=camp(),h=g.hero;h.friends={rook:2,moth:1,newt:3};
  assert.ok(choosePet(g,'newt'));assert.ok(cyclePet(g));
  assert.equal(h.companion,'rook');
  g.gateway();g.travel(0);assert.equal(cyclePet(g),false);
  const foe=g.foes[0];Object.assign(foe,{x:h.x+.4,z:h.z+.2,born:0,hp:800});
  petTick(g,.51);assert.equal(foe.cutBonus,.2);
  assert.ok(foe.cut>2);
  g.clear=true;choosePet(g,'moth');g.clear=false;
  h.hp-=30;const initial=h.hp;
  petTick(g,4.2);pulseFields(g,.2);
  assert.ok(h.hp>initial&&h.shield>0);
  g.clear=true;choosePet(g,'newt');g.clear=false;petTick(g,.51);
  petTechnique(g);assert.ok(g.marks.some(m=>m.friendly==='coal'));
  pulseFields(g,1.45);assert.ok(foe.fire>0);
});
for(const pets of [['rook','moth','newt'],['newt','newt','newt']]){
  test('a full journey with three optional fights · '+pets.join(' / '),()=>{
    const {game:g,win}=drive({seed:112781,gear:'staff',element:'storm',path:2,pets});
    assert.ok(win);assert.equal(g.hero.rescues,3);
    assert.equal(g.hero.friends.newt,pets[0]==='newt'?3:1);
    assert.equal(g.hero.bosses,3);
    assert.equal(g.bestiary.trapper,6);
  });
}

test('both rescue endings close an unused seal before the automatic checkpoint',()=>{
  for(const rescued of [true,false]){
    const g=camp(),h=g.hero;
    g.gateway();askRescue(g);assert.ok(beginRescue(g,'moth'));
    h.evades=1;h.answer={x:h.x,z:h.z,left:1.16};
    if(rescued){
      g.trial.found=2;
      Object.assign(h,{x:g.trial.x,z:g.trial.z});
    }else g.trial.left=.001;
    rescueTick(g,.02);
    assert.equal(g.trial.status,rescued?'free':'failed');
    const save=unpack(pack({},g)).game;
    assert.ok(save.clear);
    assert.equal(save.hero.answer,null);
    assert.equal(save.hero.evades,1);
  }
});
