import {releaseName} from './version.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,readdir,copyFile} from 'node:fs/promises';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
await import('./verify.mjs');

const zip=(cwd,files)=>execFileSync('zip',['-q','-9','-X','-',...files],{cwd,maxBuffer:100*1024*1024});
async function tree(dir,allow){
  const out=[];
  for(const ent of await readdir(dir,{withFileTypes:true})){
    const path=dir+'/'+ent.name;
    if(ent.name.startsWith('.')||ent.isSymbolicLink())continue;
    if(ent.isDirectory())out.push(...await tree(path,allow));
    else if(ent.isFile()&&allow.test(ent.name))out.push(path);
  }
  return out.sort();
}
const sources=['package.json','package-lock.json','.gitignore','README.md','LICENSE','THIRD_PARTY_NOTICES.txt',
  ...await tree('docs/screenshots',/\.png$/),
  ...await tree('src',/\.(js|html|css)$/),...await tree('scripts',/\.mjs$/),...await tree('tests',/\.mjs$/),
  'docs/STYLE.md','docs/TESTING.md','docs/QUICKSTART.txt',
  'assets/gate.mp3','assets/garden.mp3','assets/forge.mp3','assets/warden.mp3'];
const name=releaseName+'-source.zip';
await writeFile('release/'+name,zip('.',sources));
execFileSync('unzip',['-tq','release/'+name]);
await copyFile('docs/QUICKSTART.txt','release/README.txt');
await copyFile('LICENSE','release/LICENSE');
const outputs=['Mednoyar.html',releaseName+'-web.zip',name,'README.txt','LICENSE'];
const sums=[];
for(const file of outputs){
  const blob=await readFile('release/'+file);
  sums.push(createHash('sha256').update(blob).digest('hex')+'  '+file);
}
await writeFile('release/SHA256SUMS.txt',sums.join('\n')+'\n');
console.log('Portable source archive contains '+sources.length+' files. Checksums recorded for '+sums.length+' release files.');
