#!/usr/bin/env python3
"""Original sample scores/physical models; three attributed CC0 recordings reused.
No online retrieval, branded sounds, or falsely attributed field recordings.
"""
import math, random, struct, wave, json, base64
from pathlib import Path
R=24000; root=Path(__file__).resolve().parent; rng=random.Random(2002); PI=math.pi
catalog=[]; evidence=[]
def blank(seconds): return [0.] * round(seconds*R)
def add(out,start,fn,dur):
 a=round(start*R)
 for j in range(min(round(dur*R),len(out)-a)):
  out[a+j]+=fn(j/R)
def noise(): return rng.uniform(-1,1)
def bell(out,start,f,dur=1.4,kind='vibe',amp=.3):
 partials={'vibe':[(1,1,2.2),(3.99,.14,.45),(9.2,.025,.14)],'wood':[(1,1,.15),(2.73,.55,.055),(5.8,.17,.025)],'glass':[(1,1,1.2),(2.76,.3,.7),(5.4,.12,.25)],'metal':[(1,1,.7),(1.43,.6,.8),(2.31,.5,.3),(3.89,.2,.25)]}[kind]
 add(out,start,lambda t:amp*(1-math.exp(-t*1800))*sum(a*math.sin(2*PI*f*p*t)*math.exp(-t/d) for p,a,d in partials)*(1+.04*math.sin(2*PI*5*t) if kind=='vibe' else 1),dur)
def pluck(out,start,f,dur=1.5,amp=.3):
 # Damped string harmonic series with a soft pick transient.
 add(out,start,lambda t:amp*(1-math.exp(-t*1800))*sum(math.sin(2*PI*f*k*t)*math.exp(-t*(1.4+k*k*.08))/(k**1.5) for k in range(1,12)),dur)
def beep(out,start,f,dur=.12,amp=.35):
 add(out,start,lambda t:amp*math.sin(2*PI*f*t)*min(1,t/.004)*min(1,(dur-t)/.015),dur)
def voice(kind,dur=1.2,f=140):
 out=blank(dur);phase=0
 for i in range(len(out)):
  t=i/R;phase+=2*PI*f*(1+.006*math.sin(2*PI*5.1*t))/R
  if kind=='yes':
   v=min(1,t/.13);form=[270+300*v,2100-250*v,2900];end=.48
  elif kind=='no':
   v=min(1,t/.18);form=[230+220*v,1300-430*v,2600];end=.66
  elif kind=='hum': form=[250,1100,2500];end=dur-.05
  else:form=[750,1200,2600];end=dur-.08
  amp=min(1,t/.025)*min(1,max(0,(end-t)/.08));s=0
  for k in range(1,26):
   hz=f*k;weight=sum(math.exp(-((hz-F)/(90+F*.07))**2) for F in form)
   s+=math.sin(phase*k)*(.03+weight)/(k**.75)
  if kind=='hum':s*=.3
  if kind=='no' and t<.14:s*=.4
  out[i]=s*amp*.35
  if kind=='yes' and .43<t<.67:out[i]+=noise()*.18*math.sin(PI*(t-.43)/.24)**2
 return out
