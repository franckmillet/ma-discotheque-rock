const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('android-web/index.html','utf8');
const range=(start,end)=>{let a=html.indexOf(start),b=html.indexOf(end,a);assert(a>=0&&b>a,start);return html.slice(a,b)};
const ctx=vm.createContext({kind:{value:'auto'},console,structuredClone});
vm.runInContext(range('const ocr_norm=','function a2ShowRaw')+range(' function barcodeDigits',' // Centre the most likely reference')+range(' function refType',' function list(')+range(' function simplifiedReference',' function webURL('),ctx);
const e=expr=>vm.runInContext(expr,ctx);
assert.equal(e("ocr_makeQueries([{text:'Cut Cut',confidence:95},{text:'pink\\nfloyd\\nthe\\nfinal\\ncut',confidence:72}])[0]"),'pink floyd the final cut');
assert.equal(e("a2OCRLines('Pink\\nFloyd\\nFloyd\\nThe\\nFinal\\nCut').join(' ')"),'Pink Floyd The Final Cut');
assert.equal(e("refType('2407831-A')"),'pressing');
assert.equal(e("JSON.stringify(referenceVariants('2407831-A','pressing'))"),'["2407831-A","2407831","24 0783 1"]');
assert.equal(e("JSON.stringify(referenceVariants('SHVL 804','catno'))"),'["SHVL 804"]');
assert.equal(e("refType('9782352878001')"),'barcode');
assert.equal(e("validBarcode('9782352878002')"),false);
e("kind.value='pressing'");assert.equal(e("extractCandidates('STEREO\\n2407831-A')[0].value"),'2407831-A');
e("kind.value='barcode'");assert.equal(e("extractCandidates('2407831-A').length"),0);
console.log('PASS : lecture multiligne, texte complet prioritaire, variante de référence, reconnaissance et validation EAN.');
// Evaluate the actual initial state definitions for both fresh and pre-existing storage.
const initial=range("const MULTI=","const collectionName=");
function initialState(records,wishlist,previous){
 const cx=vm.createContext({records,wishlist,localStorage:{getItem:()=>previous?JSON.stringify(previous):null}});
 return JSON.parse(vm.runInContext(initial+';JSON.stringify({collections,active,allRecords,allWishes})',cx));
}
assert.deepEqual(initialState([],[],null),{collections:[],active:'all',allRecords:[],allWishes:[]});
const old={collections:[{id:'iggy',name:'Iggy'}],records:[{id:'1',album:'Exemple',collectionId:'iggy'}],wishlist:[],active:'iggy'};
assert.deepEqual(initialState([],[],old),{collections:old.collections,active:'iggy',allRecords:old.records,allWishes:[]});
assert.equal(initialState([{id:'1'}],[],null).allRecords[0].collectionId,'papa');
assert.equal(initialState([],[],{collections:[],records:[],wishlist:[],active:'all'}).active,'all');
console.log('PASS : installation neuve vide, restauration de l’état précédent et migration historique.');
// Static DOM contract: each moved control appears exactly once, and cover internals stay hidden.
for(const id of ['firstRun','firstRunOpen','scanManual','ocrRaw','queryRaw','refOverlay','refKind','photoPreview','cover','photoBtn','refReadState','refSearchState','refProgress','refCapture']){
 assert.equal([...html.matchAll(new RegExp('\\bid="'+id+'"','g'))].length,1,id);
}
assert.match(html,/<input id="cover" type="hidden">/);
assert.match(html,/<option value="pressing">Numéro de pressage/);
assert.match(html,/window\.vinylAndroid\.quit\(\)/);
assert.match(html,/window\.vinylAndroid\.shareAPK\(\)/);
assert.match(html,/if\(confirmed\)search\(\)/);
assert.match(html,/stopCamera\(\);finishPreview\(\);detectedReference\(q\);refresh\(\);search\(\)/);
console.log('PASS : intégrité des contrôles, masquage base64, déclenchements automatiques et appels Android.');
