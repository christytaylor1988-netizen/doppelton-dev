// Display-only automatic gain. No connection to any audio gain or effect value.
export class VisualGain{
 constructor(){this.gain=3;this.last=0;}
 update(left,right,now){let peak=0,energy=0;const n=Math.min(left?.length||0,right?.length||0);for(let i=0;i<n;i++){peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));energy+=left[i]**2+right[i]**2;}const rms=n?Math.sqrt(energy/(n*2)):0;const target=rms>.0005?Math.max(1,Math.min(64,1/Math.max(peak,rms*2.5,.005))):1;const dt=this.last?Math.min(.1,Math.max(0,(now-this.last)/1000)):.04;this.last=now;this.gain+=(target-this.gain)*(1-Math.exp(-dt/(target<this.gain?.09:.55)));return this.gain;}
 point(value){return Math.tanh(value*this.gain*1.2)*.92;}
}
