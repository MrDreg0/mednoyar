import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {TAU} from '../src/math.js';
import {vows,weapons} from '../src/game/catalog.js';
import {figure,pose} from '../src/art/figures.js';
import {spin,attackBeat} from '../src/art/dance.js';
import {enemies} from '../src/game/encounters.js';
const mat=new T.MeshBasicMaterial(),p=new T.Vector3(),a=p.clone(),b=p.clone();
function lowest(node){
  const pos=node.geometry.attributes.position;
  let y=Infinity;
  for(let i=0;i<pos.count;i++)y=Math.min(y,p.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld).y);
  return y;
}
const sequences=['idle','sprint','cast','attack','backhand','technique','evade'];
function sample(r,phase,action){
  const stride=['sprint','evade'].includes(action);
  const swing=['attack','backhand','technique'].includes(action);
  pose(r,{x:0,z:0,facing:-1.345,step:phase*TAU,speed:stride?1:0,side:action==='backhand'?-1:1,
    chant:action==='cast'?phase:0,slash:swing?phase:0,roll:action==='evade'?phase:0,tech:action==='technique'},phase*2.1);
  r.root.updateMatrixWorld(true);
}
test('boots plant, knees flex and weapon tips clear the paving across all oaths',()=>{
  for(const [vow,{gear}] of Object.entries(vows)){
    const r=figure('hero',mat,{vow,gear,greaves:3});
    for(const cycle of sequences){
      let high=0;
      for(let k=0;k<=64;k++){
        sample(r,k/64,cycle);
        for(const foot of r.feet){
          const y=lowest(foot);
          assert.ok(y>=-.008&&y<.234,[vow,k,cycle,y].join(' '));
          if(['idle','attack','cast','technique'].includes(cycle))assert.ok(y<.009);
          high=Math.max(y,high);
        }
        const base=lowest(r.weapon);
        assert.ok(base>-.024,[vow,k,cycle,base].join(' '));
      }
      if(cycle==='sprint')assert.ok(high>.12);
    }
  }
});
test('grips hold even under bow recoil and the second lance thrust',()=>{
  for(const vow of Object.keys(vows))for(const gear of Object.keys(weapons)){
    const r=figure('hero',mat,{vow,gear,coat:3});
    for(const action of sequences)for(let k=0;k<33;k++){
      sample(r,k/32,action);
      r.wrists[0].getWorldPosition(a);r.weapon.getWorldPosition(b);
      assert.ok(a.distanceTo(b)<1e-7);
      if(gear==='pike'||gear==='crossbow'){
        const along=p.set(0,0,1).transformDirection(r.weapon.matrixWorld);
        const dx=r.wrists[1].getWorldPosition(b).sub(a);
        const t=dx.dot(along),d=dx.cross(along).length();
        assert.ok(t>.073&&t<.55&&d<.097,[vow,gear,k,action,t,d].join(' '));
      }
    }
  }
});
test('spin techniques finish facing the aim point without snapping back',()=>{
  for(const tech of [false,true]){
    let prev=0;
    for(let n=0;n<=36;n++){
      const x=spin({tech,third:!tech,elapsed:n/60,length:.6});
      assert.ok(x>=prev&&x-prev<.49);prev=x;
    }
    assert.equal(prev,TAU*(tech?2:1));
  }
  assert.equal(spin(null),0);assert.equal(spin({elapsed:.03,length:.12}),0);
});

test('the watch keeps complete forearms and greaves when using shared armor',()=>{
  for(const id of Object.keys(enemies)){
    const r=figure(id,mat);
    if(!r.cohort)continue;
    for(const hand of r.arms){
      hand.geometry.computeBoundingBox();
      const box=hand.geometry.boundingBox;
      assert.ok(box.min.y<-.523&&box.max.y>.039&&box.max.z>.41,id+' missing grip');
    }
    if(!r.robe)for(const leg of r.legs){
      leg.geometry.computeBoundingBox();
      const box=leg.geometry.boundingBox;
      assert.ok(box.min.y<-.81&&box.max.y>-.061&&box.max.z>.18,id+' missing shin');
    }
  }
});
test('the final wind-up flows into impact, then a stationary creature settles back to ground',()=>{
  for(const type of Object.keys(enemies)){
    const r=figure(type,mat),f={x:0,z:0,facing:0,speed:0,step:0,injury:0,type,hitAnim:0};
    const q=attackBeat({...f,cast:{wait:1,left:.0001}});
    const p=attackBeat({...f,hitAnim:.283});
    assert.ok(Math.abs(q.windup-p.windup)+Math.abs(q.slash-p.slash)<.001,type);
    assert.ok(q.slash>.49);
    pose(r,{...f,...attackBeat(f)},0);
    if(['hound','spore'].includes(type))assert.ok(r.body.position.y<.06);
  }
});
