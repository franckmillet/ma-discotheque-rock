const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const calls=[];
class Reader{readAsDataURL(blob){this.result='data:application/json;base64,e30=';queueMicrotask(()=>this.onload());}}
const document={addEventListener(){}};
const native={saveFile:async a=>{calls.push(['save',a]);return {cancelled:false}},shareFile:async a=>{calls.push(['share',a])},shareText:async a=>{calls.push(['text',a])},shareAPK:async()=>({cancelled:false}),quit:async()=>calls.push(['quit']),recognizeText:async a=>({text:'Pink\nFloyd\nThe Final Cut',confidence:90,engine:'ML Kit',input:a.base64})};
const win={Capacitor:{isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{VinylAndroid:native,CapacitorHttp:{get:async a=>({status:200,data:{query:a.url}})}}}};
const ctx={window:win,document,FileReader:Reader};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('native/android-bridge.js','utf8'),ctx);
(async()=>{
 const bridge=win.vinylAndroid;
 assert(bridge.isNative()&&bridge.hasFiles()&&bridge.hasHttp());
 assert(await bridge.saveFile({name:'test.json',type:'application/json'}));
 assert.equal(calls[0][1].base64,'e30=');assert.equal(calls[0][1].name,'test.json');
 native.saveFile=async()=>({cancelled:true});
 assert.equal(await bridge.saveFile({name:'x.json',type:'application/json'}),false);
 await bridge.shareFile({name:'test.txt',type:'text/plain'});assert.equal(calls.at(-1)[0],'share');
 assert.equal((await bridge.json('https://musicbrainz.org/ws/2/release/',{},1000)).query,'https://musicbrainz.org/ws/2/release/');
 win.Capacitor.Plugins.CapacitorHttp.get=async()=>({status:503,data:'oops'});
 await assert.rejects(bridge.json('https://musicbrainz.org',{},1000),e=>e.status===503);
 assert(bridge.hasOCR());const worker=bridge.ocrWorker();
 const result=await worker.recognize({toDataURL:()=> 'data:image/png;base64,abc'});
 assert.equal(result.data.text,'Pink\nFloyd\nThe Final Cut');assert.equal(result.data.input,'abc');
 await worker.terminate();await assert.rejects(worker.recognize({toDataURL:()=>''}),/annulée/);
 assert.equal((await bridge.shareAPK()).cancelled,false);await bridge.quit();assert.equal(calls.at(-1)[0],'quit');
 win.Capacitor.isNativePlatform=()=>false;
 assert.equal(bridge.hasFiles(),false);assert.equal(bridge.hasHttp(),false);
 console.log('PASS : sauvegarde, annulation, partage, HTTP, OCR, partage APK, fermeture et comportement hors Android (simulations).');
})().catch(e=>{console.error(e);process.exit(1);});
