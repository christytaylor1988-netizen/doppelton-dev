// RBJ cookbook shelves/peaking EQ, stereo transposed direct form II.
// Coefficients follow smoothed dB gains; unity is an exact bypass.
export class ThreeBandEQ {
 constructor(rate){this.rate=rate;this.gain=new Float64Array(3);this.target=new Float64Array(3);this.c=new Float64Array(15);this.z=new Float64Array(12);this.n=0;this.smooth=1-Math.exp(-16/(rate*.025));this.left=this.right=0;this.active=false;}
 set(low=0,mid=0,high=0){for(let i=0;i<3;i++)this.target[i]=Math.max(-12,Math.min(12,[low,mid,high][i]||0));this.active=this.gain.some(x=>x!==0)||this.target.some(x=>x!==0);}
 coefficients(i,db){const A=10**(db/40),w=2*Math.PI*[180,1000,4000][i]/this.rate,cs=Math.cos(w),sn=Math.sin(w),alpha=sn/2*Math.SQRT2,beta=2*Math.sqrt(A)*alpha;let b0,b1,b2,a0,a1,a2;
 if(i===1){const a=sn/(2*.75);b0=1+a*A;b1=-2*cs;b2=1-a*A;a0=1+a/A;a1=-2*cs;a2=1-a/A;}
 else if(i===0){b0=A*((A+1)-(A-1)*cs+beta);b1=2*A*((A-1)-(A+1)*cs);b2=A*((A+1)-(A-1)*cs-beta);a0=(A+1)+(A-1)*cs+beta;a1=-2*((A-1)+(A+1)*cs);a2=(A+1)+(A-1)*cs-beta;}
 else{b0=A*((A+1)+(A-1)*cs+beta);b1=-2*A*((A-1)+(A+1)*cs);b2=A*((A+1)+(A-1)*cs-beta);a0=(A+1)-(A-1)*cs+beta;a1=2*((A-1)-(A+1)*cs);a2=(A+1)-(A-1)*cs-beta;}
 const k=i*5;this.c[k]=b0/a0;this.c[k+1]=b1/a0;this.c[k+2]=b2/a0;this.c[k+3]=a1/a0;this.c[k+4]=a2/a0;
 }
 tick(l,r){if(!this.active){this.left=l;this.right=r;return;}if(this.n++%16===0){let moving=false;for(let i=0;i<3;i++){this.gain[i]+=(this.target[i]-this.gain[i])*this.smooth;if(Math.abs(this.gain[i])<1e-6&&!this.target[i])this.gain[i]=0;if(this.gain[i]||this.target[i])moving=true;this.coefficients(i,this.gain[i]);}if(!moving){this.active=false;this.z.fill(0);this.left=l;this.right=r;return;}}
 for(let i=0;i<3;i++){const k=i*5,j=i*4,c=this.c,z=this.z,yl=c[k]*l+z[j],yr=c[k]*r+z[j+2];z[j]=c[k+1]*l-c[k+3]*yl+z[j+1];z[j+1]=c[k+2]*l-c[k+4]*yl;z[j+2]=c[k+1]*r-c[k+3]*yr+z[j+3];z[j+3]=c[k+2]*r-c[k+4]*yr;l=yl;r=yr;}this.left=l;this.right=r;
 }
}

