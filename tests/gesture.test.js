import assert from 'node:assert/strict';import {horizontalGesture} from '../controls.js';
const handlers={},captured=new Set();let edits=0,value=.5,resets=0;const el={addEventListener:(n,f)=>handlers[n]=f,setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)};
horizontalGesture(el,{begin:()=>value,move:(dx,start)=>{edits++;value=start+dx/300;},reset:()=>{value=.5;resets++;}});
const evt=(x,y)=>({pointerId:1,button:0,clientX:x,clientY:y,cancelable:true,preventDefault(){this.prevented=true;}});
handlers.pointerdown(evt(20,20));handlers.pointermove(evt(25,23));assert.equal(edits,0);assert.equal(captured.size,0);handlers.pointermove(evt(23,50));handlers.pointermove(evt(100,80));assert.equal(edits,0);assert.equal(captured.size,0);handlers.pointerup(evt(100,80));
handlers.pointerdown(evt(20,20));handlers.pointermove(evt(40,22));assert.equal(edits,1);assert.equal(captured.size,1);assert.ok(Math.abs(value-(.5+20/300))<1e-9);handlers.pointerup(evt(40,22));assert.equal(captured.size,0);
handlers.pointerdown(evt(20,20));handlers.pointercancel(evt(20,20));handlers.pointermove(evt(100,20));assert.equal(edits,1);
handlers.pointerdown(evt(20,20));handlers.pointerup(evt(20,20));handlers.pointerdown(evt(20,20));handlers.pointerup(evt(20,20));assert.ok(resets>=1);assert.equal(value,.5);console.log('PASS gesture threshold, vertical rejection, horizontal editing, release, cancellation, double tap');
