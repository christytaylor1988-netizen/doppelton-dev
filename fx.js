import {Tape,fresh} from './dsp.js';
import {Room} from './room.js';
import {DubEcho} from './echo.js';
export const FX_NAMES={pitch:'PITCH',echo:'ECHO',reverb:'REVERB',wooze:'WOOZE',filter:'ENVELOPE FILTER',chopper:'THE CHOPPER'};
export const fxDefaults=()=>({effects:[],pitch:0,echo:0,time:.38,feedback:.5,ping:false,reverb:0,character:.4,wooze:0,filter:0,chop:0,chopRate:3,chopPattern:0});
export const pitchFrom=x=>12*(2*x-1)**3;
export const pitchTo=x=>(1+Math.cbrt(x/12))/2;
const PATTERNS=[
 [1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0],
 [1,1,0,1,0,0,1,0,1,0,0,1,1,0,1,0],
 [1,0,.8,0,1,1,1,0,.65,0,1,0,0,0,1,1],
 [1,.85,.55,.2,0,.35,.8,1,.75,.25,0,.2,.55,.9,1,.4]
];
// Reuse the existing correlation-aligned Tape readers on a live stereo ring.
// The master needs 100 ms of input history; channel pitch stays on its source.
class LiveTape extends Tape{
 sample(channel,p,phase=p.phase){const d=this.data[channel],q=((phase%d.length)+d.length)%d.length,k=Math.floor(q),f=q-k;return d[k]+(d[(k+1)%d.length]-d[k])*f;}
}
export class StreamPitch{
 constructor(rate){this.rate=rate;this.size=Math.ceil(rate*.3);this.l=new Float32Array(this.size);this.r=new Float32Array(this.size);this.tape=new LiveTape(rate);this.smooth=1-Math.exp(-1/(rate*.02));this.reset();}
 reset(){this.l.fill(0);this.r.fill(0);this.pos=0;this.filled=0;this.wet=0;this.left=this.right=0;this.tape.set([this.l,this.r],{...fresh(),pitchOn:true,phase:this.size-Math.round(this.rate*.1)});}
 tick(l,r,semitones){this.l[this.pos]=l;this.r[this.pos]=r;this.pos=(this.pos+1)%this.size;this.filled++;this.tape.p.pitch=semitones;this.tape.tick();this.wet+=((Math.abs(semitones)>.00001&&this.filled>this.rate*.12?1:0)-this.wet)*this.smooth;if(this.wet<1e-7&&Math.abs(semitones)<.00001)this.wet=0;this.left=l+(this.tape.left-l)*this.wet;this.right=r+(this.tape.right-r)*this.wet;}
}
export class ChannelFX{
 constructor(rate,master=false){this.rate=rate;this.master=master;this.p=fxDefaults();this.room=new Room(rate);this.room.wetOnly=true;this.room.amount=this.room.targetAmount=1;this.echo=new DubEcho(rate);this.pitch=master?new StreamPitch(rate):null;this.rev=this.echoAmount=this.wooze=this.filter=this.chop=0;this.pitchTarget=0;this.clock=0;this.chopPhase=0;this.chopGain=1;this.chopRate=3;this.pattern=0;this.oldPattern=0;this.patternFade=1;this.env=0;this.reference=0;this.filterHz=340;this.filterAttack=1-Math.exp(-1/(rate*.006));this.filterRelease=1-Math.exp(-1/(rate*.09));this.referenceAttack=1-Math.exp(-1/(rate*.18));this.referenceRelease=1-Math.exp(-1/(rate*.6));this.cutoffSmooth=1-Math.exp(-16/(rate*.012));this.ic1=new Float64Array(2);this.ic2=new Float64Array(2);this.g=.1;this.a1=1;this.a2=this.a3=0;this.n=Math.ceil(rate*.025);this.wl=new Float32Array(this.n);this.wr=new Float32Array(this.n);this.wp=0;this.warmL=this.warmR=0;this.left=this.right=0;this.smooth=1-Math.exp(-1/(rate*.02));this.gateSmooth=1-Math.exp(-1/(rate*.003));this.attack=1-Math.exp(-1/(rate*.008));this.release=1-Math.exp(-1/(rate*.16));this.active=false;}
 set(p){Object.assign(this.p,p);const has=k=>this.p.effects.includes(k);this.targetReverb=has('reverb')?this.p.reverb:0;this.targetEcho=has('echo')?this.p.echo:0;this.targetWooze=has('wooze')?this.p.wooze:0;this.targetFilter=has('filter')?this.p.filter:0;this.targetChop=has('chopper')?this.p.chop:0;const pitchTarget=has('pitch')?this.p.pitch:0;if(this.master&&pitchTarget&&!this.pitchTarget&&!this.pitch.wet)this.pitch.reset();this.pitchTarget=pitchTarget;this.room.set({on:this.targetReverb>0,character:this.p.character,amount:1});this.echo.set({on:this.targetEcho>0,time:this.p.time,feedback:this.p.feedback,ping:this.p.ping});if(this.pattern!==this.p.chopPattern){this.oldPattern=this.pattern;this.pattern=this.p.chopPattern;this.patternFade=0;}this.active=true;}
 block(){if(this.room.on||this.room.mix>0){this.room.block();if(!this.room.on&&this.room.mix<1e-7){this.room.mix=0;for(const b of this.room.lines)b.fill(0);for(const b of this.room.diff)b.fill(0);this.room.low.fill(0);this.room.left=this.room.right=0;}}if(!this.echo.on&&this.echo.mix>0&&this.echo.mix<1e-7){this.echo.mix=0;this.echo.l.fill(0);this.echo.r.fill(0);this.echo.lowL=this.echo.lowR=this.echo.dcL=this.echo.dcR=this.echo.left=this.echo.right=0;}this.active=!!(this.targetReverb||this.targetEcho||this.targetWooze||this.targetFilter||this.targetChop||this.pitchTarget||this.rev||this.echoAmount||this.wooze||this.filter||this.chop||this.pitch?.wet||this.room.mix||this.echo.mix);}
 smoothValue(key,target){this[key]+=(target-this[key])*this.smooth;if(!target&&this[key]<1e-7)this[key]=0;}
 delay(a,d){let q=this.wp-d;if(q<0)q+=this.n;const k=q|0,f=q-k;return a[k]+(a[(k+1)%this.n]-a[k])*f;}
 tick(l,r){if(!this.active){this.left=l;this.right=r;return;}
 this.smoothValue('rev',this.targetReverb||0);this.smoothValue('echoAmount',this.targetEcho||0);this.smoothValue('wooze',this.targetWooze||0);this.smoothValue('filter',this.targetFilter||0);this.smoothValue('chop',this.targetChop||0);
 if(this.master&&(this.pitchTarget||this.pitch.wet)){this.pitch.tick(l,r,this.pitchTarget);l=this.pitch.left;r=this.pitch.right;}
 if(this.wooze>0){this.wl[this.wp]=l;this.wr[this.wp]=r;const t=this.clock/this.rate,drift=Math.sin(t*1.27)+.32*Math.sin(t*.413)+.09*Math.sin(t*13.7),d=this.rate*(.008+.0014*drift*this.wooze);const a=this.delay(this.wl,d),b=this.delay(this.wr,d);this.warmL+=(a-this.warmL)*.5;this.warmR+=(b-this.warmR)*.5;l+=(this.warmL-l)*this.wooze;r+=(this.warmR-r)*this.wooze;this.wp=(this.wp+1)%this.n;}
 // A fast envelope relative to the recent source level opens the filter on
 // attacks, then closes it into the low mids. Absolute level no longer pins
 // the cutoff near 7.5 kHz. Stereo shares one detector; Q remains modest.
 if(this.filter>0){const amp=Math.max(Math.abs(l),Math.abs(r));this.env+=(amp-this.env)*(amp>this.env?this.filterAttack:this.filterRelease);this.reference+=(amp-this.reference)*(amp>this.reference?this.referenceAttack:this.referenceRelease);if(this.clock%16===0){const motion=Math.max(0,Math.min(1,(this.env/Math.max(.0005,this.reference)-.55)/1.8)),target=Math.min(this.rate*.35,140*(5200/140)**motion);this.filterHz+=(target-this.filterHz)*this.cutoffSmooth;this.g=Math.tan(Math.PI*this.filterHz/this.rate);this.a1=1/(1+this.g*(this.g+1.2));this.a2=this.g*this.a1;this.a3=this.g*this.a2;}const vl=l-this.ic2[0],vr=r-this.ic2[1],b1=this.a1*this.ic1[0]+this.a2*vl,b2=this.a1*this.ic1[1]+this.a2*vr,lo1=this.ic2[0]+this.a2*this.ic1[0]+this.a3*vl,lo2=this.ic2[1]+this.a2*this.ic1[1]+this.a3*vr;this.ic1[0]=2*b1-this.ic1[0];this.ic1[1]=2*b2-this.ic1[1];this.ic2[0]=2*lo1-this.ic2[0];this.ic2[1]=2*lo2-this.ic2[1];l+=(lo1-l)*this.filter;r+=(lo2-r)*this.filter;}
 if(this.chop>0){this.chopRate+=(this.p.chopRate-this.chopRate)*this.smooth;this.chopPhase=(this.chopPhase+this.chopRate*2/this.rate)%16;const step=this.chopPhase|0;this.patternFade=Math.min(1,this.patternFade+1/(this.rate*.02));const target=PATTERNS[this.oldPattern][step]*(1-this.patternFade)+PATTERNS[this.pattern][step]*this.patternFade;this.chopGain+=(target-this.chopGain)*this.gateSmooth;const gain=1-this.chop*(1-this.chopGain);l*=gain;r*=gain;}
 // Existing echo and room remain parallel wet returns, with a unity dry path.
 const dryL=l,dryR=r;if(this.room.on||this.room.mix>0){this.room.tick(this.room.on?dryL*this.rev:0,this.room.on?dryR*this.rev:0);l+=this.room.left;r+=this.room.right;}if(this.echo.on||this.echo.mix>0){this.echo.tick(dryL*this.echoAmount,dryR*this.echoAmount);l+=this.echo.left;r+=this.echo.right;}
 this.clock++;this.left=l;this.right=r;
 }
}
