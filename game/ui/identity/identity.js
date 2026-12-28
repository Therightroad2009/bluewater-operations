// Values of the look (theme.css) for everything that is painted on a canvas, and the rule that new letters never move the old boxes.
window.LOOKS={ink:'#e3ecf2',accent:'#6cc5e2',own:'#45dcf2',route:'#ffb347',chosen:'#5fe88f',sign:'600 12px "SSC Sans","Segoe UI",sans-serif',small:'11px "SSC Mono",Consolas,monospace',names:'500 11px "SSC Sans","Segoe UI",sans-serif'};
// The interface was laid out with letters of one fixed width. The letters of the interface font are narrower, so every such text gets the room it had:
// its number of signs times the old width (.keep in theme.css). Values stay in a font of that same width and need nothing.
LOOKS.keep=root=>{const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),all=[];while(walk.nextNode())all.push(walk.currentNode);
 for(const t of all){const p=t.parentElement;if(!p||p.closest('.keep,option,output,pre,style,.hint'))continue;let s=t.data.replace(/\s+/g,' ');if(p.matches('button,b,legend,summary')||getComputedStyle(p).display.includes('flex'))s=s.trim();else if(!t.previousSibling)s=s.trimStart();
  if(!s.trim())continue;const e=document.createElement('span');e.className='keep';e.style.minWidth=(s.length*.5498*parseFloat(getComputedStyle(p).fontSize)).toFixed(3)+'px';e.textContent=s;t.replaceWith(e)}};
// a list that the page draws itself is only as wide as its chosen line; it gets the width of the longest one, as before
const own=CSS.supports('appearance','base-select'),wide=s=>{const n=Math.max(...[...s.options].map(q=>q.text.length));s.style.width=Math.ceil(n*.5498*13)+34+'px'};
LOOKS.fit=()=>{if(own)for(const s of document.querySelectorAll('select')){wide(s);new MutationObserver(()=>wide(s)).observe(s,{childList:true,subtree:true,characterData:true})}
 for(const e of document.querySelectorAll('#ctl button,.grp.id b,#dev>b,#dev>button,#dev label:not(.level),#dev legend,#dev summary,#mixer button,#fc b,#fc button'))LOOKS.keep(e);
 // the only button that changes its text
 const f=document.getElementById('follow');new MutationObserver(()=>LOOKS.keep(f)).observe(f,{childList:true})};
// everything that reacts to the mouse; the cursor, the hover boxes and the sounds use the same list
LOOKS.usable='button,select,option,summary,#clock,#map:not(.open),body.mapmain>canvas,input,label:has(input[type=checkbox])';
