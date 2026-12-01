import {Distortion,ThreeBandEQ} from './tone.js';
// Only the nonlinear tone stage needs a processor per musician. Reverb and echo
// use the existing stereo pair returns: two rooms and delays, not four more.
export class PerformanceTone {
 constructor(rate){this.eq=new ThreeBandEQ(rate);this.distortion=new Distortion(rate);this.reverb=this.echo=0;this.reverbTarget=this.echoTarget=0;this.smooth=1-Math.exp(-1/(rate*.02));this.left=this.right=0;}
 set(channel,bank){const has=k=>bank.effects.includes(k),q=channel.mixFilter??1;this.eq.set(has('eq')?bank.eqLow*q:0,has('eq')?bank.eqMid*q:0,has('eq')?bank.eqHigh*q:0);this.distortion.set(bank.drive,bank.tone,has('distortion')?(channel.mixDistortion??bank.distortion):0);this.reverbTarget=has('reverb')?(channel.mixReverb??bank.reverb):0;this.echoTarget=has('echo')?(channel.mixEcho??bank.echo):0;}
 tick(l,r){if(this.eq.active){this.eq.tick(l,r);l=this.eq.left;r=this.eq.right;}if(this.distortion.targetAmount||this.distortion.amount){this.distortion.tick(l,r);l=this.distortion.left;r=this.distortion.right;}this.reverb+=(this.reverbTarget-this.reverb)*this.smooth;this.echo+=(this.echoTarget-this.echo)*this.smooth;if(!this.reverbTarget&&this.reverb<1e-7)this.reverb=0;if(!this.echoTarget&&this.echo<1e-7)this.echo=0;this.left=l;this.right=r;}
}