// 2x half-band oversampled, antiderivative-antialiased saturation. Tone is in the wet
// path. Stereo-linked energy matching happens before and after the blend;
// no limiter is used for distortion's gain compensation.
export class Distortion {
 constructor(rate){this.rate=rate;this.drive=1;this.tone=.5;this.amount=0;this.targetDrive=1;this.targetTone=.5;this.targetAmount=0;this.dryL=new Float32Array(32);this.dryR=new Float32Array(32);this.dryPos=0;this.latencyMix=0;this.prev=new Float64Array(2);this.up=[new Float64Array(32),new Float64Array(32)];this.down=[new Float64Array(32),new Float64Array(32)];this.fp=new Int32Array(2);this.fir=new Float64Array(31);let total=0;for(let k=0;k<31;k++){const n=k-15;this.fir[k]=(n===0?.5:Math.sin(Math.PI*.5*n)/(Math.PI*n))*(.42-.5*Math.cos(2*Math.PI*k/30)+.08*Math.cos(4*Math.PI*k/30));total+=this.fir[k];}for(let k=0;k<31;k++)this.fir[k]/=total;this.satX=new Float64Array(2);this.satF=new Float64Array(2);this.lp=new Float64Array(4);this.smooth=1-Math.exp(-1/(rate*.025));this.energy=1-Math.exp(-1/(rate*.045));this.inputPower=this.wetPower=this.blendPower=0;this.fastIn=this.fastWet=0;this.fastEnergy=1-Math.exp(-1/(rate*.008));this.compAttack=1-Math.exp(-1/(rate*.0007));this.compRelease=1-Math.exp(-1/(rate*.012));this.comp=1;this.blendComp=1;this.left=this.right=0;this.clock=0;this.toneCoefficient=0;}
 set(drive,tone,amount){this.targetDrive=1+99*Math.max(0,Math.min(1,drive||0))**2;this.targetTone=Math.max(0,Math.min(1,tone??.5));this.targetAmount=Math.max(0,Math.min(1,amount||0));}
 saturate(x,ch){const a=Math.abs(x),f=a+Math.log1p(Math.exp(-2*a))-Math.LN2,d=x-this.satX[ch],y=Math.abs(d)>1e-5?(f-this.satF[ch])/d:Math.tanh((x+this.satX[ch])*.5);this.satX[ch]=x;this.satF[ch]=f;return y;}
 wet(x,ch){let y=0;const u=this.up[ch],d=this.down[ch];for(let phase=0;phase<2;phase++){const p=this.fp[ch];u[p]=phase===0?2*x:0;let v=u[(p-15)&31]*this.fir[15];for(let j=0;j<31;j+=2)v+=u[(p-j)&31]*this.fir[j];d[p]=this.saturate(v*this.drive,ch);if(phase===1){y=d[(p-15)&31]*this.fir[15];for(let j=0;j<31;j+=2)y+=d[(p-j)&31]*this.fir[j];}this.fp[ch]=(p+1)&31;}const j=ch*2;this.lp[j]+=(y-this.lp[j])*this.toneCoefficient;this.lp[j+1]+=(this.lp[j]-this.lp[j+1])*this.toneCoefficient;return this.lp[j+1];}
 tick(l,r){this.drive+=(this.targetDrive-this.drive)*this.smooth;this.tone+=(this.targetTone-this.tone)*this.smooth;this.amount+=(this.targetAmount-this.amount)*this.smooth;if(!this.targetAmount&&this.amount<1e-7){this.amount=0;this.left=l;this.right=r;return;}if(this.clock++%16===0)this.toneCoefficient=1-Math.exp(-2*Math.PI*(500*28**this.tone)/this.rate);
 this.dryL[this.dryPos]=l;this.dryR[this.dryPos]=r;const k=(this.dryPos+32-15)%32,j=(k+1)%32,dl=this.dryL[k]*.75+this.dryL[j]*.25,dr=this.dryR[k]*.75+this.dryR[j]*.25;this.dryPos=(this.dryPos+1)%32;this.latencyMix+=((this.targetAmount>0?1:0)-this.latencyMix)*this.smooth;const wl=this.wet(l,0),wr=this.wet(r,1),p=(dl*dl+dr*dr)*.5;this.inputPower+=(p-this.inputPower)*this.energy;this.wetPower+=((wl*wl+wr*wr)*.5-this.wetPower)*this.energy;
 // The analytic low-signal estimate prevents a gain burst at the first sample.
 this.fastIn+=(p-this.fastIn)*this.fastEnergy;this.fastWet+=((wl*wl+wr*wr)*.5-this.fastWet)*this.fastEnergy;const target=this.wetPower>1e-12?Math.min(4,Math.sqrt(this.inputPower/this.wetPower),(Math.abs(this.targetDrive-this.drive)>.1||Math.abs(this.targetTone-this.tone)>.002)&&this.fastWet>1e-12?Math.sqrt(this.fastIn/this.fastWet):4):1/this.drive;
 this.comp+=(target-this.comp)*(target<this.comp?this.compAttack:this.compRelease);const a=this.amount,bl=dl*(1-a)+wl*this.comp*a,br=dr*(1-a)+wr*this.comp*a;
 this.blendPower+=((bl*bl+br*br)*.5-this.blendPower)*this.energy;const norm=this.blendPower>1e-12?Math.max(.3,Math.min(2,Math.sqrt(this.inputPower/this.blendPower))):1;this.blendComp+=(norm-this.blendComp)*this.smooth;const blendGain=1+(this.blendComp-1)*4*a*(1-a);this.left=l+(bl*blendGain-l)*this.latencyMix;this.right=r+(br*blendGain-r)*this.latencyMix;
 }
}
