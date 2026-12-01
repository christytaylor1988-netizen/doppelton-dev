// One free-running musical phase per source, advanced by that reader's actual
// smoothed speed / selected sample length. No shared tempo or timer.
export const PULSE_DIVISIONS=[0,1,2,3,4,6,8,12,16,24,32];
export const pulseLabel=n=>n?'1/'+n:'OFF';
export class LoopPulse {
 constructor(rate){this.rate=rate;this.phase=0;this.selected=0;this.weights=new Float64Array(PULSE_DIVISIONS.length);this.weights[0]=1;this.smooth=1-Math.exp(-1/(rate*.012));this.transition=0;this.held=1;this.gain=1;}
 set(n){const index=PULSE_DIVISIONS.indexOf(n);this.selected=index<0?0:index;}
 reset(phase=0){this.held=this.gain;this.transition=1;this.phase=((phase%1)+1)%1;}
 tick(increment,depth,shape=0){let dip=0;for(let i=0;i<this.weights.length;i++){let w=this.weights[i];w+=((i===this.selected?1:0)-w)*this.smooth;if(w<1e-7)w=0;this.weights[i]=w;if(i&&w){const n=PULSE_DIVISIONS[i],phase=(n*this.phase)%1,soft=.5-.5*Math.cos(2*Math.PI*phase);let modulation=soft;if(shape>0){const hz=increment*n*this.rate,edge=Math.min(.2,Math.max(1e-5,hz*.0008)),distance=Math.min(phase,1-phase),x=Math.max(0,Math.min(1,(distance-.25)/edge+.5)),hard=.5-.5*Math.cos(Math.PI*x),blend=shape*Math.min(1,this.rate/(64*Math.max(1,hz)));modulation=soft+(hard-soft)*blend;}dip+=w*modulation;}}const target=1-depth*dip;this.gain=target+(this.held-target)*this.transition;this.transition*=1-this.smooth;if(this.transition<1e-7)this.transition=0;this.phase=(this.phase+increment)%1;return this.gain;}
}
