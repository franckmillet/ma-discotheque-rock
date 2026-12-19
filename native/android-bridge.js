(function(){
 'use strict';
 const cap=()=>window.Capacitor;
 const native=()=>cap()?.isNativePlatform?.()&&cap()?.getPlatform?.()==='android';
 const platform=()=>cap()?.Plugins?.VinylAndroid;
 const http=()=>cap()?.Plugins?.CapacitorHttp;
 function blob64(blob){
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();reader.onerror=()=>reject(reader.error||Error('Lecture de fichier impossible'));
   reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');reader.readAsDataURL(blob);
  });
 }
 async function fileArgs(file){
  return {name:file.name,mime:file.type||'application/octet-stream',base64:await blob64(file)};
 }
 window.vinylAndroid={
  isNative:()=>!!native(),
  hasFiles:()=>!!(native()&&platform()),
  hasOCR:()=>!!(native()&&platform()),
  async shareAPK(){return platform().shareAPK();},
  async quit(){return platform().quit();},
  async openWeb(url){return platform().openWeb({url});},
  hasDiscogs:()=>!!(native()&&platform()),
  async readDiscogsToken(){return (await platform().getDiscogsToken()).token||'';},
  async storeDiscogsToken(token){await platform().storeDiscogsToken({token});},
  async deleteDiscogsToken(){await platform().deleteDiscogsToken();},
  async discogsRequest(url,candidate){
   const args={url};if(candidate!==undefined)args.candidate=candidate;
   const response=await platform().discogsRequest(args);
   if(response.status<200||response.status>=300){const e=Error('HTTP '+response.status);e.status=response.status;throw e;}
   return JSON.parse(response.data);
  },
  ocrWorker(){
   let stopped=false;
   return {async setParameters(){},async terminate(){stopped=true;},
    async recognize(canvas){if(stopped)throw Error('Analyse annulée');const base64=canvas.toDataURL('image/png').split(',')[1];const data=await platform().recognizeText({base64});if(stopped)throw Error('Analyse annulée');return {data};}};
  },
  hasHttp:()=>!!(native()&&http()?.get),
  async saveFile(file){
   if(!native()||!platform())throw Error('Enregistrement natif indisponible');
   const result=await platform().saveFile(await fileArgs(file));return !result?.cancelled;
  },
  async shareFile(file){
   if(!native()||!platform())throw Error('Partage natif indisponible');
   await platform().shareFile(await fileArgs(file));
  },
  async shareText(text){await platform().shareText({text});},
  async json(url,headers,timeout=15000){
   const response=await http().get({url,headers,connectTimeout:timeout,readTimeout:timeout,responseType:'json'});
   if(response.status<200||response.status>=300){const e=Error('HTTP '+response.status);e.status=response.status;throw e;}
   return typeof response.data==='string'?JSON.parse(response.data):response.data;
  }
 };
 document.addEventListener('click',e=>{
  if(!native()||!platform())return;
  const a=e.target.closest?.('a[target="_blank"]');
  if(!a||!/^https?:\/\//i.test(a.href))return;
  e.preventDefault();platform().openWeb({url:a.href}).catch(err=>{if(typeof appAlert==='function')appAlert('Ouverture du navigateur impossible : '+(err.message||err));});
 },true);
})();
