// Sliders retain horizontal intent for scrollable menus. Performance dials accept
// horizontal or vertical drags; taps never jump to an arbitrary parameter value.
export function horizontalGesture(el,{begin,move,reset,axis='horizontal'}){
 let drag=null,lastTap=0;
 el.addEventListener('pointerdown',e=>{if(e.button>0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,locked:false,cancelled:false,state:begin?.(e)};});
 el.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||drag.cancelled)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.locked){if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;if(Math.abs(dy)>=Math.abs(dx)&&axis==='horizontal'){drag.cancelled=true;return;}drag.vertical=axis==='both'&&Math.abs(dy)>Math.abs(dx);drag.locked=true;el.setPointerCapture(e.pointerId);}
  if(e.cancelable)e.preventDefault();move(drag.vertical?-dy:dx,drag.state,e);
 });
 const end=e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.locked&&!drag.cancelled&&reset){const now=performance.now();if(now-lastTap<330){reset();lastTap=0;}else lastTap=now;}if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);drag=null;};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',()=>{drag=null;});
 el.addEventListener('dblclick',e=>{e.preventDefault();reset?.();});
}
export function ruler(parent,{label,get,set,format,reset}){
 const wrap=document.createElement('div');wrap.className='control';const title=document.createElement('div');title.className='control-label';const name=document.createElement('span');name.textContent=label;const value=document.createElement('output');title.append(name,value);
 const rail=document.createElement('div');rail.className='ruler';rail.tabIndex=0;rail.role='slider';rail.setAttribute('aria-label',label);rail.setAttribute('aria-valuemin','0');rail.setAttribute('aria-valuemax','100');
 const ticks=document.createElement('span');ticks.className='ticks';ticks.setAttribute('aria-hidden','true');for(let i=0;i<11;i++)ticks.append(document.createElement('i'));
 const dot=document.createElement('span');dot.className='dot';rail.append(ticks,dot);wrap.append(title,rail);parent.append(wrap);
 const update=()=>{const v=Math.max(0,Math.min(1,get()));dot.style.left=`calc(6.5px + (100% - 13px) * ${v})`;value.textContent=format();rail.setAttribute('aria-valuenow',String(Math.round(v*10000)/100));rail.setAttribute('aria-valuetext',format());};
 const change=v=>{set(Math.max(0,Math.min(1,v)));update();};
 horizontalGesture(rail,{begin:()=>({v:get(),width:Math.max(1,rail.getBoundingClientRect().width-13)}),move:(dx,s)=>change(s.v+dx/s.width),reset:()=>{reset();update();}});
 rail.onkeydown=e=>{const step=e.shiftKey?.001:.01;if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();change(e.key==='Home'?0:e.key==='End'?1:get()+(e.key==='ArrowRight'||e.key==='ArrowUp'?step:-step));}if(e.key==='0'){reset();update();}};update();return {update,wrap,rail};
}
// Dial and slider views share one value mapping and setter. Changing the view
// only changes CSS; neither control resets or reschedules an audio source.
export function knob(parent,options){
 const holder=document.createElement('div');holder.className='knob';parent.append(holder);
 const dial=document.createElement('div');dial.className='dial';dial.tabIndex=0;dial.role='slider';dial.setAttribute('aria-label',options.label);dial.setAttribute('aria-valuemin','0');dial.setAttribute('aria-valuemax','100');
 const needle=document.createElement('span');needle.className='needle';needle.setAttribute('aria-hidden','true');const reading=document.createElement('output');dial.append(needle,reading);
 const label=document.createElement('div');label.className='dial-label';label.textContent=options.label;
 const range=document.createElement('div');range.className='slider-view';holder.append(dial,label,range);const slider=ruler(range,options);
 const update=()=>{slider.update();const v=Math.max(0,Math.min(1,options.get()));needle.style.transform=`rotate(${-135+v*270}deg)`;reading.textContent=options.format();dial.setAttribute('aria-valuenow',String(Math.round(v*10000)/100));dial.setAttribute('aria-valuetext',options.format());};
 horizontalGesture(dial,{axis:'both',begin:()=>({v:options.get(),width:Math.max(160,dial.getBoundingClientRect().width*1.8)}),move:(dx,s)=>{options.set(Math.max(0,Math.min(1,s.v+dx/s.width)));update();},reset:()=>{options.reset();update();}});
 dial.onkeydown=e=>{const step=e.shiftKey?.001:.01;if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();options.set(Math.max(0,Math.min(1,e.key==='Home'?0:e.key==='End'?1:options.get()+(e.key==='ArrowRight'||e.key==='ArrowUp'?step:-step))));update();}if(e.key==='0'){options.reset();update();}};
 update();return {update,wrap:holder,dial,rail:slider.rail};
}
export function wave(parent,{label,source,get,set,head=false,colour=null}){
 const box=document.createElement('div');box.className='wave';box.setAttribute('aria-label',label);
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');const region=document.createElement('div');region.className='region';
 const handles={};for(const edge of ['start','end']){const b=document.createElement('button');b.className='handle '+edge;b.role='slider';b.setAttribute('aria-label',label+' '+edge);b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax','100');region.append(b);handles[edge]=b;}
 const pointer=document.createElement('div');pointer.className='head';pointer.hidden=!head;box.append(canvas,region,pointer);parent.append(box);
 const min=()=>{const s=source();return s?Math.min(1,.005/(s.data[0].length/s.rate)):.005;};
 const update=()=>{const p=get();region.style.left=p.start*100+'%';region.style.width=(p.end-p.start)*100+'%';for(const k of ['start','end'])handles[k].setAttribute('aria-valuenow',String(p[k]*100));};
 const apply=(mode,v,orig)=>{let {start,end}=orig;const span=end-start;if(mode==='start')start=Math.max(0,Math.min(end-min(),v));else if(mode==='end')end=Math.max(start+min(),Math.min(1,v));else{start=Math.max(0,Math.min(1-span,v));end=start+span;}set({start,end});update();};
 horizontalGesture(box,{begin:e=>({p:{...get()},mode:e.target.classList.contains('handle')?(e.clientX<box.getBoundingClientRect().left+(get().start+get().end)*.5*box.getBoundingClientRect().width?'start':'end'):'move',width:box.getBoundingClientRect().width}),move:(dx,s)=>{if(source())apply(s.mode,s.p[s.mode==='end'?'end':'start']+dx/s.width,s.p);}});
 for(const edge of ['start','end'])handles[edge].onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();apply(edge,get()[edge]+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.001:.01),get());}};
 function draw(){const rect=box.getBoundingClientRect();if(!rect.width)return;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;const g=canvas.getContext('2d');g.scale(dpr,dpr);g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue(colour===null?'--fg':'--wave-'+colour);g.lineWidth=.75;g.beginPath();const s=source();if(s){const a=s.data[0],b=s.data[1];for(let x=0;x<rect.width;x++){let lo=0,hi=0;const step=Math.max(1,Math.floor(a.length/rect.width/6));for(let j=Math.floor(x*a.length/rect.width);j<Math.min(a.length,Math.ceil((x+1)*a.length/rect.width));j+=step){lo=Math.min(lo,a[j],b[j]);hi=Math.max(hi,a[j],b[j]);}g.moveTo(x,rect.height*(.5-hi*.46));g.lineTo(x,rect.height*(.5-lo*.46));}}else{g.moveTo(0,rect.height/2);g.lineTo(rect.width,rect.height/2);}g.stroke();update();}
 update();return {box,draw,update,pointer};
}

