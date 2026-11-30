import {Tape} from './dsp.js';
import {SafetyLimiter} from './room.js';
import {ChannelFX,fxDefaults} from './fx.js';
export class Machine extends AudioWorkletProcessor{
 constructor(){super();this.rate=sampleRate;this.tapes=Array.from({length:2},()=>new Tape(sampleRate));this.pending=new Array(2).fill(null);this.gain=new Float64Array(2);this.vol=new Float64Array(2);this.running=false;this.level=0;this.fadeStart=0;this.fadeTarget=0;this.fadeFrame=0;this.fadeFrames=0;this.autoRestart=false;this.volume=.8;this.master=.8;this.chains=[new ChannelFX(sampleRate),new ChannelFX(sampleRate),new ChannelFX(sampleRate,true)];this.chains.forEach(c=>c.set(fxDefaults()));this.pairPending=false;this.limit=new SafetyLimiter(sampleRate);this.outputLimit=new SafetyLimiter(sampleRate);this.isolate=false;this.monitor=1;this.capture=null;this.mixRec=null;this.dcL=0;this.dcR=0;this.dcCoefficient=1-Math.exp(-2*Math.PI*5/sampleRate);this.clock=0;this.frame=typeof currentFrame==='number'?currentFrame:0;this.probe=false;
 this.port.onmessage=({data:m})=>{
 if(m.type==='load'&&m.i>=0&&m.i<2){this.pending[m.i]=m;if(m.play){this.autoRestart=true;this.fadeTo(0,.03);}}
 if(m.type==='load-pair'){this.pairPending=true;if(m.play){this.autoRestart=true;this.fadeTo(0,.03);}for(let i=0;i<2;i++)this.pending[i]={data:m.data,params:m.params[i],play:m.play};}
 if(m.type==='param'&&m.i>=0&&m.i<2){if(this.pending[m.i])Object.assign(this.pending[m.i].params,m.params);this.tapes[m.i].change(m.params);this.tapes[m.i].p.pitchOn=this.tapes[m.i].p.effects.includes('pitch');this.configureFX(m.i,{...this.tapes[m.i].p,...m.params});}
 if(m.type==='play'&&!this.running&&!this.autoRestart){this.running=true;this.fadeTo(1,1);}if(m.type==='stop'){for(const p of this.pending)if(p)p.play=false;this.autoRestart=false;this.running=false;this.fadeTo(0,1);}
 if(m.type==='sync')for(let i=0;i<2;i++){this.tapes[i].change({phase:0});if(this.pending[i])this.pending[i].params.phase=0;}
 if(m.type==='fx')this.configureFX(m.i,m.params);if(m.type==='volume')this.master=m.value;
 if(m.type==='isolate')this.isolate=m.value;if(m.type==='probe')this.probe=true;
 if(m.type==='snapshot')this.port.postMessage({type:'snapshot',id:m.id,params:this.tapes.map((t,i)=>({...t.p,...(this.pending[i]?.params||{})})),running:this.running});
 if(m.type==='capture'&&m.kind==='mic'){this.capture={kind:'mic',at:m.at||0,n:0,l:new Float32Array(sampleRate*3),r:new Float32Array(sampleRate*3)};}
 if(m.type==='capture-stop')this.finishCapture();if(m.type==='capture-cancel')this.capture=null;
 if(m.type==='mix-start'){this.mixRec={n:0,w:0,current:null,pool:Array.from({length:12},()=>new Int16Array(8192)),finished:[],id:m.id};this.mixRec.current=this.mixRec.pool.pop();}
 if(m.type==='mix-buffer'&&this.mixRec)this.mixRec.pool.push(new Int16Array(m.buffer));
 if(m.type==='mix-stop')this.finishMix();
 };
 }
 fadeTo(target,seconds){this.fadeStart=this.level;this.fadeTarget=target;this.fadeFrame=0;this.fadeFrames=Math.max(1,Math.round(this.rate*seconds));}
 advanceFade(){if(this.fadeFrame<this.fadeFrames){const x=++this.fadeFrame/this.fadeFrames;this.level=this.fadeStart+(this.fadeTarget-this.fadeStart)*(.5-.5*Math.cos(Math.PI*x));}else this.level=this.fadeTarget;}
 configureFX(i,p){if(i>=0&&i<3)this.chains[i].set(p);}
 finishCapture(){const c=this.capture;if(!c)return;this.capture=null;this.port.postMessage({type:'captured',kind:c.kind,n:c.n,l:c.l,r:c.r},[c.l.buffer,c.r.buffer]);}
 flushMix(){const m=this.mixRec;if(!m||!m.w)return;this.port.postMessage({type:'mix-chunk',id:m.id,n:m.w,buffer:m.current.buffer},[m.current.buffer]);m.current=m.pool.pop()||null;m.w=0;}
 finishMix(error=''){const m=this.mixRec;if(!m)return;this.flushMix();this.mixRec=null;this.port.postMessage({type:'mix-done',id:m.id,n:m.n,error});}
 process(inputs,outputs){const out=outputs[0],input=inputs[0]?.[0];
 const ready=!this.autoRestart||this.level===0,paired=this.pairPending&&this.gain[0]<.0001&&this.gain[1]<.0001&&ready;let autoplay=false;
 for(let j=0;j<2;j++){const pend=this.pending[j];if(pend&&this.gain[j]<.0001&&ready&&(!this.pairPending||paired)){this.tapes[j].set(pend.data,{...pend.params,pitchOn:pend.params.effects?.includes('pitch')||false});this.configureFX(j,this.tapes[j].p);this.pending[j]=null;if(pend.play)autoplay=true;}}
 if(paired)this.pairPending=false;if(autoplay){this.autoRestart=false;this.running=true;this.fadeTo(1,1);}if(this.probe&&input){this.probe=false;this.port.postMessage({type:'mic-ready'});}for(const chain of this.chains)chain.block();
 for(let k=0;k<out[0].length;k++,this.frame++){
 this.advanceFade();let l=0,r=0;
 for(let j=0;j<2;j++){const t=this.tapes[j],pend=this.pending[j],chain=this.chains[j];this.gain[j]+=((pend?0:1)-this.gain[j])*.01;let a=0,b=0;
 if(t.data&&(this.running||this.level>0)){t.tick();this.vol[j]+=((t.p.mute?0:t.p.volume)-this.vol[j])*.003;a=t.left*this.vol[j]*this.gain[j];b=t.right*this.vol[j]*this.gain[j];}
 chain.tick(a,b);l+=chain.left;r+=chain.right;}
 this.chains[2].tick(l,r);l=this.chains[2].left;r=this.chains[2].right;
 this.dcL+=(l-this.dcL)*this.dcCoefficient;this.dcR+=(r-this.dcR)*this.dcCoefficient;this.limit.tick(l-this.dcL,r-this.dcR);
 const preL=this.limit.left,preR=this.limit.right;this.volume+=(this.master-this.volume)*.001;this.monitor+=((this.isolate?0:1)-this.monitor)*.01;this.outputLimit.tick(preL*this.volume*this.level,preR*this.volume*this.level);out[0][k]=this.outputLimit.left*this.monitor;out[1][k]=this.outputLimit.right*this.monitor;
 const c=this.capture;if(c&&!c.complete&&this.frame>=c.at&&(c.kind!=='mic'||input)){c.l[c.n]=input[k];c.r[c.n]=input[k];c.n++;if(c.n===c.l.length)c.complete=true;}
 const m=this.mixRec;if(m&&!m.complete&&m.current&&m.w<m.current.length){m.current[m.w++]=Math.round(Math.max(-1,Math.min(1,out[0][k]))*32767);m.current[m.w++]=Math.round(Math.max(-1,Math.min(1,out[1][k]))*32767);m.n++;if(m.n>=sampleRate*180)m.complete=true;}
 }
 if(this.mixRec?.w===this.mixRec?.current?.length)this.flushMix();
 if(this.capture?.complete)this.finishCapture();if(this.mixRec?.complete)this.finishMix();else if(this.mixRec&&!this.mixRec.current)this.finishMix('Recording stopped: storage could not keep up. Captured audio retained.');
 if(++this.clock%16===0)this.port.postMessage({type:'heads',playing:this.running||this.level>0,heads:this.tapes.map(t=>t.data?t.p.start+(t.p.reverse?1-t.p.phase/((t.p.end-t.p.start)*t.data[0].length):t.p.phase/((t.p.end-t.p.start)*t.data[0].length))*(t.p.end-t.p.start):0),capture:this.capture?.n||0,mix:this.mixRec?.n||0});return true;
 }
}
registerProcessor('doppelton-dev',Machine);
