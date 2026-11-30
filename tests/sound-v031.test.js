import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ThreeBandEQ,Distortion} from '../tone.js';
import {Reverb} from '../reverb.js';
import {CATALOG} from '../samples.js';
import {resampleSource} from '../storage.js';
const rate=48000,report={eq:[],distortion:[],reverb:[]};
for(const band of [0,1,2])for(const db of [-12,0,12]){const eq=new ThreeBandEQ(rate),g=[0,0,0];g[band]=db;eq.set(...g);let a=0,b=0;const freq=[35,1000,16000][band];for(let i=0;i<rate;i++){const x=.1*Math.sin(2*Math.PI*freq*i/rate);eq.tick(x,-x);assert.ok(Math.abs(eq.left+eq.right)<1e-10);if(i>rate/2){a+=x*x;b+=eq.left**2;}}const measured=10*Math.log10(b/a);assert.ok(Math.abs(measured-db)<.1,`EQ ${band} ${db}: ${measured}`);report.eq.push({band,freq,target:db,measured});eq.set(0,0,0);for(let i=0;i<rate;i++)eq.tick(.12,-.2);assert.deepEqual([eq.left,eq.right],[.12,-.2]);}
console.log('PASS EQ ±12dB response at 35 Hz / 1 kHz / 16 kHz, stereo symmetry and exact neutral bypass');
const data=name=>{const s=CATALOG.find(x=>x.name===name),b=Buffer.from(s.pcm,'base64'),v=Float32Array.from({length:b.length/2},(_,i)=>b.readInt16LE(i*2)/32768);return resampleSource({rate:s.rate,data:[v,v]},rate)[0];};
for(const name of ['YES','PIANO','FOOTSTEPS','SOUL JAZZ CHORD'])for(const drive of [0,.5,1])for(const tone of [0,.5,1])for(const amount of [.5,1]){const a=data(name),d=new Distortion(rate);d.set(drive,tone,amount);let input=0,output=0,peak=0,diff=0;for(let i=0;i<rate*4;i++){const x=a[i%a.length];d.tick(x,x*.8);assert.ok(Number.isFinite(d.left));if(i>rate){input+=x*x;output+=d.left**2;diff+=(d.left-x)**2;peak=Math.max(peak,Math.abs(d.left));}}const db=10*Math.log10(output/input);report.distortion.push({name,drive,tone,amount,db,peak,relativeChange:Math.sqrt(diff/input)});}
const levels=report.distortion.map(x=>x.db);for(const x of report.distortion){assert.ok(Math.abs(x.db)<2.5,JSON.stringify(x));assert.ok(x.peak<1.02,JSON.stringify(x));if(x.drive===1&&x.amount===1)assert.ok(x.relativeChange>.35);}
console.log('DISTORTION levels',Math.min(...levels),Math.max(...levels),'peak',Math.max(...report.distortion.map(x=>x.peak)));
for(const type of ['room','hall','spring']){const r=new Reverb(rate);r.set({on:true,type,character:.7});let energy=0,early=0,late=0,peak=0,weighted=0;const ir=[];for(let i=0;i<rate*7;i++){if(i%128===0)r.block();r.tick(i===rate/2?.5:0,0);const p=r.left*r.left+r.right*r.right;if(i>=rate/2){const t=(i-rate/2)/rate;energy+=p;weighted+=p*t;if(t<.1)early+=p;if(t>1)late+=p;peak=Math.max(peak,Math.abs(r.left),Math.abs(r.right));if(i<rate*1.5)ir.push(r.left);assert.ok(Number.isFinite(p));}}report.reverb.push({type,energy,early,late,centroid:weighted/energy,peak});assert.ok(energy>1e-6&&energy<1);assert.ok(peak<.5);}
console.log('REVERB',report.reverb);
fs.writeFileSync(new URL('sound-v031-results.json',import.meta.url),JSON.stringify(report,null,2));

// Harmonic and alias measurements are relative to the output fundamental.
function bin(a,f){let re=0,im=0;for(let i=0;i<a.length;i++){const w=2*Math.PI*f*i/rate;re+=a[i]*Math.cos(w);im-=a[i]*Math.sin(w);}return Math.hypot(re,im)*2/a.length;}
const distort=(f,drive)=>{const d=new Distortion(rate);d.set(drive,1,1);const out=new Float64Array(rate);for(let i=0;i<rate*2;i++){const x=.2*Math.sin(2*Math.PI*f*i/rate);d.tick(x,x);if(i>=rate)out[i-rate]=d.left;}return out;};
const clean=distort(440,0),dirty=distort(440,1),harmonics=a=>Math.hypot(...[3,5,7,9].map(n=>bin(a,n*440)))/bin(a,440),low=harmonics(clean),high=harmonics(dirty);assert.ok(high>low*10&&high>.2);report.harmonics={lowDriveTHD:low,highDriveTHD:high};
const highTone=distort(9000,1),naive=Float64Array.from({length:rate},(_,i)=>Math.tanh(20*Math.sin(2*Math.PI*9000*i/rate))),alias=a=>Math.hypot(bin(a,21000),bin(a,3000))/bin(a,9000),reduction=20*Math.log10(alias(highTone)/alias(naive));console.log("Measured alias reduction",reduction);assert.ok(reduction<-8);report.alias={relativeToNaiveDb:reduction};
const zero=new Distortion(rate);zero.set(1,0,0);zero.tick(.3,-.2);assert.deepEqual([zero.left,zero.right],[.3,-.2]);
// Step changes and silence exercise the gain estimator outside steady tones.
const dynamic=new Distortion(rate);let peak=0,jump=0,previous=0;for(let i=0;i<rate*5;i++){if(i%12000===0)dynamic.set((i/12000)%2,(i/12000)%3/2,1);const gate=(i%24000)<16000,amp=i<rate?.01:.5,x=gate?amp*Math.sin(2*Math.PI*220*i/rate):0;dynamic.tick(x,x*.8);peak=Math.max(peak,Math.abs(dynamic.left));jump=Math.max(jump,Math.abs(dynamic.left-previous));previous=dynamic.left;assert.ok(Number.isFinite(dynamic.left));}console.log("Dynamic peak",peak,"jump",jump);assert.ok(peak<1.05);report.transients={peak,jump};
const spaces=report.reverb;assert.ok(spaces[1].centroid>spaces[0].centroid*3);assert.ok(spaces[2].centroid>spaces[0].centroid*1.5&&spaces[2].centroid<spaces[1].centroid);assert.ok(spaces[1].late>spaces[0].late*100);
const transition=new Reverb(rate);transition.set({on:true,type:'hall',character:1});for(let i=0;i<rate;i++){if(i%128===0)transition.block();transition.tick(i===rate/2?.3:0,0);}transition.set({on:true,type:'spring',character:.7});let tail=0;for(let i=0;i<rate;i++){if(i%128===0)transition.block();transition.tick(0,0);tail+=transition.left**2+transition.right**2;}assert.ok(tail>1e-8);report.tailAfterTypeSwitch=tail;
fs.writeFileSync(new URL('sound-v031-results.json',import.meta.url),JSON.stringify(report,null,2));console.log('PASS drive harmonics, antialiasing, zero-amount bypass, dynamic levels and distinct reverb tails',report.harmonics,report.alias,report.transients);
