import {bruckPlan,BRUCK_FRAGMENT} from './bruck-core.js';
// Split a repeat group only when an individual instance is edited or moved.
// Preserve its exact PCM boundaries, gain, deliberate gaps and direction.
export function splitBruckInstance(items,index,repetition,sources){
 const item=items[index];if(!item||item.kind==='silence'||item.repeat===1)return index;
 const doc={activeSequence:'s',sequences:[{id:'s',items:[item]}]},plan=bruckPlan(doc,sources,'sequence',48000);let selected=0;
 const expanded=plan.events.map((e,i)=>{if(e.kind==='silence')return {kind:'silence',ms:e.n/48};if(e.repetition===repetition)selected=i;return {...item,...BRUCK_FRAGMENT,repeat:1,a:e.a,b:e.b,stretch:e.stretch,speed:e.speed,reverse:e.reverse,smoothMs:e.smoothMs,level:e.gain};});
 if(items.length+expanded.length-1>256)throw Error('This sequence is full. Start another sequence to continue.');items.splice(index,1,...expanded);return index+selected;
}
export function timelineAt(events,frame){let a=0,b=events.length-1;if(b<0)return null;while(a<b){const m=Math.ceil((a+b)/2);if(events[m].at<=frame)a=m;else b=m-1;}return events[a];}
// Move a visible repeat instance to a visible destination instance, rather than
// accidentally moving its whole parent group. The opposite instances keep PCM.
export function moveBruckInstance(items,from,to,sources,after=false){
 const source=items[from.index],target=to?items[to.index]:null;if(!source)return -1;
 let selected,destination;
 if(source===target){const plan=source.kind==='silence'?null:bruckPlan({activeSequence:'s',sequences:[{id:'s',items:[source]}]},sources);const offset=rep=>plan?plan.events.findIndex(e=>e.kind==='audio'&&e.repetition===rep):0;const a=offset(from.repetition),b=offset(to.repetition);splitBruckInstance(items,from.index,from.repetition,sources);selected=from.index+(source.repeat>1?a:0);destination=from.index+(source.repeat>1?b:0);}
 else{selected=splitBruckInstance(items,from.index,from.repetition,sources);const moving=items[selected];if(target){const t=items.indexOf(target);destination=splitBruckInstance(items,t,to.repetition,sources);selected=items.indexOf(moving);}else destination=items.length;}
 if(after&&target)destination++;const [move]=items.splice(selected,1);if(destination>selected)destination--;destination=Math.max(0,Math.min(items.length,destination));items.splice(destination,0,move);return destination;
}
