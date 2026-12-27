import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Batch} from '../src/art/mesh.js';
import {figure,pose} from '../src/art/figures.js';
import {themes} from '../src/art/palette.js';
import {pavement,buildWalls,skyline,belfry} from '../src/art/masonry.js';
import {features} from '../src/art/landmarks.js';
import {districtWorks} from '../src/art/districts.js';
import {relics} from '../src/art/garden.js';
import {makeBell} from '../src/art/carving.js';
import {enemies} from '../src/game/encounters.js';
import {makeRoom,nextRoutes} from '../src/game/rooms.js';
import {rng} from '../src/math.js';
import {N_LIGHTS,DYNAMIC} from '../src/art/material.js';

function check(g,name){
  const {position,normal,details,pigment}=g.attributes;
  assert.ok(position?.count>0,name+' empty');
  for(const attr of [position,normal,details,pigment]){
    assert.equal(attr.count,position.count);
    assert.ok(attr.array.every(Number.isFinite),name+' non-finite vertex data');
  }
  assert.equal(g.index.count%3,0);assert.ok(g.index.array.every(i=>i<position.count));
  g.computeBoundingSphere();
  assert.ok(g.boundingSphere.radius>0&&g.boundingSphere.radius<140,name+' bounds');
}
test('every articulated character and weapon has finite skinned geometry in motion',()=>{
  const mat=new T.MeshBasicMaterial();
  const rigs=Object.keys(enemies).map(name=>figure(name,mat));
  for(const gear of ['sword','pike','crossbow','staff'])for(let coat=0;coat<=4;coat++){
    rigs.push(figure('hero',mat,{gear,mage:gear==='staff',coat,greaves:coat,tune:coat?0x78efed:0,charm:coat?0xff6300:0}));
  }
  for(const rig of rigs){
    rig.root.traverse(m=>{if(m.isMesh)check(m.geometry,rig.type);});
    for(const k of [0,.35,.76,1]){
      pose(rig,{x:1,z:2,step:k*6.28,slash:k,windup:k,injury:k,speed:1,roll:k,facing:k,side:1},1.48+k);
      rig.root.updateMatrixWorld(true);
      rig.root.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite),rig.type));
    }
  }
  const bell=makeBell(mat);
  check(bell.bell.geometry,'bell');check(bell.tongue.geometry,'tongue');
  mat.dispose();
});
test('all four districts and their bells, arcades and hazards use valid geometry within the light budget',()=>{
  const sources=[undefined,nextRoutes(rng(831),1)[1],nextRoutes(rng(13),4)[0],nextRoutes(rng(719),5)[1],nextRoutes(rng(211),8)[0],nextRoutes(rng(719),11)[0],...nextRoutes(rng(121),12),nextRoutes(rng(194),13)[0],nextRoutes(rng(502),15)[0]];
  for(const route of sources){
    const room=makeRoom(route),scene={bays:[],lamps:[],runes:[],lanterns:[],shadows:[]};
    const theme=themes[room.act];
    for(const fn of [pavement,buildWalls,skyline,relics,features,districtWorks]){
      const batch=new Batch(room.seed);
      fn(batch,room,theme,scene);
      if(!batch.pos.length)continue;
      const g=batch.geometry();check(g,room.title+' '+fn.name);g.dispose();
    }
    if(room.bell){
      const b=new Batch(445);belfry(b,0,0,0,theme,scene);const g=b.geometry();check(g,'belfry');g.dispose();
    }
    assert.equal(scene.runes.length,16);assert.ok(scene.lamps.length>2);assert.ok(scene.lamps.length+DYNAMIC<=N_LIGHTS);
    for(const q of scene.lamps)assert.ok(Number.isFinite(q.x+q.y+q.z+q.size));
  }
});

import {updateFamiliars} from '../src/art/companions.js';
test('the cage, keys and every traveling companion have finite poses',()=>{
  const mat=new T.MeshBasicMaterial();
  const stage={puppets:new Map(),make(id,type){
    const r=figure(type,mat);this.puppets.set(id,r);return r;
  }};
  for(const type of ['rook','moth','newt']){
    const hero={friends:{[type]:3},pet:{type,x:1,z:2,blink:.27,facing:.7}};
    const trial={status:'active',x:4,z:3,keys:[{id:1,x:2,z:5},{id:2,x:3,z:4}]};
    for(const t of [0,.2,.5]){
      updateFamiliars(stage,{hero,trial},t,1/60);
      assert.equal(stage.puppets.size,4);
      for(const {root} of stage.puppets.values()){
        root.updateMatrixWorld(true);
        root.traverse(m=>{
          if(m.isMesh)check(m.geometry,type);
          assert.ok(m.matrixWorld.elements.every(Number.isFinite));
        });
      }
    }
  }
  mat.dispose();
});
