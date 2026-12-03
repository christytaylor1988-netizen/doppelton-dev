// Native Web Audio voices. JavaScript handles gestures; the audio clock owns every boundary.
export const PERFORMANCE_LIMIT={seconds:60,voices:4,events:120,cacheBytes:24*1024*1024};
export const PERFORMANCE_RATE=48000;
export const ATTACK=.001,RELEASE=.003;
export function voiceEnvelope(frame,n,rate=PERFORMANCE_RATE){return Math.max(0,Math.min(1,frame/(rate*ATTACK),(n-1-frame)/(rate*RELEASE)));}
export function performanceVoice(event,pcm,rate=PERFORMANCE_RATE){const n=Math.max(1,event.end-event.start),data=[new Float32Array(n),new Float32Array(n)];for(let i=0;i<n;i++){const j=event.loop?i%pcm[0].length:i;const gain=event.gain*voiceEnvelope(i,n,rate);if(gain&&j<pcm[0].length){data[0][i]=pcm[0][j]*gain;data[1][i]=pcm[1][j]*gain;}}return data;}
export function renderPerformance(take,prepared){const n=Math.max(1,take.frames),data=[new Float32Array(n),new Float32Array(n)];if(n>PERFORMANCE_LIMIT.seconds*PERFORMANCE_RATE+480)throw Error('Performance exceeds one minute.');for(const e of take.events){const pcm=prepared.get(e.key)?.data;if(!pcm)throw Error('A performance sound is missing.');const voice=performanceVoice(e,pcm);for(let ch=0;ch<2;ch++)for(let i=0;i<voice[ch].length&&e.start+i<n;i++)data[ch][e.start+i]+=voice[ch][i];}let peak=0;for(const d of data)for(const v of d){if(!Number.isFinite(v))throw Error('Invalid performance audio.');peak=Math.max(peak,Math.abs(v));}return {data,rate:PERFORMANCE_RATE,frames:n,peak};}
export class BruckPerformance {
 constructor(context,output,{onChange=()=>{},onLimit=()=>{}}={}){this.ctx=context;this.output=output;this.onChange=onChange;this.onLimit=onLimit;this.prepared=new Map();this.voices=new Map();this.mode='hold';this.poly=false;this.take=null;this.timer=0;}
 prepare(key,result,fragment){let bytes=result.frames*8;for(const [k,p] of this.prepared)if(k!==key)bytes+=p.frames*8;if(bytes>PERFORMANCE_LIMIT.cacheBytes)throw Error('Pad audio is full. Shorten a fragment or remove a key.');const buffer=this.ctx.createBuffer(2,result.frames,result.rate);for(let ch=0;ch<2;ch++)buffer.copyToChannel(result.data[ch],ch);this.prepared.set(key,{...result,buffer,fragment:structuredClone(fragment)});}
 remove(key){this.release(key,true);this.prepared.delete(key);}
 record(){this.stop();this.take={origin:this.ctx.currentTime,frames:0,poly:this.poly,events:[]};this.timer=setTimeout(()=>this.onLimit(),PERFORMANCE_LIMIT.seconds*1000);this.onChange();}
 trigger(key){const p=this.prepared.get(key);if(!p||this.ctx.state!=='running')return false;if(this.mode==='toggle'&&this.voices.has(key)){this.release(key,true);return false;}if(this.voices.has(key))return false;if(this.take&&this.take.events.length>=PERFORMANCE_LIMIT.events){this.onLimit();return false;}const at=this.ctx.currentTime+.004;if(this.take&&at>=this.take.origin+PERFORMANCE_LIMIT.seconds){this.onLimit();return false;}
  if(!this.poly)for(const k of this.voices.keys())this.end(k,at);else if(this.voices.size>=PERFORMANCE_LIMIT.voices)this.end(this.voices.keys().next().value,at);
  const player=this.ctx.createBufferSource(),gain=this.ctx.createGain();player.buffer=p.buffer;player.loop=this.mode!=='tap';const level=this.poly?.9/PERFORMANCE_LIMIT.voices:.9;gain.gain.value=0;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+ATTACK);player.connect(gain).connect(this.output);
  const v={player,gain,at,level,key,event:null,stopped:false};if(this.take){const e={key,start:Math.round((at-this.take.origin)*PERFORMANCE_RATE),end:null,loop:player.loop,gain:level,fragment:structuredClone(p.fragment)};this.take.events.push(e);v.event=e;}
  this.voices.set(key,v);player.onended=()=>{player.disconnect();gain.disconnect();if(this.voices.get(key)===v)this.voices.delete(key);this.onChange();};player.start(at);
  const cap=this.take?this.take.origin+PERFORMANCE_LIMIT.seconds:Infinity;if(!player.loop||Number.isFinite(cap))this.scheduleEnd(v,Math.min(!player.loop?at+p.frames/p.rate:Infinity,cap));this.onChange();return true;
 }
 scheduleEnd(v,end){const start=Math.max(v.at,end-RELEASE);v.gain.gain.cancelScheduledValues(start);v.gain.gain.setValueAtTime(v.level*Math.min(1,Math.max(0,(start-v.at)/ATTACK)),start);v.gain.gain.linearRampToValueAtTime(0,end);v.player.stop(end);v.end=end;if(v.event&&this.take)v.event.end=Math.max(v.event.start+1,Math.round((end-this.take.origin)*PERFORMANCE_RATE));}
 end(key,at=this.ctx.currentTime+.004){const v=this.voices.get(key);if(!v)return;this.scheduleEnd(v,Math.min(v.end??Infinity,Math.max(v.at+.0001,at)));this.voices.delete(key);this.onChange();}
 release(key,force=false){if(force||this.mode==='hold')this.end(key);}
 stop(){for(const key of [...this.voices.keys()])this.end(key);}
 finish(){if(!this.take){this.stop();return null;}this.stop();clearTimeout(this.timer);const take=this.take;take.frames=Math.min(PERFORMANCE_LIMIT.seconds*PERFORMANCE_RATE,Math.max(1,Math.round((this.ctx.currentTime-take.origin+.004)*PERFORMANCE_RATE),...take.events.map(e=>e.end||0)));this.take=null;this.onChange();return take;}
 dispose(){this.finish();this.prepared.clear();}
}
// MONO remains note-by-note editable. POLY is an honest stereo block, with
// original event/source definitions retained beside it for recovery.
export function performanceSequence(take,prepared,id){
 const sources=[],items=[],rate=PERFORMANCE_RATE;let cursor=0,counter=0;
 const silence=n=>{while(n>0){const count=Math.min(n,rate*30);items.push({kind:'silence',ms:count/rate*1000});n-=count;}};
 const add=(data,fragment,name)=>{const source={id:id+'-'+counter++,name,rate,data};sources.push(source);items.push({kind:'fragment',sourceId:source.id,a:0,b:data[0].length,repeat:1,stretch:1,speed:1,reverse:false,smoothMs:0,fragmentId:fragment?.fragmentId||id,colourIndex:fragment?.colourIndex||0,level:1});};
 if(take.poly){const rendered=renderPerformance(take,prepared);add(rendered.data,take.events[0]?.fragment,'POLY PERFORMANCE');}
 else for(const e of take.events){if(e.start<cursor)throw Error('Overlapping notes require POLY rendering.');silence(e.start-cursor);add(performanceVoice(e,prepared.get(e.key).data),e.fragment,'KEY '+e.key.toUpperCase()+' · PERFORMANCE');cursor=e.end;}
 if(!take.poly)silence(Math.max(0,take.frames-cursor));
 if(items.length>256)throw Error('This performance has too many blocks. Keep a take within 120 notes.');
 return {sources,sequence:{id,name:'PERFORMANCE',items,performance:{...take,origin:undefined}}};
}
