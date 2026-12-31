import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Input} from '../src/ui/input.js';
import {TouchPad} from '../src/ui/touch.js';
import {useTouch,selectLanguage,tr} from '../src/locale/index.js';
import touch from '../src/locale/touch.js';
import ui from '../src/locale/ui.js';
import world from '../src/locale/world.js';

// Use the same event handlers and command sampler as a frame, independent
// of how a particular browser assigns ids and of its display refresh rate.
function rig(){
  const input=Object.create(Input.prototype);
  input.app={ui:{mapHeld:false},run:{started:true,clear:false}};
  input.pointer={};input.held=new Set();input.reset();
  const noop=()=>{},classList={add:noop,remove:noop};
  const pad=input.touch=Object.assign(Object.create(TouchPad.prototype),{
    app:input.app,input,enabled:true,fingers:new Map(),field:{closest:()=>null},
    hud:{classList,querySelector:()=>null,setPointerCapture:noop}
  });
  const press=(pointerId,role,clientX=50,clientY=50)=>{
    const target=role==='field'?pad.field:{
      classList,isConnected:true,dataset:{pad:role},closest(){return this;},
      getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})
    };
    pad.down({target,clientX,clientY,pointerId,pointerType:'touch',cancelable:true,preventDefault:noop});
  };
  const move=(pointerId,clientX,clientY)=>pad.move({pointerId,clientX,clientY});
  const up=(pointerId,cancel=false)=>pad.up({pointerId},cancel);
  return {input,pad,press,move,up,take:()=>input.take()};
}
test('a stick has a dead zone and capped diagonal speed and retains its own pointer',()=>{
  const {input,press,move,up,take}=rig();
  press(0,'stick',52,51);
  const still=take();assert.equal(Math.hypot(still.mx,still.mz),0);
  move(0,70,50);assert.ok(input.stick.x>0&&input.stick.x<1);
  move(0,500,490);
  const diagonal=take();assert.ok(Math.abs(Math.hypot(diagonal.mx,diagonal.mz)-1)<1e-8);
  press(17,'stick',0,0);up(17);
  assert.ok(input.stick.x>0&&input.stick.z>0);
  up(0);assert.equal(input.stick,null);
});
test('a third finger triggers one skill while holding move and attack, releases are independent',()=>{
  const {press,up,take}=rig();
  press(5,'stick',12);press(77,'skill:attack');press(3,'skill:roll');
  assert.ok(take().roll);
  const next=take();assert.ok(next.attack&&!next.aim&&!next.roll&&next.mx!==0);
  up(3);up(5,true);
  const stopped=take();assert.ok(stopped.attack&&!stopped.mx&&!stopped.mz);
  up(77);assert.equal(take().attack,false);
  press(8,'skill:attack');up(8);assert.ok(take().attack);assert.equal(take().attack,false);
});
test('quick aimed taps keep the point for just one sample and cancellation clears queued inputs',()=>{
  const {press,move,up,take,pad,input}=rig();
  input.target=()=>({...input.pointer});
  press(2,'field',45,41);move(2,87,110);up(2);
  const first=take();assert.ok(first.attack);assert.deepEqual(first.aim,{x:87,y:110});
  assert.equal(take().aim,null);
  press(2,'stick',90);press(3,'skill:attack');press(4,'skill:star');press(5,'map');
  assert.ok(input.app.ui.mapHeld);
  pad.cancel();
  const clean=take();assert.ok(!clean.attack&&!clean.star&&!clean.mx&&!clean.mz);
  assert.equal(input.app.ui.mapHeld,false);assert.equal(pad.fingers.size,0);
});
test('touch alternatives refer to current messages and remove mouse and keyboard instructions in both languages',()=>{
  const catalog={...ui,...world},binding=/\b(?:WASD|Space|Tab|Esc|LMB|RMB|[QEUJVFGHKTYLOMNR])\b|ЛКМ|ПКМ|Пробел|клавиш|мыши|click|mouse wheel/;
  for(const key of touch.keys())assert.ok(Object.hasOwn(catalog,key),key);
  for(const [source,en] of Object.entries(catalog)){
    if(['ЛКМ','ПКМ','ЛКМ|J','ПКМ|K','Пробел'].includes(source))continue;
    if(binding.test(source)||binding.test(en))assert.ok(touch.has(source),source);
  }
  useTouch(true);
  for(const [source,[ru,en]] of touch){
    selectLanguage('en');assert.equal(tr(source),en);assert.doesNotMatch(en,/\p{Script=Cyrillic}/u);
    selectLanguage('ru');assert.equal(tr(source),ru);
    assert.doesNotMatch(en,binding);assert.doesNotMatch(ru,binding);
  }
  useTouch(false);selectLanguage('en');
  for(const key of touch.keys())assert.equal(tr(key),catalog[key]);
});
