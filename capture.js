// Ambient-relative onset detector; a bounded pre-roll contains post-GO audio only.
// Calibration runs while the microphone preparation screen is open, before beeps.
export class SoundCapture {
 constructor(rate){this.rate=rate;this.ring=new Float32Array(Math.round(rate*.06));this.noise=0;this.noiseN=0;this.calibrate();}
 calibrate(){this.noise=0;this.noiseN=0;this.power=0;this.armed=false;}
 observe(x){const p=x*x;this.power+=(p-this.power)*(1-Math.exp(-1/(this.rate*.02)));this.noise+=(this.power-this.noise)/(Math.min(++this.noiseN,this.rate*.5));}
 arm(){this.armed=true;this.ring.fill(0);this.pos=0;this.filled=0;this.power=0;this.hot=0;this.floor=Math.max(.000004,this.noise);}
 tick(x){this.ring[this.pos]=x;this.pos=(this.pos+1)%this.ring.length;this.filled=Math.min(this.ring.length,this.filled+1);this.power+=(x*x-this.power)*(1-Math.exp(-1/(this.rate*.002)));const threshold=Math.max(.000009,this.floor*6.25);this.hot=this.power>threshold?this.hot+1:Math.max(0,this.hot-2);if(this.power<threshold*.5)this.floor+=(this.power-this.floor)/(this.rate*4);return this.hot>=this.rate*.003;}
 copy(l,r){const n=this.filled,start=(this.pos-n+this.ring.length)%this.ring.length;for(let i=0;i<n;i++)l[i]=r[i]=this.ring[(start+i)%this.ring.length];return n;}
}
