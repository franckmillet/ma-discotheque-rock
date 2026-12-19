import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const html=await fs.readFile('android-web/index.html','utf8');
if(!html.includes('V25.27-A4')||!html.includes('android-bridge.js')||!html.includes('vinylAndroid.saveFile'))throw Error('Copie Android incorrecte');
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'vinyl-js-'));
try{
 let i=0;
 for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)){
  if(!match[1].trim())continue;
  const file=path.join(dir,++i+'.js');await fs.writeFile(file,match[1]);execFileSync(process.execPath,['--check',file],{stdio:'inherit'});
 }
 execFileSync(process.execPath,['--check','android-web/android-bridge.js'],{stdio:'inherit'});
 execFileSync(process.execPath,['--check','android-web/discogs-vault.js'],{stdio:'inherit'});
 console.log('Syntaxe des '+i+' scripts embarqués validée.');
}finally{await fs.rm(dir,{recursive:true,force:true});}
