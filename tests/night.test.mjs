import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {View} from '../src/art/view.js';
import {LowerCity,stormFlash,weather} from '../src/art/nightfall.js';
import {TILT} from '../src/math.js';
import {Run} from '../src/game/run.js';

function camera(){
  const view=Object.create(View.prototype);
  view.camera=new T.OrthographicCamera(-1,1,1,-1,.1,120.1);
  view.focus=new T.Vector3();
  view.u={viewDir:{value:new T.Vector3()}};
  return view;
}
test('the lower opening angle and the combat projection both round-trip mouse targeting',()=>{
  const v=camera();
  for(const [w,h] of [[1024,640],[1024,768],[1440,900],[1920,810]]){
    v.w=w;v.h=h;
    for(const zoom of [.815,.914,1,1.42])for(const fade of [1,.52,.013,0]){
      v.focus.set(11*fade-4,1.26,12*fade-5);v.prologue=fade;v.zoom=zoom;v.updateCamera();
      if(!fade)assert.equal(v.tilt,TILT);
      for(const x of [-7.38,0,9.62])for(const z of [-5.7,1.71,9]){
        const px=v.project(x,z),q=v.ground(px.x,px.y);
        assert.ok(Math.abs(q.x-x)+Math.abs(q.z-z)<1e-8);
        const ndc=new T.Vector3(x,0,z).project(v.camera);
        assert.ok(Math.abs(px.x-w*(.5+.5*ndc.x))<1e-6);
        assert.ok(Math.abs(px.y-h*(.5-.5*ndc.y))<1e-6);
      }
    }
  }
});

test('all three moving city ridges stay behind the playfield in all four corners',()=>{
  const scene=new T.Scene(),city=new LowerCity(scene,{}),v=camera();
  let cost=0;
  for(const mesh of city.strata){
    const g=mesh.geometry;cost+=g.index.count/3;
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    assert.ok(g.index.array.every(x=>x<g.attributes.position.count));
  }
  assert.ok(cost>15000&&cost<100000,cost);
  for(const x of [-12,12])for(const z of [-12,12])for(const fade of [1,0]){
    Object.assign(v,{w:1920,h:810,zoom:1.42,prologue:fade});
    v.focus.set(x,1.29,z);v.updateCamera();
    city.update(v.camera,v.focus,v.height,!!fade);scene.updateMatrixWorld(true);
    for(const mesh of city.strata){
      const m=new T.Matrix4().multiplyMatrices(v.camera.matrixWorldInverse,mesh.matrixWorld);
      const p=new T.Vector3(),pos=mesh.geometry.attributes.position;
      for(let i=0;i<pos.count;i+=7){
        p.fromBufferAttribute(pos,i).applyMatrix4(m);
        assert.ok(p.z< -57&&p.z> -119,String(p.z));
      }
    }
  }
  for(const mesh of city.strata){mesh.geometry.dispose();mesh.material.dispose();}
});

test('weather is finite, repeatable and independent of encounter randomness',()=>{
  const game=new Run({seed:3232}),original=game.random.state();
  const timeline=[];
  const sink={add(...args){assert.ok(args.every(Number.isFinite));timeline.push(args);}};
  const paint=()=>{
    timeline.length=0;
    for(const act of [0,1,2,3]){
      for(const time of [0,1.53,5.2,61.205]){
        weather({spark:sink,halo:sink},{...game.room,act},time,0,true,game.hero);
        const light=stormFlash(time,act);
        assert.ok(light>=0&&light<=1);
        if(act===1||act===2)assert.equal(light,0);
      }
    }
    return JSON.stringify(timeline);
  };
  const a=paint();assert.ok(timeline.length>1000);assert.equal(a,paint());
  assert.equal(game.random.state(),original);
});
