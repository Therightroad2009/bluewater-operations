// Calculates sounds beside the game, so that no picture has to wait for them. Asked by the maker in sounds.js with the name of a sound, answers with its channels.
self.window=self;importScripts('sounds.js','engine.js','weather.js','water/material.js');
onmessage=e=>{const g=SOUNDS.make(e.data);let r;do r=g.next();while(!r.done);postMessage(r.value,r.value.map(c=>c.buffer))};
