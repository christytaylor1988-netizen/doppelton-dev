// Eight-line orthogonal feedback room: no convolution buffers or per-sample allocations.
class AcousticSpace {
 constructor(rate,kind){this.rate=rate;this.kind=kind;this.delays=[.0297,.0371,.0411,.0437,.0531,.0617,.0713,.0797];this.size=Math.ceil(rate*.19);this.lines=this.delays.map(()=>new Float32Array(this.size));this.pos=0;this.low=new Float64Array(8);this.v=new Float64Array(8);this.delay=new Float64Array(8);this.feedback=new Float64Array(8);this.diff=[.0047,.0113,.0061,.0137].map(s=>new Float32Array(Math.round(rate*s)));this.dp=new Int32Array(4);this.amount=.3;this.character=.4;this.targetAmount=.3;this.targetCharacter=.4;this.on=false;this.mix=0;this.left=0;this.right=0;this.early=new Float32Array(Math.ceil(rate*.08));this.ep=0;this.mod=0;this.configure();}
 set(p){if(p.amount!==undefined)this.targetAmount=Math.max(0,Math.min(1,p.amount));if(p.character!==undefined)this.targetCharacter=Math.max(0,Math.min(1,p.character));if(p.on!==undefined)this.on=p.on;}
 configure(){const c=this.character,h=this.kind==='hall';this.damp=1-Math.exp(-2*Math.PI*((h?2500:1700)+(h?8500:6500)*c*c)/this.rate);this.diffusion=h?.68+.08*c:.42+.14*c;for(let j=0;j<8;j++){const seconds=this.delays[j]*(h?1.05+.75*c:.32+.5*c);this.delay[j]=seconds*this.rate+(h?Math.sin(this.mod+j*.83)*this.rate*.0003:0);this.feedback[j]=Math.pow(.001,seconds/(h?1.7+5.8*c*c:.23+1.35*c*c));}}
 block(){this.mod+=128/this.rate*.73;this.character+=(this.targetCharacter-this.character)*.035;this.configure();}
 tap(s){return this.early[(this.ep-Math.round(s*this.rate)+this.early.length)%this.early.length];}
 allpass(x,j){const a=this.diff[j],p=this.dp[j],y=a[p]-this.diffusion*x;a[p]=x+this.diffusion*y;this.dp[j]=(p+1)%a.length;return y;}
 tick(l,r){this.amount+=(this.targetAmount-this.amount)*.0007;this.mix+=((this.on?1:0)-this.mix)*.0007;
 const mono=(l+r)*.5;this.early[this.ep]=mono;let earlyL=0,earlyR=0;if(this.kind==='hall'){l=this.tap(.023);r=this.tap(.031);}else{earlyL=.27*this.tap(.009)+.19*this.tap(.023)+.13*this.tap(.041);earlyR=.25*this.tap(.013)+.17*this.tap(.029)+.11*this.tap(.047);}this.ep=(this.ep+1)%this.early.length;
 const il=this.allpass(this.allpass(l,0),1),ir=this.allpass(this.allpass(r,2),3),v=this.v;
 for(let j=0;j<8;j++){let q=this.pos-this.delay[j];if(q<0)q+=this.size;const k=Math.floor(q),f=q-k,a=this.lines[j],x=a[k]+(a[(k+1)%this.size]-a[k])*f;this.low[j]+=this.damp*(x-this.low[j]);v[j]=this.low[j];}
 const level=this.kind==='hall'?.53:.7,wl=(v[0]+v[2]-v[4]+v[6])*level+earlyL,wr=(v[1]-v[3]+v[5]+v[7])*level+earlyR;
 // Normalised Hadamard matrix conserves energy; every feedback gain stays below 1.
 for(let span=1;span<8;span*=2)for(let base=0;base<8;base+=span*2)for(let k=0;k<span;k++){const a=v[base+k],b=v[base+k+span];v[base+k]=a+b;v[base+k+span]=a-b;}
 for(let j=0;j<8;j++)this.lines[j][this.pos]=v[j]*.3535533905932738*this.feedback[j]+(j%2?ir:il)*(j<4?.24:-.24);
 this.pos=(this.pos+1)%this.size;const wet=this.amount*this.mix,dry=1-.8*wet;this.left=(this.wetOnly?0:l*dry)+wl*wet;this.right=(this.wetOnly?0:r*dry)+wr*wet;
 }
}

