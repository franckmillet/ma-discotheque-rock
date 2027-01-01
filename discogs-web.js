/* Browser-only adapter. A personal token is encrypted in IndexedDB and never
   included in a collection backup, query string or remote application storage. */
(() => {
 'use strict';
 const DB='vinylotheque-discogs-web',STORE='vault',RECORD='discogs';
 const valid=t=>window.VinylDiscogsVault.validToken(t);
 const available=()=>!!(window.isSecureContext && window.crypto?.subtle && window.indexedDB);
 const enc=new TextEncoder(),dec=new TextDecoder();
 function db(){
  return new Promise((ok,no)=>{
   const q=indexedDB.open(DB,1);
   q.onupgradeneeded=()=>q.result.createObjectStore(STORE);
   q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);
   q.onblocked=()=>no(Error('Stockage bloqué par une autre fenêtre.'));
  });
 }
 async function transaction(mode,action){
  const d=await db();
  try{return await new Promise((ok,no)=>{
   const tx=d.transaction(STORE,mode),q=action(tx.objectStore(STORE));
   tx.oncomplete=()=>ok(q.result);
   tx.onabort=tx.onerror=()=>no(tx.error||q.error||Error('Stockage indisponible.'));
  });}finally{d.close()}
 }
 async function read(){
  const item=await transaction('readonly',s=>s.get(RECORD));
  if(!item)return '';
  const token=dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:item.iv,additionalData:enc.encode(DB)},item.key,item.ciphertext));
  if(!valid(token))throw Error('Jeton enregistré invalide.');
  return token;
 }
 async function store(token){
  if(!valid(token))throw Error('Format du jeton invalide.');
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(DB)},key,enc.encode(token));
  await transaction('readwrite',s=>s.put({key,iv,ciphertext},RECORD));
 }
 // Interpret only recognized service messages; never expose or store raw error bodies,
 // credentials, account identifiers, or arbitrary server text.
 function suggestionErrorHint(data){
  const msg=typeof data?.message==='string'?data.message.trim():'';
  const norm=msg.toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  if(norm==='you must fill out your seller settings first')return {discogsCode:'seller-settings',discogsMessage:'You must fill out your seller settings first.'};
  if(/^(?:you (?:must|need to|have to) (?:fill out|complete|configure|set up) your seller settings(?: first)?|seller settings (?:are required|must be (?:filled out|completed|configured|set up)))$/.test(norm))return {discogsCode:'seller-settings'};
  if(norm==='release not found')return {discogsCode:'release-not-found',discogsMessage:'Release not found.'};
  if(norm==='that release does not exist or may have been deleted')return {discogsCode:'release-not-found',discogsMessage:'That release does not exist or may have been deleted.'};
  if(norm==='you must be authenticated to access this resource')return {discogsCode:'authentication-required',discogsMessage:'You must be authenticated to access this resource.'};
  return {};
 }
 async function request(url,token){
  const u=new URL(url);
  if(u.origin!=='https://api.discogs.com'||u.username||u.password||!(/^(\/oauth\/identity|\/database\/search|\/releases\/\d+|\/marketplace\/(?:price_suggestions|stats)\/[1-9]\d{0,14})$/.test(u.pathname))||u.searchParams.has('token')||u.searchParams.has('secret')||u.searchParams.has('key'))throw Error('Adresse Discogs refusée.');
  const secret=token||await read();
  if(!valid(secret))throw Error('Jeton Discogs non renseigné.');
  const c=new AbortController(),timeout=setTimeout(()=>c.abort(),18000);
  try{
   const r=await fetch(u.href,{method:'GET',headers:{Accept:'application/json',Authorization:'Discogs token='+secret},signal:c.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
   if(!r.ok){
    const e=Error('Discogs : HTTP '+r.status);e.status=r.status;
    // Respect rate-limit/service retry hints when CORS exposes the response header.
    if(r.status===429||r.status===503){
     try{
      const hint=r.headers?.get('Retry-After');
      if(hint&&hint.trim()){
       const n=Number(hint),ms=Number.isFinite(n)&&n>=0?n*1000:Date.parse(hint)-Date.now();
       if(Number.isFinite(ms)&&ms>0)e.retryAfterMs=ms;
      }
     }catch(_){/* Fallback to client backoff. */}
    }
    if(/^\/marketplace\/price_suggestions\//.test(u.pathname)){
     try{Object.assign(e,suggestionErrorHint(await r.json()));}catch(_){/* Keep the HTTP status even when no JSON is available. */}
    }
    throw e;
   }
   return await r.json();
  }catch(e){if(e.name==='AbortError')throw Error('Discogs : délai dépassé.');if(e instanceof TypeError)throw Error('Discogs inaccessible depuis ce navigateur (réseau ou CORS).');throw e;}
  finally{clearTimeout(timeout);}
 }
 function save(file){
  const href=URL.createObjectURL(file),a=document.createElement('a');
  a.href=href;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1500);return Promise.resolve(true);
 }
 window.vinylWebDiscogs=Object.freeze({
  hasDiscogs:available,readDiscogsToken:read,storeDiscogsToken:store,
  deleteDiscogsToken:()=>transaction('readwrite',s=>s.delete(RECORD)),
  discogsRequest:request,saveFile:save
 });
})();
