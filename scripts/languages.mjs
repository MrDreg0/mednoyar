// Exercise real controls, without telemetry or saves from a user profile.
import assert from 'node:assert/strict';
import {session} from './session.mjs';
import {edition} from './version.mjs';
import {keys} from '../src/game/storage.js';
import {languageKey} from '../src/locale/index.js';

const web=process.argv.includes('--web');
if(web)process.env.URL=process.env.URL||'http://127.0.0.1:4178/';
else process.env.BUILD=process.env.BUILD||'release/Mednoyar.html';
const k=keys();
await session(async({page:p,shot})=>{
  const key=k=>p.keyboard.press(k);
  const act=id=>p.locator(`[data-act="${id}"]:visible`).last().click({timeout:15000});
  const get=key=>p.evaluate(key=>localStorage.getItem(key),key);
  const ready=async()=>{
    await p.locator('#play').waitFor();
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(300);
  };
  async function check(code){
    assert.equal(await p.locator('html').getAttribute('lang'),code);
    assert.equal(await get(languageKey),code);
    assert.equal(await p.title(),code==='en'?'Mednoyar '+edition+' · The Last Bell Ringer':'Меднояр '+edition+' · Последний звонарь');
    assert.match(await p.locator('meta[name=description]').getAttribute('content'),code==='en'?/isometric action RPG/:/Изометрическая ролевая игра/);
    assert.match(await p.locator('#loading').textContent(),code==='en'?/Lighting the torches/:/Разжигаем огни/);
    assert.equal(await p.locator('#field').getAttribute('aria-label'),code==='en'?'Mednoyar':'Меднояр');
    assert.equal(await p.locator('#journey-file').getAttribute('aria-label'),code==='en'?'Import Chronicle':'Загрузить летопись');
    if(code==='en'){
      assert.doesNotMatch(await p.locator('#ui').innerText(),/\p{Script=Cyrillic}/u);
      const audit=await p.evaluate(()=>languageAudit());
      assert.deepEqual(audit.errors,[]);
    }
    for(const button of await p.locator('.languages [aria-pressed=true]:visible').all()){
      assert.equal(await button.textContent(),code.toUpperCase());
    }
  }
  const change=async code=>{await act('language:'+code);await check(code);};
  const names=async wanted=>assert.deepEqual(await p.locator('.characters h3').allTextContents(),wanted);
  const en=['Guard','Stargazer','Lancer','Hunter','Ascetic'];
  const ru=['Страж','Звездочёт','Копейщик','Егерь','Схимник'];
  const both=async code=>{
    await check(code);await names(code==='en'?en:ru);
    assert.equal(await p.locator('.characters [disabled]').count(),3);
    assert.equal(await p.locator('.characters [aria-pressed=true]').getAttribute('data-act'),'vow:mage');
    assert.equal(await p.locator('#worldNumber').inputValue(),'848131773');
    await p.waitForTimeout(452);await shot(code+'-heroes');
  };
  await ready();
  assert.equal(await p.evaluate(()=>!!window.inspectMednoyar),false);
  // This is a genuinely empty origin. No sound engine is available in the
  // isolated WebKit process. Turn sound off before starting the first fight.
  await check('en');
  assert.equal(await get(k.prefs),null);
  assert.equal(await get(k.journey),null);
  await act('audio');
  assert.equal(JSON.parse(await get(k.prefs)).audio,false);
  await p.waitForTimeout(2300);await shot('title');
  // Keyboard activation must keep focus on the chosen language. Enter
  // should switch the language here without starting a run behind it.
  for(const [code,button] of [['ru','Enter'],['en','Space']]){
    const choice=p.locator('#landing [data-act="language:'+code+'"]');
    await choice.focus();await key(button);await check(code);
    assert.equal(await choice.evaluate(e=>document.activeElement===e),true);
    assert.equal(await get(k.journey),null);
  }
  await change('ru');
  await p.reload();await ready();await check('ru');await shot('ru-title');
  await act('character');await act('vow:mage');
  await p.locator('#worldNumber').fill('848131773');
  await both('ru');await change('en');await both('en');
  await key('Escape');await act('chronicle');
  const tab=p.locator('.shelf button');
  assert.deepEqual(await tab.allTextContents(),['All','Found','City','Quarter','Spire']);
  await act('shelf:spire');assert.equal(await p.locator('.legend button').count(),4);
  await key('Escape');await act('character');await both('en');
  await act('play');await p.waitForTimeout(510);
  await key('t');await p.keyboard.down('d');await p.keyboard.down('j');
  await p.waitForTimeout(524);await p.keyboard.up('d');await p.keyboard.up('j');
  await key('k');await p.keyboard.down('Tab');await p.waitForTimeout(246);
  await shot('en-map');await p.keyboard.up('Tab');
  await key('i');await check('en');
  assert.equal(await p.locator('.panel-head h1').innerText(),'Equipment');
  assert.equal(await p.locator('.inspect h3').innerText(),'Stargazer’s Staff');
  await shot('en-equipment');
  await act('portrait');await p.waitForTimeout(400);await shot('en-portrait');
  assert.equal(await p.locator('.portrait-panel h1').innerText(),'Stargazer');
  await act('turn:right');await key('Escape');await key('i');await key('Escape');
  await act('settings');
  const before=await get(k.journey),book=await get(k.book),prefs=await get(k.prefs);
  const saved=JSON.parse(before).data;
  assert.equal(saved.hero.vow,'mage');assert.equal(saved.seed,848131773);
  assert.equal(saved.hero.starCount,1);assert.ok(saved.time>0);
  await change('ru');
  assert.equal(await get(k.journey),before);
  assert.equal(await get(k.book),book);
  assert.equal(await get(k.prefs),prefs);
  await key('Escape');await key('Escape');await key('i');
  assert.equal(await p.locator('.panel-head h1').innerText(),'Снаряжение');
  assert.equal(await p.locator('.inspect h3').innerText(),'Посох небочёта');
  await act('portrait');await p.waitForTimeout(323);await shot('ru-portrait');
  assert.equal(await p.locator('.portrait-panel h1').innerText(),'Звездочёт');
  await key('Escape');await key('i');
  await p.keyboard.down('Tab');await p.waitForTimeout(184);await shot('ru-map');await p.keyboard.up('Tab');
  await key('Escape');await act('savequit');
  await check('ru');
  // Simulate a returning player in this isolated profile by forgetting
  // only the 2.1 language choice. The generated run must stay untouched.
  const progress=await get(k.journey);
  await p.evaluate(k=>localStorage.removeItem(k),languageKey);
  await p.reload();await ready();await check('ru');
  assert.equal(await p.locator('#play').innerText(),'Продолжить');
  await change('en');
  assert.equal(await p.locator('#play').innerText(),'Continue');
  assert.match(await p.locator('.start-area small').textContent(),/Watch Belfry/);
  assert.equal(await get(k.journey),progress);
  await p.reload();await ready();await check('en');
  await key('Enter');await p.waitForTimeout(356);await key('Escape');
  assert.equal(JSON.parse(await get(k.journey)).data.seed,848131773);
  await act('settings');await change('ru');await change('en');
  await key('Escape');await key('Escape');
  await p.keyboard.down('Tab');await p.waitForTimeout(130);await p.keyboard.up('Tab');
  await key('Escape');await check('en');
  const counts=await p.evaluate(()=>languageAudit().counts);
  // A full storage area cannot prevent the live switch or overwrite the run.
  const state=await get(k.journey);
  await p.evaluate(k=>{
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key===k)throw new DOMException('Test quota','QuotaExceededError');
      return put.call(this,key,value);
    };
  },languageKey);
  await act('settings');await act('language:ru');
  assert.equal(await p.locator('html').getAttribute('lang'),'ru');
  assert.equal(await p.locator('.settings-panel h1').innerText(),'Настройки');
  assert.equal(await get(languageKey),'en');
  assert.equal(await get(k.journey),state);
  await change('en');
  assert.ok(counts.attribute&&counts.canvas&&counts.dom);
  console.log('Passed fresh EN, returning RU, mouse and keyboard switching, five heroes, seed, Chronicle, combat, equipment, portrait, maps, save, resume and storage fallback.');
},{name:web?'web-languages':'languages',width:1440,height:900,limit:270,profile:'fresh',audit:true});
