// Use a new staging directory so reproducible ZIP metadata never requires
// changes to source files or their timestamps. Both archives use allowlists.
import {execFileSync} from 'node:child_process';
import {chmod,lstat,mkdir,mkdtemp,readFile,rm,utimes,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';

export async function portableZip(root,files){
  const folder=await mkdtemp(join(tmpdir(),'mednoyar-package-'));
  try{
    const date=new Date('2000-01-01T00:00:00Z');
    for(const file of files){
      if(!/^[.\w][\w./-]*$/.test(file)||file.split('/').includes('..'))throw Error('Invalid archive path');
      const from=join(root,file),to=join(folder,file);
      if(!(await lstat(from)).isFile())throw Error('Expected a regular file in the release');
      await mkdir(dirname(to),{recursive:true});
      await writeFile(to,await readFile(from),{flag:'wx'});
      await chmod(to,0o644);
      await utimes(to,date,date);
    }
    return execFileSync('zip',['-q','-X','-9','-',...files],{
      cwd:folder,env:{PATH:process.env.PATH,TZ:'UTC',COPYFILE_DISABLE:'1'},maxBuffer:100*1024*1024
    });
  }finally{
    await rm(folder,{recursive:true});
  }
}
