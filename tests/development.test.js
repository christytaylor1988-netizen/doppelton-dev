import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normaliseDevelopment,DEV_DEFAULTS,DEV_KEY,SECTIONS,GROUPS,moveSection,effectAccent,contrastRatio} from '../development.js';
import {ChannelFX,fxDefaults} from '../fx.js';
const keys=Object.keys(SECTIONS),p=normaliseDevelopment({order:['transport','transport','unknown'],diameter:900,showPan:true});
assert.equal(p.diameter,360);assert.equal(p.showPan,true);assert.equal(p.order.length,keys.length);assert.equal(new Set(p.order).size,keys.length);assert.equal(p.order[0],'transport');assert.deepEqual(normaliseDevelopment(null),DEV_DEFAULTS);
assert.deepEqual(moveSection(keys,keys[0],-1),keys);const moved=moveSection(keys,'transport',-1);assert.equal(moved.indexOf('transport'),keys.indexOf('transport')-1);assert.deepEqual(moveSection(moved,'transport',1),keys);
assert.deepEqual(DEV_DEFAULTS.order.filter(k=>GROUPS.header.includes(k)),['logo','edition']);
for(const group of Object.values(GROUPS)){const order=DEV_DEFAULTS.order;assert.deepEqual(moveSection(order,group[0],-1),order);assert.deepEqual(moveSection(order,group.at(-1),1),order);const changed=moveSection(order,group[0],1);for(const key of order.filter(k=>!group.includes(k)))assert.equal(changed.indexOf(key),order.indexOf(key));}
for(const bg of ['#f4f2eb','#050505','#207c70','#fadc75','#bd3666','#999999'])for(const fg of ['#171714','#f4f2eb','#534679'])for(const key of ['pitch','echo','reverb','wooze','eq','chopper'])assert.ok(contrastRatio(effectAccent(key,bg,fg),bg)>=3);
assert.equal(new Set(['pitch','echo','reverb','wooze','eq','chopper'].map(k=>effectAccent(k,'#f4f2eb','#171714'))).size,6);
console.log('PASS layout normalisation, order boundaries and reversal, size limits, six accents with >=3:1 contrast across 18 custom palettes');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8'),storage=fs.readFileSync(new URL('../storage.js',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../style.css',import.meta.url),'utf8');assert.ok(app.includes("'doppelton-dev-instrument-v1'"));assert.ok(!app.includes("'loopool-preferences'"));assert.ok(storage.includes("'doppelton-dev-v01'"));assert.ok(DEV_KEY.startsWith('doppelton-dev-'));assert.ok(!app.includes('mute-slash'));assert.ok(css.includes('.performance-page'));assert.ok(css.includes('overflow:hidden'));assert.ok(app.includes('function showPage(page)'));assert.ok(app.includes('effects:Object.keys(FX_NAMES)'));const navigation=app.slice(app.indexOf('function showPage(page)'),app.indexOf('function fitDials()'));assert.ok(!navigation.includes('send('));assert.ok(!navigation.includes('setParam('));
console.log('PASS independent DEV persistence, text mute, dedicated master workspace and view-only navigation');

const migrated=normaliseDevelopment({fxColours:{filter:'#123456',gain:'#654321'}});assert.equal(migrated.fxColours.eq,'#123456');assert.equal(migrated.fxColours.distortion,'#654321');
