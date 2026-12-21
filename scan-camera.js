/* Camera focus and non-destructive scan image processing. */
(function(root){
 'use strict';
 const queues=new WeakMap(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const getSettings=t=>{try{return t?.getSettings?.()||{};}catch(e){return {};}};
 const getCaps=t=>{try{return t?.getCapabilities?.()||{};}catch(e){return {};}};
 const focusModes=t=>{const f=getCaps(t).focusMode;return Array.isArray(f)?f:typeof f==='string'?[f]:[];};
 // applyConstraints replaces previous constraints: preserve resolution and torch, and serialize changes.
 function apply(track,patch){
  if(!track||typeof track.applyConstraints!=='function')return Promise.reject(Error('Réglage caméra indisponible'));
  const prior=queues.get(track)||Promise.resolve();
  const task=prior.catch(()=>{}).then(async()=>{
   if(track.readyState==='ended')throw Error('Caméra arrêtée');
   let base={};try{base=track.getConstraints?.()||{};}catch(e){}
   const keys=Object.keys(patch),next={...base};
   for(const k of keys)delete next[k];
   const adv=(base.advanced||[]).map(o=>Object.fromEntries(Object.entries(o).filter(([k])=>!keys.includes(k)))).filter(o=>Object.keys(o).length);
   for(const [k,v] of Object.entries(patch))adv.push({[k]:v});
   next.advanced=adv;
   await track.applyConstraints(next);
   return getSettings(track);
  });
  queues.set(track,task);return task;
 }
 function pointFor(video,stage,clientX,clientY){
  const v=video.getBoundingClientRect(),r=stage.getBoundingClientRect(),w=video.videoWidth,h=video.videoHeight;
  if(!w||!h||!v.width||!v.height)return null;
  let fit='cover';try{fit=root.getComputedStyle(video).objectFit||'cover';}catch(e){}
  let dw=v.width,dh=v.height;
  if(fit==='cover'||fit==='contain'){const k=(fit==='cover'?Math.max:Math.min)(v.width/w,v.height/h);dw=w*k;dh=h*k;}
  const x=(clientX-v.left-(v.width-dw)/2)/dw,y=(clientY-v.top-(v.height-dh)/2)/dh;
  if(x<0||x>1||y<0||y>1)return null;
  return {point:{x:clamp(x,0,1),y:clamp(y,0,1)},displayX:clientX-r.left,displayY:clientY-r.top};
 }
 function pointsAvailable(track){
  const settings=getSettings(track);
  if(Array.isArray(settings.pointsOfInterest))return true;
  try{return !!root.navigator?.mediaDevices?.getSupportedConstraints?.().pointsOfInterest;}catch(e){return false;}
 }
 function focusController(stage,video,doc=root.document){
  const marker=doc.createElement('div'),tip=doc.createElement('span');
  marker.className='scan-focus-marker';marker.hidden=true;marker.setAttribute('aria-hidden','true');
  tip.className='scan-focus-tip';tip.setAttribute('role','status');tip.hidden=true;
  stage.append(marker,tip);
  let track=null,epoch=0,gesture=null,hideTimer=null,restoreTimer=null,blockedUntil=0,serial=0;
  function hide(){clearTimeout(hideTimer);marker.hidden=true;tip.hidden=true;}
  function show(message,state,pos,hold=1400){
   clearTimeout(hideTimer);if(pos){marker.style.left=pos.displayX+'px';marker.style.top=pos.displayY+'px';marker.hidden=false;}
   else marker.hidden=true;
   marker.dataset.state=state;tip.dataset.state=state;tip.textContent=message;tip.hidden=false;
   if(hold)hideTimer=setTimeout(hide,hold);
  }
  function stop(){epoch++;serial++;track=null;gesture=null;clearTimeout(restoreTimer);blockedUntil=0;hide();}
  async function start(t){
   stop();track=t;if(!track)return;
   const e=epoch,focus=focusModes(t);
   if(focus.includes('continuous')&&getSettings(t).focusMode!=='continuous'){
    try{await apply(t,{focusMode:'continuous'});}catch(err){}
   }
   if(e!==epoch)return;
  }
  function isCurrent(t,e,id){return track===t&&epoch===e&&serial===id&&t.readyState!=='ended';}
  function restore(t,e,id){
   clearTimeout(restoreTimer);
   if(!focusModes(t).includes('continuous'))return;
   restoreTimer=setTimeout(()=>{if(isCurrent(t,e,id))apply(t,{focusMode:'continuous'}).catch(()=>{});},1100);
  }
  async function tap(pos){
   const t=track;if(!t||t.readyState==='ended')return;
   const e=epoch,id=++serial,focus=focusModes(t),points=pointsAvailable(t);
   clearTimeout(restoreTimer);
   if(!points&&!focus.includes('single-shot')){
    show(focus.includes('continuous')?'Autofocus continu · zone tactile indisponible':'Mise au point tactile indisponible','limited',pos);return;
   }
   blockedUntil=Date.now()+650;show('Mise au point…','pending',pos,2200);
   const patch={};
   if(focus.includes('single-shot'))patch.focusMode='single-shot';
   else if(focus.includes('continuous'))patch.focusMode='continuous';
   if(points)patch.pointsOfInterest=[pos.point];
   try{
    const settings=await apply(t,patch);if(!isCurrent(t,e,id))return;
    const pointConfirmed=points&&Array.isArray(settings.pointsOfInterest)&&settings.pointsOfInterest.some(p=>Math.abs(p.x-pos.point.x)<.12&&Math.abs(p.y-pos.point.y)<.12);
    const singleConfirmed=patch.focusMode==='single-shot'&&settings.focusMode==='single-shot';
    if(pointConfirmed)show('Zone de mise au point demandée','requested',pos);
    else if(singleConfirmed)show('Autofocus demandé · zone non confirmée','limited',pos);
    else show('Mise au point tactile non confirmée','limited',pos);
    blockedUntil=Date.now()+450;
    if(patch.focusMode==='single-shot')restore(t,e,id);
   }catch(err){
    if(!isCurrent(t,e,id))return;show('Mise au point tactile indisponible','limited',pos);blockedUntil=0;
    if(patch.focusMode==='single-shot')restore(t,e,id);
   }
  }
  stage.addEventListener('pointerdown',e=>{
   if(!track||video.hidden||e.target.closest?.('button')||e.isPrimary===false||e.button>0)return;
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  stage.addEventListener('pointercancel',()=>{gesture=null;});
  stage.addEventListener('pointerup',e=>{
   const g=gesture;gesture=null;
   if(!g||g.id!==e.pointerId||Math.hypot(e.clientX-g.x,e.clientY-g.y)>12||!track||video.hidden||e.target.closest?.('button'))return;
   const pos=pointFor(video,stage,e.clientX,e.clientY);if(pos)tap(pos);
  });
  return {start,stop,isSettling:()=>Date.now()<blockedUntil,tap};
 }
 // Extend contrast and apply a small unsharp mask to grayscale, without changing its source.
 function enhanceGray(input,w,h,strength=.8){
  const n=w*h,hist=new Uint32Array(256),out=new Uint8ClampedArray(n);
  for(let i=0;i<n;i++)hist[clamp(Math.round(input[i]),0,255)]++;
  let lo=0,hi=255,count=0;
  while(lo<254&&(count+=hist[lo])<n*.02)lo++;
  count=0;while(hi>lo+1&&(count+=hist[hi])<n*.02)hi--;
  const range=hi-lo,span=Math.max(50,range),center=(lo+hi)/2,gain=range<18?1:Math.min(2.2,255/span);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,v=input[i];
   let detail=0;if(x>0&&x<w-1&&y>0&&y<h-1){const mean=(input[i-1]+input[i+1]+input[i-w]+input[i+w]+4*v)/8;detail=v-mean;}
   const contrast=range<18?v:128+(v-center)*gain;
   const sharpen=Math.abs(detail)>=2.5?clamp(detail*strength*gain,-32,32):0;
   out[i]=clamp(contrast+sharpen,0,255);
  }
  return out;
 }
 function enhanceCanvas(source,doc=root.document){
  const c=doc.createElement('canvas');c.width=source.width;c.height=source.height;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
  const im=ctx.getImageData(0,0,c.width,c.height),d=im.data,gray=new Float32Array(c.width*c.height);
  for(let i=0;i<gray.length;i++)gray[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
  const enhanced=enhanceGray(gray,c.width,c.height,1.05);
  for(let i=0;i<gray.length;i++){const j=i*4;d[j]=d[j+1]=d[j+2]=enhanced[i];d[j+3]=255;}
  ctx.putImageData(im,0,0);return c;
 }
 // Lightweight sharpness estimate, relative to local contrast, on a small cropped image.
 function qualityFromGray(g,w,h){
  if(w<3||h<3)return {score:0,sharp:false,contrast:0};
  let lap=0,edge=0,n=0,meaningful=0;
  const hist=new Uint32Array(256);for(const v of g)hist[clamp(Math.round(v),0,255)]++;
  let a=0,b=255,c=0;while(a<254&&(c+=hist[a])<g.length*.05)a++;c=0;while(b>a+1&&(c+=hist[b])<g.length*.05)b--;
  const contrast=b-a;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,v=g[i],l=Math.abs(4*v-g[i-1]-g[i+1]-g[i-w]-g[i+w]);const e=Math.abs(g[i+1]-g[i-1])+Math.abs(g[i+w]-g[i-w]);lap+=l*l;edge+=e;if(e>18)meaningful++;n++;}
  const density=meaningful/Math.max(1,n),score=Math.sqrt(lap/Math.max(1,n))*Math.min(1,contrast/45)*Math.min(1,density/.025);
  const signature=[];
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
   let total=0,size=0;const y0=Math.floor(row*h/4),y1=Math.max(y0+1,Math.floor((row+1)*h/4)),x0=Math.floor(col*w/8),x1=Math.max(x0+1,Math.floor((col+1)*w/8));
   for(let y=y0;y<Math.min(h,y1);y++)for(let x=x0;x<Math.min(w,x1);x++){total+=g[y*w+x];size++;}
   signature.push(total/Math.max(1,size));
  }
  const edgeMean=edge/Math.max(1,n),edgeRatio=score/Math.max(1,edgeMean);
  return {score,sharp:contrast>=22&&density>=.012&&density<.75&&score>=10&&edgeRatio>=.8,contrast,density,edge:edgeMean,signature};
 }
 function quality(source,doc=root.document){
  const c=doc.createElement('canvas'),k=Math.min(1,320/Math.max(source.width,source.height));
  c.width=Math.max(3,Math.round(source.width*k));c.height=Math.max(3,Math.round(source.height*k));
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,c.width,c.height);
  const d=ctx.getImageData(0,0,c.width,c.height).data,g=new Uint8Array(c.width*c.height);
  for(let i=0;i<g.length;i++)g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
  return qualityFromGray(g,c.width,c.height);
 }
 root.vinylScanCamera={apply,pointFor,focusController,enhanceGray,enhanceCanvas,quality,qualityFromGray};
})(globalThis);
