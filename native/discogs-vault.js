/* Portable, authenticated token backup. No key or plaintext is written to storage. */
(function(root){
 'use strict';
 const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
 const ITERATIONS=600000, magic='Vinylotheque-Discogs-v1';
 const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
 function un64(s){if(typeof s!=='string'||s.length>4096||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('Fichier invalide');return Uint8Array.from(atob(s),x=>x.charCodeAt(0));}
 function validToken(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{10,256}$/.test(s);}
 function pw(p){if(typeof p!=='string'||p.length<10||p.length>256)throw Error('Choisis un mot de passe de 10 caractères minimum.');return p;}
 async function key(password,salt){
  const material=await crypto.subtle.importKey('raw',encoder.encode(pw(password)), 'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function seal(token,password){
  if(!validToken(token))throw Error('Jeton invalide');
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(magic)},await key(password,salt),encoder.encode(token));
  return JSON.stringify({format:magic,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:b64(salt),iv:b64(iv),ciphertext:b64(enc)});
 }
 async function unseal(text,password){
  if(typeof text!=='string'||text.length>8192)throw Error('Fichier invalide');
  const d=JSON.parse(text);
  if(d.format!==magic||d.kdf!=='PBKDF2-SHA256'||d.iterations!==ITERATIONS)throw Error('Fichier de jeton non reconnu');
  const salt=un64(d.salt),iv=un64(d.iv),enc=un64(d.ciphertext);
  if(salt.length!==16||iv.length!==12||enc.length<26||enc.length>272)throw Error('Fichier invalide');
  let token;try{token=decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:encoder.encode(magic)},await key(password,salt),enc));}
  catch(e){throw Error('Mot de passe incorrect ou fichier endommagé.');}
  if(!validToken(token))throw Error('Jeton invalide');return token;
 }
 root.VinylDiscogsVault=Object.freeze({seal,unseal,validToken});
})(globalThis);
