#!/usr/bin/env python3
from pathlib import Path
import json
root=Path(__file__).resolve().parent
strip=lambda s:'\n'.join(line for line in s.replace('export ','').splitlines() if not line.startswith('import '))
worklet='\n'.join(strip((root/f).read_text()) for f in ['dsp.js','allocation.js','pulse.js','room.js','echo.js','tone.js','reverb.js','fx.js','performance.js','capture.js','tape-worklet.js'])
app='\n'.join(strip((root/f).read_text()) for f in ['dsp.js','allocation.js','pulse.js','room.js','echo.js','tone.js','reverb.js','fx.js','controls.js','development.js','scope.js','storage.js','capture.js','samples.js','bruck-core.js','bruck-timeline.js','bruck-wave.js','bruck-store.js','bruck-performance.js','bruck-pads.js','bruck.js','app.js'])
app=app.replace("ctx.audioWorklet.addModule('./tape-worklet.js')",'ctx.audioWorklet.addModule(workletURL)')
worker='\n'.join(strip((root/f).read_text()) for f in ['bruck-core.js','bruck-performance.js','bruck-worker.js'])
script='const bruckWorkerURL=URL.createObjectURL(new Blob(['+json.dumps(worker)+'],{type:"text/javascript"}));\n'+'const workletURL=URL.createObjectURL(new Blob(['+json.dumps(worklet)+'],{type:"text/javascript"}));\n'+app
html=(root/'index.template.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>').replace('<script type="module" src="app.js"></script>','<script type="module">'+script+'</script>')
(root/'index.html').write_text(html)
print('Built DOPPELTON V0.3.5 development:',len(html.encode()),'bytes')
