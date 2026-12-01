// One immutable stereo source can be shared by independently controlled readers.
export const DESTINATIONS=[['0','I',[0]],['1','II',[1]],['2','III',[2]],['3','IV',[3]],['01','I + II',[0,1]],['23','III + IV',[2,3]],['0123','ALL FOUR',[0,1,2,3]]];
export const destinationKey=value=>DESTINATIONS.some(x=>x[0]===String(value))?String(value):'01';
export const destinationIndices=value=>[...DESTINATIONS.find(x=>x[0]===destinationKey(value))[2]];
export const destinationLabel=value=>DESTINATIONS.find(x=>x[0]===destinationKey(value))[1];
export function allocationParams(previous,count,{bounce=false}={}){return {...previous,start:0,end:1,phase:0,pulsePhase:0,volume:1/count,...(bounce?{speed:1,reverse:false,pulse:0,mute:false}:{}),effects:[...previous.effects]};}
export const MIXER_FUNCTIONS=['volume','pulse','reverb','distortion','echo','filter'];
export const MIX_FIELDS={reverb:'mixReverb',distortion:'mixDistortion',echo:'mixEcho',filter:'mixFilter'};