def finish(name,cat,out,origin='Original procedural synthesis / physical model, composed for LOOPOOL V0.2; CC0 dedication by its author.',details=''):
 mean=sum(out)/len(out);out=[x-mean for x in out];peak=max(map(abs,out));rms=math.sqrt(sum(x*x for x in out)/len(out));gain=min(.88/max(peak,1e-9),.20/max(rms,1e-9));n=len(out)
 for i in range(n):out[i]*=gain*min(1,i/48,(n-1-i)/96)
 pcm=struct.pack('<'+'h'*n,*[max(-32768,min(32767,round(x*32767))) for x in out]);slug=name.lower().replace(' ','-');path=root/'samples'/(slug+'.wav')
 with wave.open(str(path),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes(pcm)
 catalog.append({'name':name,'category':cat,'rate':R,'pcm':base64.b64encode(pcm).decode()});evidence.append({'name':name,'file':'samples/'+slug+'.wav','seconds':round(n/R,4),'provenance':origin,'method':details,'peak':round(max(map(abs,out)),4),'rms':round(math.sqrt(sum(x*x for x in out)/n),4)})
def reuse(filename,name,cat,origin):
 with wave.open(str(root/'source-recordings'/filename),'rb') as w:
  assert w.getframerate()==R and w.getnchannels()==1
  out=[x/32768 for x in struct.unpack('<'+'h'*w.getnframes(),w.readframes(w.getnframes()))]
 finish(name,cat,out,origin,'Existing V0.1.2 excerpt; DC removal, edge taper and bounded level matching.')
finish('YES','VOICE',voice('yes',.72),'Original formant-synthesised utterance; CC0 dedication by its author.','Synthetic y/eh/s; not a human recording.')
finish('NO','VOICE',voice('no',.78),'Original formant-synthesised utterance; CC0 dedication by its author.','Synthetic nasal/o vowel; not a human recording.')
finish('HUM','VOICE',voice('hum',1.8,146.83),details='Quiet voiced harmonic and nasal formant model.')
a=voice('ah',1.3,174.61);o=blank(2.1)
for j,d in enumerate([0,.047,.091,.139,.211,.293,.37,.48,.65]):
 for i,v in enumerate(a):
  k=i+round(d*R)
  if k<len(o):o[k]+=v*(.6**(j*.5))
finish('BATHROOM GHOST','VOICE',o,details='Synthetic distant vowel with short, tiled-room reflections; no human recording.')
o=blank(2.6)
for f in [130.81,155.56,196,261.63]:
 a=voice('ah',2.6,f)
 for i,v in enumerate(a):o[i]+=v*.25
finish('CHOIR AH','VOICE',o,details='Four original formant voices, C-minor voicing.')
reuse('piano.wav','PIANO','INSTRUMENTS','CC0 recording: deadrobotmusic, Nostalgia Lofi Piano 1 B Minor, https://freesound.org/people/deadrobotmusic/sounds/572575/ ; retained V0.1.2 excerpt at 10.4 s.')
o=blank(2.6)
add(o,0,lambda t:.2*min(1,t/.08)*min(1,(2.6-t)/.2)*sum(math.sin(2*PI*130.81*k*t+(.015*k)*math.sin(2*PI*5*t))*math.exp(-k*.16)/(k*.8) for k in range(1,18)),2.6)
finish('CELLO','INSTRUMENTS',o,details='Bowed-string harmonic model, C3, slow bow envelope and subtle vibrato.')
o=blank(2.1)
for t,f in zip([0,.27,.52,.81],[783.99,932.33,1046.5,698.46]):bell(o,t,f,1.2,'wood',.45)
finish('SWEET XYLOPHONE','INSTRUMENTS',o,details='Damped wooden bar model; original delicate four-note minor figure.')
o=blank(2.5)
for t,f in zip([0,.18,.36],[349.23,415.3,523.25]):bell(o,t,f,2.2,'vibe',.3)
finish('VIBRAPHONE','INSTRUMENTS',o,details='Metal-bar partials, soft mallet, subtle natural amplitude beating.')
o=blank(2.4)
for j,f in enumerate([261.63,311.13,349.23,392,466.16,523.25,622.25,698.46,783.99]):pluck(o,j*.11,f,1.5,.2)
finish('HARP GLISSANDO','INSTRUMENTS',o,details='Original ascending C-minor pentatonic string gesture.')
o=blank(2.8)
for f in [130.81,155.56,196,233.08,293.66]:add(o,0,lambda t,f=f:.14*min(1,t/.006)*math.exp(-t*.9)*math.sin(2*PI*f*t+1.1*math.exp(-t*4)*math.sin(2*PI*f*2*t)),2.8)
finish('SOUL JAZZ CHORD','INSTRUMENTS',o,details='Original electric-tine model, warm C minor ninth harmony.')
o=blank(2.3)
for t,f in zip([0,.5,1.05,1.55],[65.41,77.78,98,58.27]):add(o,t,lambda t,f=f:.65*min(1,t/.008)*math.exp(-t*5)*(math.sin(2*PI*f*t)+.2*math.sin(2*PI*f*2*t)*math.exp(-t*10)),.7)
finish('BASSLINE','INSTRUMENTS',o,details='Original four-note soulful rubbery bass phrase.')
o=blank(2.2);bell(o,0,1046.5,2.2,'glass',.6);bell(o,.15,1567.98,1.8,'glass',.17);finish('GLASS CHIME','INSTRUMENTS',o,details='Resonant glass modal model, fifth partial.')
o=blank(2.7);add(o,0,lambda t:.2*(math.sin(2*PI*65.41*t)+.6*math.sin(2*PI*98*t)+.3*math.sin(2*PI*130.96*t)),2.7);finish('DRONE','DRONES',o,details='Warm beating C/G harmonic drone.')
o=blank(2.5);phase=0
for i in range(len(o)):
 t=i/R;phase+=2*PI*(570+230*math.sin(2*PI*.65*t))/R;o[i]=math.sin(phase)*.45+.08*math.sin(phase*3)
finish('SIREN','DRONES',o,details='Original rising/falling generic warning siren.')
for name,kind,f in [('METAL','metal',480),('WOOD','wood',210),('GLASS','glass',980)]:
 o=blank(1.3);bell(o,0,f,1.3,kind,.65);finish(name,'HITS',o,details='Struck '+kind+' resonant modal model.')
o=blank(.95)
for t in [0,.13,.26,.39]:
 add(o,t,lambda t:(noise()*.8+math.sin(2*PI*95*t)*.45)*math.exp(-t*50),.12)
finish('GUNFIRE','HITS',o,details='Fictional four-shot burst; original percussive synthesis, no firearm recording.')
o=blank(2.4);low=0
for i in range(len(o)):
 t=i/R;low+=.035*(noise()-low);o[i]=low*5*math.exp(-t*2)+noise()*.35*math.exp(-t*38)+math.sin(2*PI*(50*t+12*(1-math.exp(-t*8))))*.45*math.exp(-t*3)
finish('BLAST','HITS',o,details='Fictional impact, filtered noise and decaying physical-like rumble.')
reuse('birds.wav','BIRDS','TEXTURES','CC0 recording: funzerker, birds.wav, https://freesound.org/people/funzerker/sounds/520672/ ; retained V0.1.2 excerpt at 68.1 s.')
reuse('texture.wav','PAPER','TEXTURES','CC0 recording: swidmark, Paper Rustling, https://freesound.org/people/swidmark/sounds/171320/ ; retained V0.1.2 excerpt at 26.6 s.')
o=blank(2.6);low=0
for i in range(len(o)):
 n=noise();low+=.12*(n-low);o[i]=(n-low)*.11
for j in range(75):
 t=rng.uniform(0,2.5);f=rng.uniform(900,2800);bell(o,t,f,.08,'wood',rng.uniform(.01,.06))
finish('RAIN','TEXTURES',o,details='Original many-droplet stochastic physical model.')
o=blank(2.2)
for t in [0,.53,1.08,1.63]:
 add(o,t,lambda t:noise()*.15*math.exp(-t*25)+math.sin(2*PI*88*t)*.6*math.exp(-t*36)+noise()*.12*math.exp(-((t-.08)/.04)**2),.35)
finish('FOOTSTEPS','TEXTURES',o,details='Original four heel-and-sole impacts with short grit scuffs.')
o=blank(2.6);phase=0;low=0
for i in range(len(o)):
 t=i/R;phase+=2*PI*(2200+150*math.sin(2*PI*7*t)+80*t)/R;low+=.04*(noise()-low);o[i]=.3*math.sin(phase)*(.8+.2*math.sin(2*PI*23*t))+.1*noise()+.2*low
finish('ANGRY KETTLE','MACHINES',o,details='Original steam-whistle and air turbulence model.')
o=blank(1.9);phase=0
for i in range(len(o)):
 t=i/R;phase+=2*PI*(100+65*math.sin(PI*t/1.9)+5*noise())/R;o[i]=math.tanh(math.sin(phase)*5)*.18*(.4+.6*math.sin(2*PI*8*t)**2)+noise()*.03
bell(o,1.7,140,.2,'wood',.4);finish('WEIRD DOOR','MACHINES',o,details='Friction stick-slip creak and wooden latch impact.')
o=blank(2.4)
for j in range(6):bell(o,j*.4,950 if j%2==0 else 720,.065,'wood',.7)
finish('CAR INDICATOR','MACHINES',o,details='Original alternating relay clicks, regular 400 ms pulse.')
o=blank(.55);add(o,0,lambda t:.6*math.sin(2*PI*(330*t+180*.1*(1-math.exp(-t/.1))))*min(1,t/.006)*math.exp(-t*8),.55);finish('MACHINE BLOOP','MACHINES',o,details='Original rounded falling confirmation bloop.')
o=blank(2.5)
for t in [0,.5,1,1.5,2]:
 bell(o,t,180,.18,'metal',.35);bell(o,t+.2,510,.13,'wood',.25);add(o,t+.25,lambda t:noise()*.2*math.sin(PI*t/.18)**2,.18)
finish('PRINTING PRESS','MACHINES',o,details='Original regular mechanical clack/roller/air-release cycle.')
o=blank(.45);beep(o,0,1174.66,.12);beep(o,.14,1567.98,.15);finish('CONTACTLESS BLEEP','MACHINES',o,details='Original generic two-note confirmation; no brand melody.')
o=blank(.65);beep(o,0,1318.5,.1);beep(o,.12,1760,.1);beep(o,.27,1318.5,.17);finish('SELF CHECKOUT','MACHINES',o,details='Original generic scanner/checkout confirmation.')
o=blank(1.4)
for t in [0,.38,.76]:add(o,t,lambda t:.25*min(1,t/.02)*min(1,(.24-t)/.02)*(math.sin(2*PI*135*t)+.45*math.sin(2*PI*270*t)+noise()*.3),.24)
finish('PHONE VIBRATION','MACHINES',o,details='Three original eccentric-motor buzzes on a resonant surface.')
o=blank(1.2)
for j,f in enumerate([1046.5,1318.51,1567.98]):beep(o,j*.24,f,.16)
finish('AIR FRYER DONE','MACHINES',o,details='Original generic three-note domestic notification.')
o=blank(.24);beep(o,0,2400,.12,.3);beep(o,0,3200,.12,.15);finish('BARCODE SCANNER','MACHINES',o,details='Original generic short dual-frequency scanner beep.')
o=blank(2.1);phase=0
for i in range(len(o)):
 t=i/R;phase+=2*PI*(95+35*math.sin(PI*t/2.1))/R;o[i]=(.1*noise()+.18*math.sin(phase)+.08*math.sin(phase*7))*math.sin(PI*t/2.1)**.5
bell(o,1.95,280,.15,'wood',.25);finish('AUTOMATIC DOOR','MACHINES',o,details='Original electric motor/roller movement with soft end latch.')
o=blank(2.5)
for j,f in enumerate([523.25,659.25,783.99,659.25,698.46,523.25]):beep(o,j*.3,f,.21,.3)
finish('WASHING MACHINE DONE','MACHINES',o,details='Original six-note domestic completion melody; not branded.')
assert len(catalog)==36
(root/'samples.js').write_text('export const CATALOG='+json.dumps(catalog,separators=(',',':'))+';\n')
(root/'SAMPLE-MANIFEST.json').write_text(json.dumps(evidence,indent=2)+'\n')
(root/'SAMPLE-LICENSES.txt').write_text('LOOPOOL V0.2 SAMPLE SOURCES\n\nThree CC0 recorded excerpts retained from the verified V0.1.2 distribution: BIRDS, PIANO, PAPER. Their source URLs and excerpt times are in SAMPLE-MANIFEST.json. The original V0.1.2 licence evidence remains in the baseline recovery.\n\nThe other 33 are original compositions and procedural synthesis / physical models, generated reproducibly by make_samples.py. They are dedicated to the public domain under CC0 1.0 by their author, to the extent copyright applies. They are not represented as field recordings or real instrument recordings. Synthetic voice entries are formant models, not recordings of a person. Notifications use original generic patterns, not branded melodies.\n\nCC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/\n')
print('Generated',len(catalog),'samples; PCM bytes',sum(len(base64.b64decode(x['pcm'])) for x in catalog))
