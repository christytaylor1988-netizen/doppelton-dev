export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const speedFrom=x=>x<.5?1-.75*(1-2*x)**3:1+(2*x-1)**3;
export const speedTo=v=>v<1?(1-Math.cbrt((1-v)/.75))/2:(1+Math.cbrt(v-1))/2;
export const fresh=()=>({speed:1,start:0,end:1,reverse:false,pan:0,phase:0,preservePitch:true,pitch:0,pitchOn:false,volume:Math.SQRT1_2,mute:false,pulse:0,pulsePhase:0,mixReverb:0,mixEcho:0,mixDistortion:0,mixFilter:1,effects:[],reverb:0,character:.4,echo:0,time:.38,feedback:.5,ping:false,wooze:0,chop:0,chopRate:3,chopPattern:0});
function interpolate(d,x){x=clamp(x,0,d.length-1);const i=Math.floor(x);return d[i]+(d[Math.min(i+1,d.length-1)]-d[i])*(x-i);}
export class Tape {
 constructor(rate){this.rate=rate;this.smoothing=1-Math.exp(-1/(rate*.015));this.data=null;this.p=fresh();this.speed=1;this.pan=0;this.old=null;this.fade=0;this.reference=new Float64Array(32);this.left=0;this.right=0;}
 set(data,p){this.data=data;this.p={...fresh(),...p};this.speed=this.p.speed;this.pan=this.p.pan;this.old=null;this.fade=0;this.pitchNow=this.p.pitch;this.q=this.ratio();this.mix=0;this.resetGrains();}
 change(p){if(!this.data){Object.assign(this.p,p);return;}
  if(p.start!==undefined||p.end!==undefined||p.reverse!==undefined||p.phase!==undefined){this.old={...this.p};this.oldA=this.a;this.oldB=this.b;this.oldW=this.weight();this.oldMix=this.mix;this.fade=1;}
  Object.assign(this.p,p);this.p.start=clamp(this.p.start,0,1-.005/(this.data[0].length/this.rate));this.p.end=clamp(this.p.end,this.p.start+.005/(this.data[0].length/this.rate),1);if(p.start!==undefined||p.end!==undefined||p.reverse!==undefined||p.phase!==undefined)this.resetGrains();
 }
 sample(channel,p,phase=p.phase){const d=this.data[channel],n=d.length;const a=p.start*n,b=p.end*n,len=b-a;
  let q=((phase%len)+len)%len;if(p.reverse)q=len-1-q;q=clamp(q,0,len-1);

  let v=interpolate(d,a+q);const edge=Math.min(this.rate*.001,len*.2), midpoint=(interpolate(d,a)+interpolate(d,b-1))*.5;
  // Bring both sides of the splice to the same value without changing the loop period.
  if(q<edge){const w=.5-.5*Math.cos(Math.PI*q/edge);v=midpoint+(v-midpoint)*w;}
  else if(q>len-1-edge){const w=.5-.5*Math.cos(Math.PI*(len-1-q)/edge);v=midpoint+(v-midpoint)*w;}
  return v;
 }
 // Two overlap-add readers share a correlation-aligned grain scheduler. The
 // musical head advances at SPEED; grain readers advance at pitch ratio only.
 ratio(){return (this.p.preservePitch?1:this.p.speed)*2**((this.p.pitchOn?this.pitchNow:0)/12);}
 resetGrains(){this.hop=Math.round(this.rate*.02);this.age=0;this.a=this.b=this.p.phase;}
 weight(){return .5-.5*Math.cos(Math.PI*this.age/this.hop);}
 align(){
  const nominal=this.p.phase,q=this.q,span=Math.max(1,Math.min(Math.round(this.rate*.010),Math.floor((this.p.end-this.p.start)*this.data[0].length*.5))),stride=Math.max(1,Math.round(this.rate*.0005));
  // Stereo channels stay phase locked. Analyse whichever side has more energy.
  let channel=0,e0=0,e1=0;for(let j=0;j<24;j++){const x=this.a+j*this.hop/24*q;e0+=this.sample(0,this.p,x)**2;e1+=this.sample(1,this.p,x)**2;}if(e1>e0)channel=1;
  if(Math.max(e0,e1)<1e-10)return nominal;
  let best=nominal,score=-Infinity;
  for(let j=0;j<32;j++)this.reference[j]=this.sample(channel,this.p,this.a+j*this.hop/32*q);
  for(let d=-span;d<=span;d+=stride){const x=nominal+d,v=this.compare(x,channel,q)-Math.abs(d)/span*.00001;if(v>score){score=v;best=x;}}
  const coarse=best;for(let d=-stride;d<=stride;d+=Math.max(1,Math.round(stride/6))){const x=coarse+d,v=this.compare(x,channel,q);if(v>score){score=v;best=x;}}
  return best;
 }
 compare(x,channel,q){let cross=0,e=0;for(let j=0;j<32;j++){const v=this.sample(channel,this.p,x+j*this.hop/32*q);cross+=this.reference[j]*v;e+=v*v;}return cross/Math.sqrt(e+1e-12);}
 tick(){if(!this.data){this.left=this.right=0;return;}
  this.speed+=(this.p.speed-this.speed)*this.smoothing;
  this.pan+=(this.p.pan-this.pan)*this.smoothing;
  this.pitchNow=this.p.pitch; // The existing 15 ms ratio smoothing prevents clicks.
  const ratio=this.ratio();this.q+=(ratio-this.q)*this.smoothing;
  const target=Math.abs(ratio-this.p.speed)>1e-7?1:0;
  this.mix+=(target-this.mix)*this.smoothing;
  if(this.age>=this.hop){this.a=this.b;this.b=this.mix>.00001?this.align():this.p.phase;this.age=0;}
  const w=this.weight();let l=this.sample(0,this.p),r=this.sample(1,this.p);
  if(this.mix>.00001){l+=(this.sample(0,this.p,this.a)*(1-w)+this.sample(0,this.p,this.b)*w-l)*this.mix;r+=(this.sample(1,this.p,this.a)*(1-w)+this.sample(1,this.p,this.b)*w-r)*this.mix;}
  if(this.old&&this.fade>0){let ol=this.sample(0,this.old),or=this.sample(1,this.old);if(this.oldMix>.00001){ol+=(this.sample(0,this.old,this.oldA)*(1-this.oldW)+this.sample(0,this.old,this.oldB)*this.oldW-ol)*this.oldMix;or+=(this.sample(1,this.old,this.oldA)*(1-this.oldW)+this.sample(1,this.old,this.oldB)*this.oldW-or)*this.oldMix;}l=l*(1-this.fade)+ol*this.fade;r=r*(1-this.fade)+or*this.fade;this.old.phase+=this.speed;this.oldA+=this.q;this.oldB+=this.q;this.fade=Math.max(0,this.fade-1/(this.rate*.008));}
  const len=(this.p.end-this.p.start)*this.data[0].length;
  this.p.phase=(this.p.phase+this.speed)%len;this.a=(this.a+this.q)%len;this.b=(this.b+this.q)%len;this.age++;
  this.left=l*(this.pan>0?Math.cos(this.pan*Math.PI/2):1);
  this.right=r*(this.pan<0?Math.cos(this.pan*Math.PI/2):1);
 }

}
export function peaks(data,count=360){const out=new Float32Array(count);for(let i=0;i<count;i++){const a=Math.floor(i*data[0].length/count),b=Math.max(a+1,Math.floor((i+1)*data[0].length/count));for(let j=a;j<b;j++)out[i]=Math.max(out[i],Math.abs(data[0][j]||0),Math.abs(data[1][j]||0));}return out;}
export function prepareRecording(raw){
 // Remove microphone DC and set a healthy source level once; retain raw separately.
 const out=raw.slice();let mean=0;for(const x of out)mean+=x;mean/=out.length;let peak=0,energy=0;
 for(let i=0;i<out.length;i++){out[i]-=mean;peak=Math.max(peak,Math.abs(out[i]));energy+=out[i]*out[i];}
 const rms=Math.sqrt(energy/out.length);
 const gain=rms<.0001?1:Math.min(12,.18/rms,.9/Math.max(peak,1e-9));
 for(let i=0;i<out.length;i++)out[i]*=gain;return [out,out.slice()];
}
