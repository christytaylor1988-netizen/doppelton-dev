export function openStore(){return new Promise((resolve,reject)=>{const req=indexedDB.open('doppelton-dev-v01',1);req.onupgradeneeded=()=>{req.result.createObjectStore('sounds',{keyPath:'id'});req.result.createObjectStore('recordings',{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close another DOPPELTON DEV tab to finish opening saved sounds.'));});}
export async function storage(store,action,value){const db=await openStore();return new Promise((resolve,reject)=>{const tx=db.transaction(store,action==='getAll'?'readonly':'readwrite');const req=tx.objectStore(store)[action](value);let result;req.onsuccess=()=>result=req.result;tx.oncomplete=()=>{db.close();resolve(result);};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Device storage unavailable. Download this sound before closing.'));};});}
export function wavHeader(frames,rate,channels=2){const buf=new ArrayBuffer(44),v=new DataView(buf);const text=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));};text(0,'RIFF');v.setUint32(4,36+frames*channels*2,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,frames*channels*2,true);return buf;}
export function soundWav(s,start=0,end=1){const a=Math.round(start*s.data[0].length),b=Math.round(end*s.data[0].length),pcm=new Int16Array((b-a)*2);for(let i=a;i<b;i++)for(let ch=0;ch<2;ch++)pcm[(i-a)*2+ch]=Math.round(Math.max(-1,Math.min(1,s.data[ch][i]))*32767);return new Blob([wavHeader(b-a,s.rate),pcm],{type:'audio/wav'});}
export function resampleSource(s,rate){if(s.rate===rate)return s.data;const n=Math.round(s.data[0].length*rate/s.rate);return s.data.map(a=>{const b=new Float32Array(n);for(let i=0;i<n;i++){const x=i*s.rate/rate,j=Math.floor(x),k=Math.min(j+1,a.length-1);b[i]=a[j]+(a[k]-a[j])*(x-j);}return b;});}

// A newly accepted sample owns only its selected PCM frames. Review and undo
// may retain the older source separately, never behind the active loop bounds.
export function cropSource(source,start=0,end=1,id=source.id){
 const n=source.data[0].length;
 if(!n||!Number.isFinite(start)||!Number.isFinite(end))throw Error('Invalid recording selection.');
 const minimum=Math.min(n,Math.ceil(source.rate*.005));
 const a=Math.min(n-minimum,Math.max(0,Math.round(start*n)));
 const b=Math.min(n,Math.max(a+minimum,Math.round(end*n)));
 const result={...source,id,data:source.data.map(channel=>channel.slice(a,b)),start:0,end:1};
 if(source.raw)result.raw=source.raw.slice(a,b);
 return result;
}
