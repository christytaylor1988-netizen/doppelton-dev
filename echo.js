export class DubEcho{
 constructor(rate){this.rate=rate;this.n=Math.ceil(rate*1.25);this.l=new Float32Array(this.n);this.r=new Float32Array(this.n);this.pos=0;this.time=this.targetTime=.38;this.feedback=this.targetFeedback=.5;this.on=false;this.ping=false;this.mix=0;this.cross=0;this.lowL=this.lowR=this.dcL=this.dcR=0;this.left=this.right=0;this.clock=0;}
 set(p){if(p.time!==undefined)this.targetTime=Math.max(.04,Math.min(1.2,p.time));if(p.feedback!==undefined)this.targetFeedback=Math.max(0,Math.min(.97,p.feedback));if(p.on!==undefined)this.on=p.on;if(p.ping!==undefined)this.ping=p.ping;}
 tick(l,r){this.time+=(this.targetTime-this.time)*.0001;this.feedback+=(this.targetFeedback-this.feedback)*.001;this.mix+=((this.on?1:0)-this.mix)*.001;this.cross+=((this.ping?1:0)-this.cross)*.001;
 const wobble=Math.sin(this.clock++/this.rate*2*Math.PI*.37)*.0003;let q=this.pos-(this.time+wobble)*this.rate;if(q<0)q+=this.n;const k=q|0,f=q-k,next=(k+1)%this.n;let a=this.l[k]+(this.l[next]-this.l[k])*f,b=this.r[k]+(this.r[next]-this.r[k])*f;
 this.lowL+=(a-this.lowL)*.23;this.lowR+=(b-this.lowR)*.23;this.dcL+=(this.lowL-this.dcL)*.0004;this.dcR+=(this.lowR-this.dcR)*.0004;a=this.lowL-this.dcL;b=this.lowR-this.dcR;
 this.l[this.pos]=Math.tanh((l*(1-this.cross)+ (l+r)*.5*this.cross)*this.mix+(a*(1-this.cross)+b*this.cross)*this.feedback);
 this.r[this.pos]=Math.tanh(r*(1-this.cross)*this.mix+(b*(1-this.cross)+a*this.cross)*this.feedback);
 this.pos=(this.pos+1)%this.n;this.left=a*this.mix;this.right=b*this.mix;
 }
}
