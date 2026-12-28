import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {edition,releaseName} from '../scripts/version.mjs';
import {selectLanguage,tr} from '../src/locale/index.js';
import {masks} from '../src/game/masks.js';
import {familiars} from '../src/game/flock.js';
import {vows,weapons,perks,uniques,elements,skyGifts,riverGifts} from '../src/game/catalog.js';

const root=fileURLToPath(new URL('..',import.meta.url));
const read=file=>readFileSync(resolve(root,file),'utf8');
const guide=read('README.md');
const quick=read('docs/QUICKSTART.txt');
test('the English documentation matches the published build and references every current screenshot',()=>{
  const images=new Set();
  for(const file of ['README.md','docs/QUICKSTART.txt','docs/STYLE.md','docs/TESTING.md']){
    const doc=read(file);
    assert.doesNotMatch(doc,/\p{Script=Cyrillic}/u,file);
    for(const [,href] of doc.matchAll(/\]\(([^)#]+)\)/g)){
      if(/^https?:/.test(href))continue;
      const path=resolve(root,dirname(file),href);
      assert.ok(existsSync(path),href);
      if(href.endsWith('.png'))images.add(path);
    }
  }
  const dir=resolve(root,'docs/screenshots');
  const files=readdirSync(dir).filter(f=>f.endsWith('.png')).map(f=>resolve(dir,f));
  assert.deepEqual(images,new Set(files));
  assert.ok(files.length>0);
  for(const name of ['Mednoyar.html',releaseName+'-web.zip',releaseName+'-source.zip']){
    assert.ok(guide.includes('/releases/download/v'+edition+'/'+name),name);
  }
  assert.ok(quick.includes('Version '+edition));
});
test('English menus, endings, characters, weapons, talent examples and gifts match the game',()=>{
  selectLanguage('en');
  const label=key=>tr(key).trim();
  for(const key of ['Летопись','Башня','Найденные','Сохранить в файл','Загрузить файл','Сохранить и выйти',
      'Выбор героя','Осмотреть героя','Настройки','Снаряжение','Зерно мира ','Палата масок','Клейма мастеров',
      'Вылазка • Освободить спутника','Проба огнём','Победы классов · Высший Излом']){
    assert.ok(guide.includes(label(key)),label(key));
    assert.ok(quick.toLowerCase().includes(label(key).toLowerCase()),label(key));
  }
  for(const key of ['Башня','Найденные','Сохранить в файл','Загрузить файл']){
    const path=label('Летопись')+' → '+label(key);
    assert.ok(guide.includes(path)&&quick.includes(path),path);
  }
  for(const key of ['Поднять город','Спуститься к воде','Подняться в башню','Выберите стихию',
      'Встречный звон.','Связка.','Большой звон','Продолжить','Щадящий режим для нового похода',
      'Светлые тени','Погода и зарницы','Тряска камеры','Числа урона','Масштаб',
      'Возродиться','Завершить поход','В сумку','Сумка ','Надеть ','Переплавить ','В запас']){
    assert.ok(guide.includes(label(key)),label(key));
  }
  for(const row of [...Object.values(vows),...Object.values(elements),...Object.values(weapons),
      ...Object.values(familiars),...Object.values(masks),
      ...['ash','shard','coal','link','spark'].map(k=>perks[k]),
      ...[...Object.values(skyGifts),...Object.values(riverGifts)].map(k=>uniques[k])]){
    assert.ok(guide.includes(tr(row.name)),tr(row.name));
  }
});
