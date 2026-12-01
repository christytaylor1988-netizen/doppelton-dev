import {Tape,fresh} from './dsp.js';
import {Reverb} from './reverb.js';
import {ThreeBandEQ,Distortion} from './tone.js';
import {DubEcho} from './echo.js';
export const FX_NAMES={pitch:'PITCH',echo:'ECHO',reverb:'REVERB',wooze:'WOOZE',eq:'EQ',chopper:'THE CHOPPER',distortion:'DISTORTION'};
export const fxDefaults=()=>({effects:[],pitch:0,echo:0,time:.38,feedback:.5,ping:false,reverb:0,character:.4,wooze:0,eqLow:0,eqMid:0,eqHigh:0,chop:0,chopRate:3,chopPattern:0,drive:0,tone:.5,distortion:0,reverbType:'room'});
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
 constructor(rate,master=false,externalSends=false){this.externalSends=externalSends;this.sends=new Float64Array(4);this.rate=rate;this.master=master;this.p=fxDefaults();this.room=new Reverb(rate);this.eq=new ThreeBandEQ(rate);this.distortion=new Distortion(rate);this.echo=new DubEcho(rate);this.pitch=master?new StreamPitch(rate):null;this.rev=this.echoAmount=this.wooze=this.chop=0;this.warmCoeff=1-Math.exp(-2*Math.PI*7200/rate);this.wooPhase=0;this.wooSlow=0;this.wooFlutter=0;this.pitchTarget=0;this.clock=0;this.chopPhase=0;this.chopGain=1;this.chopRate=3;this.pattern=0;this.oldPattern=0;this.patternFade=1;this.n=Math.ceil(rate*.065);this.wl=new Float32Array(this.n);this.wr=new Float32Array(this.n);this.wp=0;this.warmL=this.warmR=0;this.left=this.right=0;this.smooth=1-Math.exp(-1/(rate*.02));this.gateSmooth=1-Math.exp(-1/(rate*.003));this.attack=1-Math.exp(-1/(rate*.008));this.release=1-Math.exp(-1/(rate*.16));this.active=false;}
 set(p){Object.assign(this.p,p);const has=k=>this.p.effects.includes(k);this.targetReverb=has('reverb')?this.p.reverb:0;this.targetEcho=has('echo')?this.p.echo:0;this.targetWooze=has('wooze')?this.p.wooze:0;this.eq.set(!this.externalSends&&has('eq')?this.p.eqLow:0,!this.externalSends&&has('eq')?this.p.eqMid:0,!this.externalSends&&has('eq')?this.p.eqHigh:0);this.targetChop=has('chopper')?this.p.chop:0;this.distortion.set(this.p.drive,this.p.tone,!this.externalSends&&has('distortion')?this.p.distortion:0);const pitchTarget=has('pitch')?this.p.pitch:0;if(this.master&&pitchTarget&&!this.pitchTarget&&!this.pitch.wet)this.pitch.reset();this.pitchTarget=pitchTarget;this.room.set({on:this.targetReverb>0,character:this.p.character,type:this.p.reverbType});this.echo.set({on:this.targetEcho>0,time:this.p.time,feedback:this.p.feedback,ping:this.p.ping});if(this.pattern!==this.p.chopPattern){this.oldPattern=this.pattern;this.pattern=this.p.chopPattern;this.patternFade=0;}this.active=true;}
 block(){this.room.block();if(!this.echo.on&&this.echo.mix>0&&this.echo.mix<1e-7){this.echo.mix=0;this.echo.l.fill(0);this.echo.r.fill(0);this.echo.lowL=this.echo.lowR=this.echo.dcL=this.echo.dcR=this.echo.left=this.echo.right=0;}this.active=!!(this.targetReverb||this.targetEcho||this.targetWooze||this.targetChop||this.distortion.targetAmount||this.eq.active||this.pitchTarget||this.rev||this.echoAmount||this.wooze||this.chop||this.distortion.amount||this.pitch?.wet||this.room.mix||this.echo.mix);}
 smoothValue(key,target){this[key]+=(target-this[key])*this.smooth;if(!target&&this[key]<1e-7)this[key]=0;}
 delay(a,d){let q=this.wp-d;if(q<0)q+=this.n;const k=q|0,f=q-k;return a[k]+(a[(k+1)%this.n]-a[k])*f;}
 tick(l,r){if(!this.active){this.left=l;this.right=r;return;}
 this.smoothValue('rev',this.targetReverb||0);this.smoothValue('echoAmount',this.targetEcho||0);this.smoothValue('wooze',this.targetWooze||0);this.smoothValue('chop',this.targetChop||0);
 if(this.master&&(this.pitchTarget||this.pitch.wet)){this.pitch.tick(l,r,this.pitchTarget);l=this.pitch.left;r=this.pitch.right;}
 // MIDIum-inspired two-rate stereo chorus: slow drift under a gentle faster motion.
 // High settings move towards wet tape vibrato; no amplitude LFO is applied.
 if(this.wooze>0){const a=this.wooze;this.wl[this.wp]=l;this.wr[this.wp]=r;this.wooPhase+=2*Math.PI*(.23+.28*a*a)/this.rate;this.wooSlow+=2*Math.PI*.043/this.rate;this.wooFlutter+=2*Math.PI*4.1/this.rate;const depth=.001+ .011*a*a,slow=.0025*a,flutter=.00008*a*a,dl=this.rate*(.024+depth*Math.sin(this.wooPhase)+slow*Math.sin(this.wooSlow)+flutter*Math.sin(this.wooFlutter)),dr=this.rate*(.025+depth*Math.sin(this.wooPhase*1.067+1.1)+slow*Math.sin(this.wooSlow*1.21+.8)+flutter*Math.sin(this.wooFlutter*1.03));this.warmL+=(this.delay(this.wl,dl)-this.warmL)*this.warmCoeff;this.warmR+=(this.delay(this.wr,dr)-this.warmR)*this.warmCoeff;const wet=.55*a+.4*a*a,dry=1-.42*a-.53*a*a,norm=1/Math.sqrt(dry*dry+wet*wet);l=(l*dry+this.warmL*wet)*norm;r=(r*dry+this.warmR*wet)*norm;this.wp=(this.wp+1)%this.n;}
 if(this.eq.active){this.eq.tick(l,r);l=this.eq.left;r=this.eq.right;}
 if(this.chop>0){this.chopRate+=(this.p.chopRate-this.chopRate)*this.smooth;this.chopPhase=(this.chopPhase+this.chopRate*2/this.rate)%16;const step=this.chopPhase|0;this.patternFade=Math.min(1,this.patternFade+1/(this.rate*.02));const tremolo=.5+.5*Math.cos(Math.PI*this.chopPhase),target=(this.oldPattern===0?tremolo:PATTERNS[this.oldPattern][step])*(1-this.patternFade)+(this.pattern===0?tremolo:PATTERNS[this.pattern][step])*this.patternFade;this.chopGain+=(target-this.chopGain)*this.gateSmooth;const gain=1-this.chop*(1-this.chopGain);l*=gain;r*=gain;}
 if(this.distortion.targetAmount||this.distortion.amount){this.distortion.tick(l,r);l=this.distortion.left;r=this.distortion.right;}
 // Echo and the selected reverb remain parallel wet returns, with a unity dry path.
 const dryL=l,dryR=r;if(this.room.on||this.room.mix>0){this.room.tick(this.room.on?(this.externalSends?this.sends[0]:dryL*this.rev):0,this.room.on?(this.externalSends?this.sends[1]:dryR*this.rev):0);l+=this.room.left;r+=this.room.right;}if(this.echo.on||this.echo.mix>0){this.echo.tick(this.externalSends?this.sends[2]:dryL*this.echoAmount,this.externalSends?this.sends[3]:dryR*this.echoAmount);l+=this.echo.left;r+=this.echo.right;}
 this.clock++;this.left=l;this.right=r;
 }
}
