import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
const out='android-web';
const preview=process.argv.includes('--preview');
await fs.mkdir(out,{recursive:true});
for(const f of ['logo-header.png','icon-192.png','icon-512.png','apple-touch-icon.png','manifest.webmanifest','firebase-config.json'])await fs.copyFile(f,out+'/'+f);
await fs.copyFile('native/android-bridge.js',out+'/android-bridge.js');
let html=await fs.readFile('index.html','utf8');
function once(a,b){
 if(html.split(a).length!==2)throw Error('Adaptation source non applicable : '+a.slice(0,120));
 html=html.replace(a,()=>b);
}
once('</head>','<script src="./android-bridge.js"></script></head>');
once('V25.27</span>','V25.27-A1</span>');
once('if (\'serviceWorker\' in navigator && location.protocol.startsWith(\'http\')) {',"if (!window.vinylAndroid?.isNative() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {");
once('async function catalogJSON(url,timeout=15000){',"async function catalogJSON(url,timeout=15000){\n if(window.vinylAndroid?.hasHttp())return window.vinylAndroid.json(url,{Accept:'application/json'},timeout);");
once('async function discogsJSON(url,token,signal){',"async function discogsJSON(url,token,signal){if(window.vinylAndroid?.hasHttp()){if(signal.aborted)throw Error('Recherche annulée');return window.vinylAndroid.json(url,{Accept:'application/json',Authorization:'Discogs token='+token},15000);}"); 
once("function downloadBackup(file){const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}",
"async function downloadBackup(file){if(window.vinylAndroid?.hasFiles())return window.vinylAndroid.saveFile(file);const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;}");
once("const supported=typeof window.showDirectoryPicker==='function';","const supported=!window.vinylAndroid?.hasFiles()&&typeof window.showDirectoryPicker==='function';");
once("!supported?'Sélection de dossier indisponible — téléchargement classique'","window.vinylAndroid?.hasFiles()?'Android : emplacement à choisir lors de la sauvegarde':!supported?'Sélection de dossier indisponible — téléchargement classique'");
once("const file=makeBackup();\n  if(typeof window.showDirectoryPicker", "const file=makeBackup();\n  if(window.vinylAndroid?.hasFiles()){try{if(await downloadBackup(file))showBackupNotice('Sauvegarde enregistrée : '+file.name);}catch(e){await appAlert('Sauvegarde Android impossible : '+e.message);}return;}\n  if(typeof window.showDirectoryPicker");
once("downloadBackup(file);showBackupNotice('Sauvegarde téléchargée : '+file.name);return;","if(await downloadBackup(file))showBackupNotice('Sauvegarde téléchargée : '+file.name);return;");
once("downloadBackup(file);showBackupNotice('Sauvegarde téléchargée : '+file.name);","if(await downloadBackup(file))showBackupNotice('Sauvegarde téléchargée : '+file.name);");
once("const backup=makeBackup(),file=new File([backup],backup.name.replace(/\\.json$/,'.txt'),{type:'text/plain'}),data={files:[file]};","const backup=makeBackup(),file=new File([backup],backup.name.replace(/\\.json$/,'.txt'),{type:'text/plain'}),data={files:[file]};\n  if(window.vinylAndroid?.hasFiles()){await window.vinylAndroid.shareFile(file);return;}");
once("downloadBackup(backup);showBackupNotice('Sauvegarde téléchargée : '+backup.name);","if(await downloadBackup(backup))showBackupNotice('Sauvegarde téléchargée : '+backup.name);");
once("try{if(navigator.share){await navigator.share({text:appShareUrl});","try{if(window.vinylAndroid?.hasFiles()){await window.vinylAndroid.shareText(appShareUrl);if($('shareAppDialog').open)$('shareAppDialog').close();return;}if(navigator.share){await navigator.share({text:appShareUrl});");
once("const data={files:[file]};\n  if(navigator.share","const data={files:[file]};\n  if(window.vinylAndroid?.hasFiles()){await window.vinylAndroid.shareFile(file);return;}\n  if(navigator.share");
once("downloadBackup(fallback);showBackupNotice('Fichier de partage téléchargé : '+fallback.name);","if(await downloadBackup(fallback))showBackupNotice('Fichier de partage téléchargé : '+fallback.name);");
once("const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`vinylotheque_${stamp()}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);if(missing)",
"if(!await downloadBackup(new File([blob],`vinylotheque_${stamp()}.xlsx`,{type:blob.type})))return;if(missing)");
if(!preview){
 const libs=[
  ['node_modules/tesseract.js/dist/tesseract.min.js','tesseract.min.js'],
  ['node_modules/exceljs/dist/exceljs.min.js','exceljs.min.js']
 ];
 for(const [src,dest] of libs){if(!existsSync(src))throw Error('Dépendance manquante : '+src);await fs.copyFile(src,out+'/'+dest);}
 once('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js','./tesseract.min.js');
 once("const urls=['https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js','https://unpkg.com/exceljs@4.4.0/dist/exceljs.min.js'];","const urls=['./exceljs.min.js'];");
}
await fs.writeFile(out+'/index.html',html);
console.log('Copie Android préparée, source PWA intacte.');
