const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,btoa,atob});
vm.runInContext(fs.readFileSync('native/discogs-vault.js','utf8'),ctx);
(async()=>{
 const v=ctx.VinylDiscogsVault,token='Example_TEST_0123456789',password='Test-password-long';
 const sealed=await v.seal(token,password),again=await v.seal(token,password);
 assert(!sealed.includes(token)&&!sealed.includes(password));
 assert.notEqual(JSON.parse(sealed).salt,JSON.parse(again).salt);assert.notEqual(JSON.parse(sealed).iv,JSON.parse(again).iv);
 assert.equal(await v.unseal(sealed,password),token);
 await assert.rejects(v.unseal(sealed,'wrong-password'),/incorrect/);
 const corrupted=JSON.parse(sealed);corrupted.ciphertext=(corrupted.ciphertext[0]==='A'?'B':'A')+corrupted.ciphertext.slice(1);
 await assert.rejects(v.unseal(JSON.stringify(corrupted),password),/endommagé/);
 await assert.rejects(v.seal(token,'bad'),/10 caractères/);
 await assert.rejects(v.unseal('{"format":"wrong"}',password),/non reconnu/);
 console.log('PASS : sauvegarde du jeton chiffrée, restauration, mot de passe erroné, fichier altéré, sel et IV distincts.');
})().catch(e=>{console.error(e);process.exit(1)});
