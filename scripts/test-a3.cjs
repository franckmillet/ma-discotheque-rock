const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('android-web/index.html','utf8');
const range=(start,end)=>{let a=html.indexOf(start),b=html.indexOf(end,a);assert(a>=0&&b>a,start);return html.slice(a,b)};
const ctx=vm.createContext({URL,URLSearchParams});
vm.runInContext(range('function a3SearchRank','async function lookup')+range(' function discogsReleaseId',' async function importDiscogsRelease')+range(' function webURL',' function setFallbackLinks'),ctx);
const e=expr=>vm.runInContext(expr,ctx);
assert(e("a3SearchRank({source:'MusicBrainz',data:{title:'The Final Cut','artist-credit':[{name:'Pink Floyd'}]}},'Pink Floyd The Final Cut')")>e("a3SearchRank({source:'iTunes',data:{collectionName:'The Final Cut',artistName:'Brian Tyler'}},'Pink Floyd The Final Cut')"));
assert(e("a3SearchRank({source:'Deezer',data:{collectionName:'The Final Cut (Remastered)',artistName:'Pink Floyd'}},'Pink Floyd The Final Cut')")>e("a3SearchRank({source:'iTunes',data:{collectionName:'Fallen',artistName:'Evanescence'}},'Pink Floyd The Final Cut')"));
assert.equal(e("discogsReleaseId('https://www.discogs.com/fr/release/12345-Artist-Album')"),'12345');
assert.equal(e("discogsReleaseId('https://www.discogs.com.evil.example/release/12345')"),'');
assert.equal(e("discogsReleaseId('https://www.discogs.com/master/12345')"),'');
assert.match(e("webURL('2407831-A','2407831')"),/2407831-A.*OR.*2407831/);
assert.match(html,/data-matches=true/);assert.match(html,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
assert.match(html,/focusedImport\(preview\)/);assert.match(html,/window\.vinylAndroid\.openWeb\(webURL\(query,short\)\)/);
console.log('PASS : classement intersources, lien de fiche Discogs validé, recherche Web des deux références, contrat de mise en page.');
// Exercise the actual reference search with fake DOM and fake catalog services.
async function scenario(mode){
 const nodes=new Map();
 const el=id=>{if(!nodes.has(id))nodes.set(id,{value:'',hidden:false,textContent:'',dataset:{},children:[],replaceChildren(){this.children=[]},removeAttribute(){}});return nodes.get(id)};
 el('refValue').value='2407831-A';const calls=[],opened=[],states=[];
 const fake={
  URL,URLSearchParams,AbortController,el,value:el('refValue'),kind:{value:'auto'},preview:{hidden:true},frame:{hidden:true},results:el('refMatches'),dialog:{open:true,dataset:{},scrollTop:0},
  generation:0,busy:false,controller:null,progress:{hidden:true},lastFormat:'33 tours',page:'scan',dgReady:mode.startsWith('dg'),dgInitPromise:Promise.resolve(),a4SyncDiscogsUI(){},
  current:g=>g===fake.generation,stopCamera(){},refresh(){},resetResults(){},showPage(p){fake.page=p},setProgress(){},status(id,msg,state){states.push({id,msg,state})},
  renderMatches(items){fake.items=items;fake.dialog.dataset.matches=String(items.length>0)},
  a4DiscogsJSON:async url=>{calls.push(url);if(mode==='dg401')throw Object.assign(Error('HTTP 401'),{status:401});return {results:[{id:123,title:'Artiste test - Disque test',format:['Vinyl','LP'],catno:'2407831-A',year:1987,label:['Label test']}]};},
  mbJSON:async url=>{calls.push(url);if(mode==='503')throw Object.assign(Error('HTTP 503'),{status:503});const ref=new URL(url).searchParams.get('query');return {releases:ref.includes('2407831-A')?[]:[{title:'Disque test','artist-credit':[{name:'Artiste test'}],media:[{format:'12" Vinyl'}],'label-info':[{label:{name:'Label test'},'catalog-number':'2407831'}]}]};},
  window:{vinylAndroid:{isNative:()=>true,openWeb:async url=>opened.push(url)}},
  catalogJSON:async()=>({title:'Disque test',artists:[{name:'Artiste test'}],formats:[{name:'Vinyl',descriptions:['LP']}],labels:[{name:'Label test',catno:'2407831'}],year:1983}),
  appPrompt:async()=> 'https://www.discogs.com/release/12345-Disque',appAlert:async()=>{}
 };
 vm.createContext(fake);
 vm.runInContext(range(' function barcodeDigits',' // Centre the most likely reference')+range(' function refType',' function renderMatches')+range(' async function discogsJSON',' function openForm'),fake);
 await vm.runInContext('search()',fake);
 assert.equal(fake.busy,false);
 assert.equal(fake.items.length,mode==='503'?0:1);
 assert.equal(opened.length,mode==='503'?1:0);
 if(mode==='503'){
  assert(states.some(s=>s.msg.includes('HTTP 503')));
  assert(states.some(s=>s.msg.includes('Recherche Web ouverte')));
  await vm.runInContext('importDiscogsRelease()',fake);assert.equal(fake.items.length,0); // disabled without a validated token
 }else if(mode==='dg'){
  assert.equal(calls.length,1);assert.match(calls[0],/api.discogs.com/);assert.equal(fake.items[0].source,'Discogs');
 }else if(mode==='dg401'){
  assert.match(calls[0],/api.discogs.com/);assert.match(calls[1],/musicbrainz.org/);assert.equal(fake.items[0].source,'MusicBrainz');
 }else{
  assert.equal(calls.length,2);
  assert.match(fake.items[0].matchNote,/Référence simplifiée/);
 }
}
(async()=>{await scenario('503');await scenario('ref');await scenario('dg');await scenario('dg401');console.log('PASS : parcours simulés 503 → navigateur automatique, import interdit sans jeton, référence simplifiée, Discogs prioritaire avec jeton, secours MusicBrainz après 401.');})().catch(e=>{console.error(e);process.exit(1)});