// Two dispersive spring waveguides: cascaded allpasses create frequency-dependent
// propagation and resonant echoes, unlike the orthogonal acoustic-room network.
class SpringSpace {
 constructor(rate){this.rate=rate;this.lines=[new Float32Array(Math.round(rate*.047)),new Float32Array(Math.round(rate*.061))];this.pos=new Int32Array(2);this.ap=new Float64Array(24);this.low=new Float64Array(2);this.dc=new Float64Array(2);this.character=this.targetCharacter=.4;this.left=this.right=0;this.block();}
 set(p){this.targetCharacter=p.character;}
 block(){this.character+=(this.targetCharacter-this.character)*.035;const c=this.character;this.damp=1-Math.exp(-2*Math.PI*(2200+5500*c*c)/this.rate);this.highpass=1-Math.exp(-2*Math.PI*140/this.rate);this.decay=.75+3.6*c*c;this.feedback0=Math.pow(.001,this.lines[0].length/this.rate/this.decay);this.feedback1=Math.pow(.001,this.lines[1].length/this.rate/this.decay);}
 tick(l,r){for(let ch=0;ch<2;ch++){const line=this.lines[ch],p=this.pos[ch];let y=line[p];for(let j=0;j<12;j++){const k=ch*12+j,a=.62+.021*j,v=this.ap[k]-a*y;this.ap[k]=y+a*v;y=v;}this.low[ch]+=(y-this.low[ch])*this.damp;this.dc[ch]+=(this.low[ch]-this.dc[ch])*this.highpass;const wet=this.low[ch]-this.dc[ch],input=ch?r*.8+l*.2:l*.8+r*.2;line[p]=input*.38+wet*(ch?this.feedback1:this.feedback0);this.pos[ch]=(p+1)%line.length;if(ch)this.right=wet*1.1;else this.left=wet*1.1;}}
}
export class Reverb {
 constructor(rate){this.rate=rate;this.spaces=[new AcousticSpace(rate,'room'),new AcousticSpace(rate,'hall'),new SpringSpace(rate)];for(const s of this.spaces.slice(0,2)){s.wetOnly=true;s.on=true;s.mix=1;s.amount=s.targetAmount=1;}this.input=new Float64Array(3);this.tail=new Int32Array(3);this.tailFrames=Int32Array.from([3,12,7],s=>Math.round(s*rate));this.selected=0;this.on=false;this.mix=0;this.outputMix=0;this.outputSmooth=1-Math.exp(-1/(rate*.02));this.left=this.right=0;this.smooth=1-Math.exp(-1/(rate*.06));}
 set(p){const index=['room','hall','spring'].indexOf(p.type);this.selected=index<0?0:index;this.on=!!p.on;for(const s of this.spaces)s.set({character:p.character,on:true,amount:1});}
 block(){for(let i=0;i<3;i++)if(this.tail[i]>0||(this.on&&i===this.selected))this.spaces[i].block();this.mix=this.tail.some(n=>n>0)||this.on?1:0;}
 tick(l,r){this.outputMix+=((this.on?1:0)-this.outputMix)*this.outputSmooth;if(!this.on&&this.outputMix<1e-7){this.outputMix=0;this.mix=0;this.input.fill(0);this.tail.fill(0);for(const s of this.spaces){for(const b of s.lines)b.fill(0);if(s.diff)for(const b of s.diff)b.fill(0);s.ap?.fill(0);s.low.fill(0);s.dc?.fill(0);s.early?.fill(0);}this.left=this.right=0;return;}let left=0,right=0;for(let i=0;i<3;i++){const target=this.on&&i===this.selected?1:0;this.input[i]+=(target-this.input[i])*this.smooth;if(!target&&this.input[i]<1e-7)this.input[i]=0;if(this.input[i])this.tail[i]=this.tailFrames[i];if(this.tail[i]>0){const s=this.spaces[i];s.tick(l*this.input[i],r*this.input[i]);left+=s.left;right+=s.right;this.tail[i]--;}}this.left=left*this.outputMix;this.right=right*this.outputMix;}
}
