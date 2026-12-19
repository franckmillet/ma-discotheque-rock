import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const id='fr.franckmillet.vinylotheque.test';
const dir='android-test-results';
await fs.mkdir(dir,{recursive:true});
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8'}).trim();
const shot=name=>execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:20*1024*1024});
const saveShot=async name=>fs.writeFile(dir+'/'+name+'.png',shot(name));
let socket,client,seq=0,pending=new Map(),report=[];
function check(condition,label){
 report.push({label,ok:!!condition});if(!condition)throw Error(label);
}
async function rpc(method,params={}){
 const id=++seq;return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},25000);
  pending.set(id,message=>{clearTimeout(timer);if(message.error)reject(Error(JSON.stringify(message.error)));else resolve(message.result);});
  socket.send(JSON.stringify({id,method,params}));
 });
}
async function js(expression){
 const reply=await rpc('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
 if(reply.exceptionDetails)throw Error(reply.exceptionDetails.exception?.description||reply.exceptionDetails.text);
 return reply.result?.value;
}
async function poll(fn,timeout=30000){
 const deadline=Date.now()+timeout;let reason;
 while(Date.now()<deadline){try{const result=await fn();if(result)return result;}catch(e){reason=e;}await wait(700);}
 throw Error('Attente expirée : '+(reason?.message||'condition non satisfaite'));
}
try{
 adb('shell','am','start','-n',id+'/.MainActivity');
 let target=await poll(async()=>{
  const pid=adb('shell','pidof',id).split(' ')[0];if(!pid)return false;
  adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid);
  const pages=await fetch('http://127.0.0.1:9222/json/list').then(x=>x.json());
  return pages.find(x=>x.type==='page'&&x.webSocketDebuggerUrl);
 });
 socket=new WebSocket(target.webSocketDebuggerUrl);
 socket.addEventListener('message',e=>{const message=JSON.parse(e.data);if(message.id&&pending.has(message.id)){const fn=pending.get(message.id);pending.delete(message.id);fn(message);}});
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
 await poll(()=>js("typeof records!=='undefined'&&typeof storeMulti==='function'&&!lock.open&&document.readyState==='complete'"));
 check(await js('window.vinylAndroid.isNative()'),'Android natif détecté');
 check(await js('window.vinylAndroid.hasFiles()'),'Pont de fichiers Android présent');
 check(await js('collections.length===0&&document.getElementById("firstRun").open'),'Installation neuve sans utilisateur');
 await saveShot('00-premiere-ouverture');
 await js("document.getElementById('firstRunName').value='Collection test';document.getElementById('firstRunCreate').click()");
 await poll(()=>js("!lock.open&&collections.length===1&&active!=='all'"));
 check(await js("collections[0].name==='Collection test'"),'Utilisateur créé');
 await saveShot('01-accueil');
 await js('openAddChoice()');await wait(500);check(await js("document.getElementById('addChoice').open"),'Menu ajout visible');await saveShot('02-menu-ajout');
 await js("document.getElementById('addChoice').close();showForm();document.getElementById('artist').value='Artiste de test';document.getElementById('album').value='Disque fictif';document.getElementById('catalog').value='TEST 001';");
 await saveShot('03-fiche-test');
 check(await js("save()"),'Enregistrement fictif');
 check(await js("records.some(r=>r.album==='Disque fictif'&&r.catalog==='TEST 001')"),'Disque présent en mémoire');
 check(await js("makeBackup().text().then(s=>s.includes('Disque fictif'))"),'Sauvegarde JSON contient le disque');
 await saveShot('04-collection-test');
 await js("showDetail(records.find(r=>r.album==='Disque fictif').id)");await saveShot('05-detail');
 await js("document.getElementById('detail').close();openAddChoice();document.getElementById('scanBtn').click()");await wait(800);await saveShot('06-scanner-pochette');await js('closeScan()');
 await js("openAddChoice();document.getElementById('refScanBtn').click()");await wait(800);await saveShot('07-scanner-reference');await js("document.getElementById('refClose').click()");
 await js('location.reload()').catch(()=>{});
 await poll(()=>js("typeof records!=='undefined'&&!lock.open&&records.some(r=>r.album==='Disque fictif')"));
 check(true,'Données persistantes après rechargement');
 await js("editRecord(records.find(r=>r.album==='Disque fictif').id);document.getElementById('catalog').value='TEST 002';");
 check(await js('save()'),'Modification du disque');
 check(await js("records.some(r=>r.album==='Disque fictif'&&r.catalog==='TEST 002')"),'Mise à jour vérifiée');
 console.log('Tests Android réussis',report);
}catch(e){console.error(e);report.push({ok:false,error:String(e)});try{await saveShot('erreur');}catch{}process.exitCode=1;}
finally{socket?.close();await fs.writeFile(dir+'/rapport.json',JSON.stringify(report,null,2));try{adb('forward','--remove','tcp:9222');}catch{}}
