/* Local EAN/UPC fallback for Vinylothèque. No network or external dependencies. */
(function(root){
 'use strict';
 const L=['3211','2221','2122','1411','1132','1231','1114','1312','1213','3112'];
 const G=L.map(x=>[...x].reverse().join(''));
 const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
 const UPCE=['GGGLLL','GGLGLL','GGLLGL','GGLLLG','GLGGLL','GLLGGL','GLLLGG','GLGLGL','GLGLLG','GLLGLG'];
 function valid(s){if(!/^(?:\d{8}|\d{12,14})$/.test(s))return false;let total=0;for(let i=s.length-2,j=0;i>=0;i--,j++)total+=Number(s[i])*(j%2?1:3);return (10-total%10)%10===Number(s[s.length-1]);}
 function expandUPCE(s){
  if(!/^[01]\d{7}$/.test(s))return '';
  const n=s[0],x=s.slice(1,7),d=x[5],c=s[7];
  const out=n+(d<='2'?x.slice(0,2)+d+'0000'+x.slice(2,5):d==='3'?x.slice(0,3)+'00000'+x.slice(3,5):d==='4'?x.slice(0,4)+'00000'+x[4]:x.slice(0,5)+'0000'+d)+c;
  return valid(out)?out:'';
 }
 function fit(r,i,p,module){
  if(i+p.length>r.length)return Infinity;
  let sum=0;for(let j=0;j<p.length;j++)sum+=r[i+j];
  const u=sum/[...p].reduce((a,b)=>a+Number(b),0);
  if(u<.65||u<module*.60||u>module*1.50)return Infinity;
  let err=0;for(let j=0;j<p.length;j++){const v=Math.abs(r[i+j]/u-Number(p[j]));if(v>1.0)return Infinity;err+=v;}
  return err/p.length;
 }
 function digit(r,i,module,allowG){
  let best=null,second=Infinity;
  for(let d=0;d<10;d++)for(const p of allowG?['L','G']:['L']){
   const e=fit(r,i,p==='L'?L[d]:G[d],module);
   if(!best||e<best.e){second=best?best.e:Infinity;best={d,p,e};}else second=Math.min(second,e);
  }
  return best&&best.e<=.43&&second-best.e>=.07?best:null;
 }
 function decodeRuns(r,blackFirst){
  for(let i=blackFirst?0:1;i+33<=r.length;i+=2){
   const u=(r[i]+r[i+1]+r[i+2])/3;
   if(u<.7||fit(r,i,'111',u)>.34||i===0||r[i-1]<u*2.5)continue;
   for(const count of [6,4]){
    const center=i+3+4*count,end=center+5+4*count;
    if(end+3<r.length&&fit(r,center,'11111',u)<=.36&&fit(r,end,'111',u)<=.34&&r[end+3]>=u*2.5){
     let a='',b='',par='',ok=true,err=0;
     for(let j=0;j<count;j++){
      const left=digit(r,i+3+j*4,u,count===6),right=digit(r,center+5+j*4,u,false);
      if(!left||!right){ok=false;break;}a+=left.d;b+=right.d;par+=left.p;err+=left.e+right.e;
     }
     if(ok&&err/(count*2)<.29){
      const lead=count===6?PAR.indexOf(par):-1,s=count===6?(lead<0?'':String(lead)+a+b):a+b;
      if(valid(s))return s;
     }
    }
   }
   const end=i+27;
   if(end+6<r.length&&fit(r,end,'111111',u)<=.34&&r[end+6]>=u*2.5){
    let a='',par='',err=0;
    for(let j=0;j<6;j++){const d=digit(r,i+3+4*j,u,true);if(!d){a='';break;}a+=d.d;par+=d.p;err+=d.e;}
    if(a&&err/6<.29){
     let ns=0,check=UPCE.indexOf(par);
     if(check<0){ns=1;check=UPCE.indexOf([...par].map(c=>c==='L'?'G':'L').join(''));}
     if(check>=0){const out=expandUPCE(String(ns)+a+check);if(out)return out;}
    }
   }
  }
  return '';
 }
 function decodeLine(line){
  const hist=new Uint32Array(256);for(const v of line)hist[v]++;
  let lo=0,hi=255,n=0;while(lo<255&&(n+=hist[lo])<line.length*.07)lo++;n=0;while(hi>0&&(n+=hist[hi])<line.length*.07)hi--;
  if(hi-lo<32)return '';
  for(const fraction of [.5,.36,.64]){
   const threshold=lo+(hi-lo)*fraction,r=[];let black=line[0]<threshold,first=black,len=0;
   for(const v of line){const dark=v<threshold;if(dark!==black){r.push(len);len=0;black=dark;}len++;}
   r.push(len);const code=decodeRuns(r,first)||decodeRuns(r.slice().reverse(),black);if(code)return code;
  }
  return '';
 }
 function read(canvas){
  const w=canvas.width,h=canvas.height;if(w<35||h<8)return '';
  const data=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,seen=new Map();
  for(const vertical of [false,true]){
   const length=vertical?h:w,depth=vertical?w:h;if(length<60)continue;
   for(const pos of [.5,.40,.60,.30,.70,.20,.80,.12,.88]){
    for(const angle of [0,.12,-.12]){
     const line=new Uint8Array(length);
     for(let i=0;i<length;i++){const j=Math.round((depth-1)*pos+(i-(length-1)/2)*angle);if(j<0||j>=depth){line[i]=255;continue;}const k=(vertical?i*w+j:j*w+i)*4;line[i]=Math.round(.299*data[k]+.587*data[k+1]+.114*data[k+2]);}
     const result=decodeLine(line);if(result){const votes=(seen.get(result)||0)+1;seen.set(result,votes);if(votes>=2)return result;}
    }
   }
  }
  return '';
 }
 root.vinylBarcode={read,valid,expandUPCE};
})(globalThis);
