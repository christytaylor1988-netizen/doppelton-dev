// Eight-line orthogonal feedback room: no convolution buffers or per-sample allocations.
export class Room {
 constructor(rate){this.rate=rate;this.delays=[.0297,.0371,.0411,.0437,.0531,.0617,.0713,.0797];this.size=Math.ceil(rate*.13);this.lines=this.delays.map(()=>new Float32Array(this.size));this.pos=0;this.low=new Float64Array(8);this.v=new Float64Array(8);this.delay=new Float64Array(8);this.feedback=new Float64Array(8);this.diff=[.0047,.0113,.0061,.0137].map(s=>new Float32Array(Math.round(rate*s)));this.dp=new Int32Array(4);this.amount=.3;this.character=.4;this.targetAmount=.3;this.targetCharacter=.4;this.on=false;this.mix=0;this.left=0;this.right=0;this.configure();}
 set(p){if(p.amount!==undefined)this.targetAmount=Math.max(0,Math.min(1,p.amount));if(p.character!==undefined)this.targetCharacter=Math.max(0,Math.min(1,p.character));if(p.on!==undefined)this.on=p.on;}
 configure(){const c=this.character;this.damp=1-Math.exp(-2*Math.PI*(1400+10000*c*c)/this.rate);this.diffusion=.42+.25*c;for(let j=0;j<8;j++){const seconds=this.delays[j]*(.48+1.02*c);this.delay[j]=seconds*this.rate;this.feedback[j]=Math.pow(.001,seconds/(.55+5.45*c*c));}}
 block(){this.character+=(this.targetCharacter-this.character)*.035;this.configure();}
 allpass(x,j){const a=this.diff[j],p=this.dp[j],y=a[p]-this.diffusion*x;a[p]=x+this.diffusion*y;this.dp[j]=(p+1)%a.length;return y;}
 tick(l,r){this.amount+=(this.targetAmount-this.amount)*.0007;this.mix+=((this.on?1:0)-this.mix)*.0007;
 const il=this.allpass(this.allpass(l,0),1),ir=this.allpass(this.allpass(r,2),3),v=this.v;
 for(let j=0;j<8;j++){let q=this.pos-this.delay[j];if(q<0)q+=this.size;const k=Math.floor(q),f=q-k,a=this.lines[j],x=a[k]+(a[(k+1)%this.size]-a[k])*f;this.low[j]+=this.damp*(x-this.low[j]);v[j]=this.low[j];}
 const wl=(v[0]+v[2]-v[4]+v[6])*.65,wr=(v[1]-v[3]+v[5]+v[7])*.65;
 // Normalised Hadamard matrix conserves energy; every feedback gain stays below 1.
 for(let span=1;span<8;span*=2)for(let base=0;base<8;base+=span*2)for(let k=0;k<span;k++){const a=v[base+k],b=v[base+k+span];v[base+k]=a+b;v[base+k+span]=a-b;}
 for(let j=0;j<8;j++)this.lines[j][this.pos]=v[j]*.3535533905932738*this.feedback[j]+(j%2?ir:il)*(j<4?.24:-.24);
 this.pos=(this.pos+1)%this.size;const wet=this.amount*this.mix,dry=1-.8*wet;this.left=(this.wetOnly?0:l*dry)+wl*wet;this.right=(this.wetOnly?0:r*dry)+wr*wet;
 }
}
// Transparent below the ceiling. Stereo-linked 5 ms lookahead prevents overload,
// including reverb peaks, without boosting or saturating the signal.
export class SafetyLimiter {
 constructor(rate){this.n=Math.ceil(rate*.005);this.l=new Float32Array(this.n);this.r=new Float32Array(this.n);this.p=0;this.gain=1;this.release=1-Math.exp(-1/(rate*.12));this.left=0;this.right=0;this.index=0;this.qv=new Float64Array(this.n+2);this.qi=new Float64Array(this.n+2);this.first=0;this.last=0;}
 tick(l,r){const peak=Math.max(Math.abs(l),Math.abs(r)),q=this.qv.length,idx=this.index++;
 while(this.first!==this.last&&this.qi[this.first]<idx-this.n)this.first=(this.first+1)%q;
 while(this.first!==this.last&&this.qv[(this.last-1+q)%q]<=peak)this.last=(this.last-1+q)%q;
 this.qv[this.last]=peak;this.qi[this.last]=idx;this.last=(this.last+1)%q;
 const maximum=this.qv[this.first],need=maximum>.94?.94/maximum:1;
 this.gain=need<this.gain?need:Math.min(need,this.gain+(1-this.gain)*this.release);
 this.left=this.l[this.p]*this.gain;this.right=this.r[this.p]*this.gain;this.l[this.p]=l;this.r[this.p]=r;this.p=(this.p+1)%this.n;
 }
}
