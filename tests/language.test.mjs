import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {initialLanguage,languageKey,selectLanguage,useTouch,tr,decimal,quote} from '../src/locale/index.js';
import world from '../src/locale/world.js';
import ui from '../src/locale/ui.js';
import {landing,modalFor} from '../src/ui/menu.js';
import {Run} from '../src/game/run.js';
import {keys,emptyBook,pack} from '../src/game/storage.js';
import {itemBases,itemSuffixes,uniques,vows,perks,rollItem,initialWeapon} from '../src/game/catalog.js';
import {nextRoutes,riverRoutes,spireRoutes} from '../src/game/rooms.js';
import {rng} from '../src/math.js';

const cyrillic=/\p{Script=Cyrillic}/u;
function english(text,context){
  const bad=text.match(/.{0,26}(?:\p{Script=Cyrillic}|\bundefined\b|\bNaN\b).{0,41}/u);
  assert.equal(bad?.[0]||'', '', context+' '+(bad?.[0]||''));
}
test('new players see English, returning players keep Russian and an explicit choice takes precedence',()=>{
  const prefs=(stored,other=[])=>initialLanguage({getItem(key){assert.equal(key,languageKey);return stored;},
    length:other.length,key:i=>other[i]});
  assert.equal(prefs(null),'en');
  assert.equal(prefs('bad',['other.journey.1','mednoyar.language']),'en');
  for(const key of [...Object.values(keys()),...Object.values(keys(1))]){
    assert.equal(prefs(null,[key]),'ru');
    assert.equal(prefs('en',[key]),'en');
    assert.equal(prefs('ru',[key]),'ru');
  }
  assert.equal(prefs('ru'),'ru');
});
test('every game label, event and localized UI phrase has an English entry',()=>{
  selectLanguage('en');
  const sources=['main.js','locale/index.js',...['game','ui'].flatMap(dir=>
    readdirSync(new URL('../src/'+dir,import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>dir+'/'+f))];
  const used=new Set();
  for(const file of sources){
    const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
    for(const match of source.matchAll(/'([^'\n]*\p{Script=Cyrillic}[^'\n]*)'/gu)){
      const phrase=match[1];
      english(tr(phrase),file+' '+phrase);
      used.add(phrase);
    }
  }
  for(const [key,value] of [...Object.entries(world),...Object.entries(ui)]){
    assert.ok(used.has(key),'Orphan phrase '+key);
    assert.equal(tr(key),value,key);
    assert.ok(value.trim().length);
    assert.doesNotMatch(value,/[<>"]/);
    assert.ok(cyrillic.test(key));
  }
  assert.ok(used.size>850);
  assert.equal(decimal(2.81),'2.8');assert.equal(quote('Boar'),'“Boar”');
  selectLanguage('ru');
  for(const phrase of used)assert.equal(tr(phrase),phrase);
  assert.equal(decimal(2.81),'2,8');assert.equal(quote('Вепрь'),'«Вепрь»');
});
test('both catalogs agree on percentages, timings, counts and key bindings',()=>{
  // Compare displayed values, including the few written-out numbers that
  // correspond to digits in the other language. Ignore decimal separators.
  const numbers=s=>s.replaceAll('втором уровне','2 уровне')
    .replace(/четыре секунды|четырёх секунд|four seconds/gu,'4 seconds')
    .replaceAll('two stacks','2 stacks').replaceAll('three patches','3 patches')
    .replaceAll(',', '.').match(/\d+(?:\.\d+)?%?/g)?.sort()||[];
  const bindings=s=>s.replaceAll('Пробел','Space').replaceAll('ЛКМ','LMB').replaceAll('ПКМ','RMB')
    .match(/\b(?:[QETRMKVLYJOHFGU]|LMB|RMB|Space|Shift|Esc|Tab)\b/g)?.sort()||[];
  for(const [ru,en] of Object.entries({...world,...ui})){
    assert.deepEqual(numbers(en),numbers(ru),en);
    assert.deepEqual(bindings(en),bindings(ru),en);
  }
});
test('all equipment names localize without changing generated gear, RNG, a saved run or a Chronicle',()=>{
  const names=new Set(Object.values(uniques).map(o=>o.name));
  for(const base of Object.values(itemBases).flat()){
    names.add(base);
    for(const suffix of itemSuffixes)names.add(base+' '+suffix);
  }
  assert.equal(names.size,356);
  selectLanguage('en');
  for(const name of names)english(tr(name),name);
  assert.equal(new Set([...names].map(tr)).size,names.size);
  const g=new Run({seed:848131773,vow:'mage'}),book=emptyBook();
  g.begin();g.finishRoom();
  const before=pack(book,g);
  const a={profile:book,run:g,resume:g,vow:'mage',danger:0,settings:{audio:false}};
  for(const lang of ['en','ru','en']){
    selectLanguage(lang);
    const title=landing(a),gear=modalFor({...a,overlay:'bag'});
    assert.ok(title.includes(lang==='en'?'Watch Belfry':'Сторожевая звонница'));
    assert.ok(gear.includes(lang==='en'?'Stargazer’s Staff':'Посох небочёта'));
    if(lang==='en')english(title+gear,'saved gear');
    assert.equal(pack(book,g),before);
  }
  const roll=lang=>{
    selectLanguage(lang);
    const r=rng(2145684);
    return Array.from({length:512},(_,i)=>rollItem(r,i+1,i%20+1));
  };
  assert.deepEqual(roll('en'),roll('ru'));
});
test('English panels include every class, talent, gift, companion, stamp, route, record and ending',()=>{
  selectLanguage('en');
  const g=new Run({seed:127398,vow:'mage'}),h=g.hero;
  const profile={...emptyBook(),wins:2,voices:3,memory:'key',found:Object.keys(uniques),medals:{mage:{city:0,spire:2}},returns:1,boats:2,summits:1,bestSummit:300,bestReturn:360,saved:2,masks:{kite:3}};
  const a={profile,run:g,resume:g,vow:'mage',danger:1,settings:{music:.6,fx:.4,zoom:1},
    worldNumber:'1',pending:{game:g,profile},storage:true,forgeSlot:'weapon',stamp:'ember'};
  g.begin();g.finishRoom();g.inspect=g.drops[0].id;
  g.room.shrine={blessing:'wolf'};g.trial={status:'ready',duration:30};
  h.reserve=initialWeapon('crossbow');h.reserve.id='second';
  h.equip.chest=rollItem(g.random,543,10,{slot:'chest',tier:2});
  h.equip.chest.stamp='frost';h.equip.weapon.stamp='ember';
  h.friends={rook:1,moth:1,newt:1};h.rescues=3;h.companion='moth';
  h.memory='key';h.element='storm';h.inscriptions=2;h.evades=2;h.reprises=4;
  h.duels=[{id:'kite',won:true,countered:true,stage:1}];
  h.perks=Object.fromEntries(Object.keys(perks).map(k=>[k,1]));
  const show=mode=>{
    g.modal=mode;
    const html=modalFor(a);
    assert.ok(html.length>50,mode);english(html,mode);
    useTouch(true);
    try{
      const mobile=modalFor(a);
      english(mobile,mode+' on touch');
      assert.doesNotMatch(mobile,/<kbd>|\b(?:WASD|LMB|RMB|Esc|Space|Tab|[QETFUG])\b/,mode);
    }finally{useTouch(false);}
    return html;
  };
  for(const mode of ['settings','help','character','portrait','chronicle','loot','bag','engrave','rescue','crossing',
      'court','verdict','map','element','win','lost','shrine','badfile','transfer','revive','restart','pause'])show(mode);
  assert.match(show('revive'),/data-act="revive"[^>]*>.*?Revive/s);
  assert.match(show('loot'),/data-act="take:bag"[^>]*>.*?Store/s);
  a.pending.game=null;show('transfer');
  for(const vow of Object.keys(vows)){
    h.vow=vow;a.vow=vow;
    h.equip.weapon=initialWeapon(vows[vow].gear);
    for(const id of ['rook','moth','newt']){
      h.companion=id;show('bag');show('portrait');show('character');show('help');
    }
  }
  for(const name of Object.keys(uniques)){
    profile.memory=name;show('chronicle');
  }
  for(const k of ['all','found','spire','river','city']){a.shelf=k;show('chronicle');}
  for(let i=0;i<Object.keys(perks).length;i+=3){g.choices=Object.keys(perks).slice(i,i+3);show('talent');}
  for(const slot of ['weapon','chest','reserve'])for(const stamp of ['ember','frost','storm','bell']){
    a.forgeSlot=slot;a.stamp=stamp;show('engrave');
  }
  h.duels[0].won=false;show('verdict');
  for(let stage=0;stage<16;stage++){
    g.stage=stage;g.room.act=Math.max(0,Math.floor((stage-1)/4));g.room.goal=stage&&stage%4===0?'boss':'hunt';
    for(const routes of stage<12?[nextRoutes]:[riverRoutes,spireRoutes]){
      for(let i=0;i<4;i++){
        g.routes=routes(g.random,stage,[]);show('map');
      }
    }
  }
  g.stage=16;
  for(let n=0;n<=2;n++){
    g.tide={convoy:Array(n)};g.sky=null;assert.match(show('win'),new RegExp('Boats saved • '+n));show('lost');
    g.tide=null;g.sky={saved:n};assert.match(show('win'),new RegExp('Minutes restored • '+n));show('lost');
  }
});
