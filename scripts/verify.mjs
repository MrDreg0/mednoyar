import {edition,releaseName} from './version.mjs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const source='release/Mednoyar.html';
const zip='release/'+releaseName+'-web.zip';
const tracks=['gate','garden','forge','warden','tide','spire'];
const files=['index.html','LICENSES.txt',...tracks.map(name=>name+'.mp3')];
const extract=(...args)=>execFileSync('unzip',args,{maxBuffer:32*1024*1024});
extract('-tq',zip);
const entries=extract('-Z1',zip).toString().trim().split('\n');
assert.deepEqual(entries,files);
for(const file of files){
  const raw=await readFile('dist/'+file);
  assert.ok(extract('-p',zip,file).equals(raw),file+' in ZIP does not match dist/');
}
const game=await readFile(source,'utf8'),web=await readFile('dist/index.html','utf8');
const legal=await readFile('dist/LICENSES.txt','utf8');
assert.ok(game.includes(legal)&&legal.includes('MIT License')&&legal.includes('SIL OPEN FONT LICENSE'));
for(const html of [game,web]){
  assert.equal((html.match(/data:font\/woff2;base64,/g)||[]).length,8);
  assert.ok(html.includes('id="field"')&&html.includes('<html lang="en">'));
  const welcome=html.indexOf('<script data-welcome>');
  assert.ok(welcome>=0&&welcome<html.indexOf('<script>'));
  assert.ok(html.includes('<title>Mednoyar '+edition+' · The Last Bell Ringer</title>'));
  assert.doesNotMatch(html.slice(0,welcome),/\p{Script=Cyrillic}/u,'initial document must be in English');
  assert.ok(!/<(?:script|link|img)\b[^>]*?\b(?:src|href)=["']https?:/i.test(html));
  for(const secret of ['audio-source/', 'reference/', 'sourceMappingURL=', '/*GAME*/', '/*WELCOME*/', '/*STYLE*/'])assert.ok(!html.includes(secret),'unexpected '+secret);
}
assert.ok(game.indexOf('<script data-welcome>')<game.indexOf('id="score-gate"'),'select language before parsing offline music');
let bytes=0;
for(const name of tracks){
  const key='id="score-'+name+'">data:audio/mpeg;base64,';
  assert.ok(game.includes(key)&&!web.includes(key));
  const mp3=await readFile('assets/'+name+'.mp3');
  const inline=Buffer.from(game.split(key)[1].split('</script>')[0],'base64');
  assert.ok(inline.equals(mp3)&&mp3.equals(await readFile('dist/'+name+'.mp3'))&&mp3.length>1e6);
  bytes+=mp3.length;
}
const stripped=game.replace(/<script type="application\/octet-stream" id="score-\w+">[^<]+<\/script>\n/g,'')
  .replace('<script type="text/plain" id="licenses">'+legal+'</script>','');
assert.equal(stripped===web,true,'offline and static site game code differ');
console.log('Verified ZIP, eight files, matching game, six tracks ('+bytes+' bytes), licences and eight font subsets.');
for(const path of [source,zip]){
  const bytes=await readFile(path);
  console.log(createHash('sha256').update(bytes).digest('hex')+'  '+path);
}
