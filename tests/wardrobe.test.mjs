import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {vows,weapons} from '../src/game/catalog.js';
import {Run} from '../src/game/run.js';
import {figure,pose} from '../src/art/figures.js';
import {heroStyle} from '../src/art/stage.js';
import {present,aimPortrait,portraitSpan,portraitAngle} from '../src/art/gallery.js';

test('oaths keep distinct silhouettes with the same harness, greaves and weapon',()=>{
  const mat=new T.MeshBasicMaterial();
  const parts=new Set(),heads=new Set(),cloaks=new Set();
  for(const vow of Object.keys(vows)){
    const game=new Run({seed:29,vow});
    const style=heroStyle(game.hero);
    assert.equal(style.vow,vow);
    assert.equal(style.gear,vows[vow].gear);
    for(let coat=0;coat<5;coat++){
      let original;
      for(const gear of Object.keys(weapons)){
        const r=figure('hero',mat,{vow,gear,coat,greaves:coat,tune:0x78efed,charm:0xfee077});
        parts.add(r.arms[0].geometry);heads.add(r.head.geometry);cloaks.add(r.cape.geometry);
        if(original)assert.equal(r.head.geometry,original);
        original=r.head.geometry;
        assert.equal(!!r.halo,vow==='monk');
        assert.equal(!!r.orb,vow==='mage');
        assert.equal(!!r.shield,vow==='pilgrim'&&gear==='sword');
        for(const k of [0,.28,.64,1]){
          pose(r,{x:2,z:4,step:k*6.28,speed:1,facing:k,roll:k,slash:k,side:-1},k*2);
          r.root.updateMatrixWorld(true);
          r.root.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
        }
      }
    }
  }
  assert.equal(parts.size,25);assert.equal(heads.size,25);assert.equal(cloaks.size,25);
  for(const geo of [...parts,...heads,...cloaks]){
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count));
  }
  mat.dispose();
});

test('five starting poses and a full rotation of every weapon fit inside the viewport',()=>{
  const camera=new T.OrthographicCamera(),mat=new T.MeshBasicMaterial();
  aimPortrait(camera);
  const vector=new T.Vector3(),matrix=new T.Matrix4();
  for(const vow of Object.keys(vows))for(const gear of Object.keys(weapons)){
    const rig=figure('hero',mat,{vow,gear,coat:4,greaves:4,tune:0x73eaff,charm:0xfee077});
    for(const close of gear===vows[vow].gear?[false,true]:[true]){
      for(let i=0;i<16;i++){
        const t=i*.478,lift=close?1:i%2;
        present(rig,t,close?.17+i*Math.PI/8:portraitAngle(vow,t,lift),lift,close);
        rig.root.updateMatrixWorld(true);
        const bounds=new T.Box3();
        rig.root.traverse(node=>{
          if(!node.isMesh)return;
          matrix.multiplyMatrices(camera.matrixWorldInverse,node.matrixWorld);
          const pos=node.geometry.attributes.position;
          for(let j=0;j<pos.count;j++)bounds.expandByPoint(vector.fromBufferAttribute(pos,j).applyMatrix4(matrix));
        });
        for(const ratio of [.57,.812,1.17,1.5]){
          const half=portraitSpan(rig,ratio,close)/2;
          const error=[vow,gear,i,close,ratio,JSON.stringify(bounds)].join(' ');
          assert.ok(bounds.max.x<half*ratio&&bounds.min.x>-half*ratio,error);
          assert.ok(bounds.max.y<half&&bounds.min.y>-half,error);
        }
      }
    }
  }
  mat.dispose();
});

test('master masks and earned clasps use the same three animal castings across all oaths',()=>{
  const mat=new T.MeshBasicMaterial(),seen=new Set();
  for(const id of ['boar','owl','kite']){
    const rig=figure(id,mat);
    seen.add(rig.head.geometry);
    assert.ok(rig.head.geometry.index.count>1000);
    rig.root.traverse(m=>{
      if(m.isMesh)for(const attr of Object.values(m.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    });
  }
  assert.equal(seen.size,3);
  for(const vow of Object.keys(vows)){
    const h=new Run({seed:31,vow}).hero;
    const base=heroStyle(h);
    h.duels=[{id:'boar',won:false}];
    assert.equal(figure('hero',mat,heroStyle(h)).pins.length,0);
    h.duels=['kite','owl','boar'].map(id=>({id,won:true}));
    const style=heroStyle(h);
    assert.notEqual(style.key,base.key);assert.equal(style.pins,'111');
    const rig=figure('hero',mat,style);
    assert.equal(rig.pins.length,3);
    assert.deepEqual(rig.pins.map(p=>p.geometry.index.count),[...seen].map(g=>g.index.count));
    assert.equal(rig.gear,vows[vow].gear);
  }
  mat.dispose();
});