// Navigation only starts on unoccupied workspace, never on a musical control.
export function pageSwipe(el,current,select){
 const pages=['bruck','channels','master','bounced','mixer','development'];let start=null;
 el.addEventListener('pointerdown',e=>{start=e.button>0||e.target.closest('button,input,select,a,.dial,.ruler,.wave,[role=slider],.overlay')?null:{id:e.pointerId,x:e.clientX,y:e.clientY};});
 el.addEventListener('pointerup',e=>{if(!start||start.id!==e.pointerId||current()==='bruck')return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.8)return;const at=pages.indexOf(current()),next=at+(dx<0?1:-1);if(pages[next])select(pages[next]);});
 el.addEventListener('pointercancel',()=>start=null);
}

export function fader(parent,{label,get,set,format,reset,min=0,max=100,step=.01}){
 const wrap=document.createElement('div');wrap.className='fader';const output=document.createElement('output'),rail=document.createElement('div'),dot=document.createElement('span');rail.className='vertical-rail';rail.role='slider';rail.tabIndex=0;rail.setAttribute('aria-label',label);rail.setAttribute('aria-orientation','vertical');rail.setAttribute('aria-valuemin',String(min));rail.setAttribute('aria-valuemax',String(max));dot.className='fader-dot';for(let i=0;i<11;i++){const tick=document.createElement('i');tick.style.bottom=(i*10)+'%';rail.append(tick);}rail.append(dot);wrap.append(output,rail);parent.append(wrap);
 const update=()=>{dot.style.bottom=(get()*100)+'%';output.textContent=format();rail.setAttribute('aria-valuenow',String(min+get()*(max-min)));rail.setAttribute('aria-valuetext',format());},change=v=>{if(rail.getAttribute('aria-disabled')==='true')return;set(Math.max(0,Math.min(1,v)));update();};let drag=null,lastTap=0;
 rail.onpointerdown=e=>{if(e.button>0||rail.getAttribute('aria-disabled')==='true')return;drag={y:e.clientY,moved:false,v:get(),h:rail.getBoundingClientRect().height};rail.setPointerCapture(e.pointerId);};rail.onpointermove=e=>{if(drag){if(Math.abs(e.clientY-drag.y)>7)drag.moved=true;e.preventDefault();change(drag.v+(drag.y-e.clientY)/drag.h);}};rail.onpointerup=()=>{if(drag&&!drag.moved){const now=performance.now();if(lastTap&&now-lastTap<330){reset();update();lastTap=0;}else lastTap=now;}drag=null;};rail.onpointercancel=()=>drag=null;rail.ondblclick=()=>{if(rail.getAttribute('aria-disabled')!=='true'){reset();update();}};rail.onkeydown=e=>{if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();change(e.key==='Home'?0:e.key==='End'?1:get()+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?Math.min(step,.001):step));}};update();return{update,wrap,rail};
}
