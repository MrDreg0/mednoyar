import {releaseName} from './version.mjs';
import { fileURLToPath } from 'node:url';
import {build} from 'esbuild';
import {mkdir,readFile,writeFile,copyFile,readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
import {portableZip} from './archive.mjs';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const dev=process.argv.includes('--serve');
const release=process.argv.includes('--release');
const dir='dist';
await mkdir(dir,{recursive:true});
async function compile(){
  const {outputFiles}=await build({
    entryPoints:{main:'src/main.js',welcome:'src/locale/welcome.js'},target:['safari16','chrome102','firefox105'],write:false,
    minify:!dev,bundle:true,format:'iife',legalComments:'none',outdir:dir
  });
  const script=entry=>outputFiles.find(f=>f.path===resolve(dir,entry+'.js')).text.replace(/<\/script/gi,'<\\/script');
  let fonts='';
  for(const [family,file,weights] of [['Alegreya','alegreya-sans',[500,700]],['Cormorant','cormorant-garamond',[600,700]]]){
    for(const weight of weights)for(const lang of ['cyrillic','latin']){
      const path='node_modules/@fontsource/'+file+'/files/'+file+'-'+lang+'-'+weight+'-normal.woff2';
      const bytes=await readFile(path);
      fonts+='@font-face{font-family:'+family+';font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2");'+(lang==='cyrillic'?'unicode-range:U+0400-052F,U+2116;':'unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2190-2199,U+2212;')+'}\n';
    }
  }
  const css=fonts+await readFile('src/style.css','utf8')+await readFile('src/touch.css','utf8');
  const html=(await readFile('src/index.html','utf8')).replace('/*STYLE*/',()=>css)
    .replace('/*WELCOME*/',()=>script('welcome')).replace('/*GAME*/',()=>script('main'));
  await writeFile('dist/index.html',html);
  for(const name of await readdir('assets'))if(!name.startsWith('.'))await copyFile('assets/'+name,dir+'/'+name);
  await writeFile('dist/LICENSES.txt',(await readFile('LICENSE','utf8'))+'\n\n'+(await Promise.all(['three','@fontsource/alegreya-sans','@fontsource/cormorant-garamond'].map(async name=>name+'\n'+await readFile('node_modules/'+name+'/LICENSE','utf8')))).join('\n\n'));
  console.log('Mednoyar • '+Math.round(Buffer.byteLength(html)/1024)+' KiB');
  if(release){
    const tracks=['gate','garden','forge','warden','tide','spire'];
    let inline='';
    for(const name of tracks){
      const mp3=await readFile(dir+'/'+name+'.mp3');
      inline+='<script type="application/octet-stream" id="score-'+name+'">data:audio/mpeg;base64,'+mp3.toString('base64')+'</script>\n';
    }
    const licenses=await readFile(dir+'/LICENSES.txt','utf8');
    const game=html.replace('<script>',()=>inline+'<script>').replace('</body>',()=>'<script type="text/plain" id="licenses">'+licenses+'</script></body>');
    await mkdir('release',{recursive:true});
    await writeFile('release/Mednoyar.html',game);
    const files=['index.html','LICENSES.txt',...tracks.map(t=>t+'.mp3')];
    // Only the static site is shipped. Private development files cannot enter the archive.
    const zip=await portableZip(dir,files);
    await writeFile('release/'+releaseName+'-web.zip',zip);
    console.log('Offline HTML • '+Math.round(Buffer.byteLength(game)/1024)+' KiB. ZIP • '+Math.round(zip.length/1024)+' KiB');
  }
}
await compile();
if(dev||process.argv.includes('--preview')) {
  const types={'.html':'text/html; charset=utf-8','.mp3':'audio/mpeg','.txt':'text/plain','.woff2':'font/woff2'};
  const server=createServer(async (req,res)=>{
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      const local=path==='/'?'/index.html':path;
      if(dev&&local==='/index.html')await compile();
      if(!/^\/[\w.-]+$/.test(local))throw new Error('invalid path');
      const data=await readFile(resolve(dir,'.'+local));
      const headers={'Content-Type':types[extname(local)]||'application/octet-stream','Cache-Control':'no-store','Accept-Ranges':'bytes'};
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if(range){
        const from=Number(range[1]),to=range[2]?Math.min(Number(range[2]),data.length-1):data.length-1;
        if(from>to||from>=data.length){res.writeHead(416,{'Content-Range':'bytes */'+data.length});res.end();return;}
        res.writeHead(206,{...headers,'Content-Range':'bytes '+from+'-'+to+'/'+data.length,'Content-Length':to-from+1});
        res.end(data.subarray(from,to+1));
      }else{
        res.writeHead(200,{...headers,'Content-Length':data.length});
        res.end(data);
      }
    }catch(e){res.writeHead(404);res.end('404');}
  });
  const port=Number(process.env.PORT||4178);
  server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
}
