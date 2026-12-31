import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rng,DX,DZ,RX,RZ,TILT} from '../src/math.js';
import {makeRoom,nextRoutes} from '../src/game/rooms.js';
import {chartBounds,floorPlan} from '../src/ui/chart.js';
import {tr,selectLanguage} from '../src/locale/index.js';
import {Input} from '../src/ui/input.js';
import {TouchPad} from '../src/ui/touch.js';

test('local chart fits every corner of all six layouts and the starting bridge',()=>{
  const rooms=[makeRoom()];
  for(let stage=0;stage<12;stage++){
    const pick=rng(2794+stage);
    for(let i=0;i<7;i++)for(const route of nextRoutes(pick,stage,[]))rooms.push(makeRoom(route));
  }
  const layouts=new Set(rooms.map(r=>r.layout));
  assert.equal(layouts.size,7);
  for(const r of rooms){
    for(const [w,h] of [[150,69],[240,193],[452,238],[682,412]]){
      const {scale,midX,midZ}=chartBounds(r,w,h);
      for(const x of [r.left,r.right])for(const z of [r.front,r.back]){
        assert.ok(Math.abs((x-midX)*RX+(z-midZ)*RZ)*scale<=w/2+1e-6);
        assert.ok(Math.abs((x-midX)*DX+(z-midZ)*DZ)*TILT*scale<=h/2+1e-6);
      }
    }
    for(const lang of ['ru','en']){
      selectLanguage(lang);
      const plan=floorPlan(r,1);
      assert.doesNotMatch(plan,/NaN|Infinity|undefined/);
      assert.ok(plan.includes(lang==='ru'?r.title:tr(r.title)));
      if(lang==='en')assert.doesNotMatch(plan,/\p{Script=Cyrillic}/u);
      assert.equal(plan,floorPlan(makeRoom(r),1));
    }
  }
});

test('holding an attack through a talent selection does not buffer an action or stick after blur',()=>{
  const g={started:true,modal:'',clear:false};
  const touch=Object.assign(Object.create(TouchPad.prototype),{enabled:false,fingers:new Map()});
  const input=Object.assign(Object.create(Input.prototype),{held:new Set(),app:{run:g},touch});
  input.reset(true);
  for(const key of ['KeyD','KeyJ','KeyQ'])input.key({code:key,preventDefault(){}});
  g.modal='talent';input.reset();g.modal='';
  const held=input.take();
  assert.ok(held.attack&&held.mx>0);assert.ok(!held.spell);
  input.reset(true);
  const released=input.take();
  assert.equal(released.attack,false);
  assert.ok(!released.mx&&!released.mz);
});

