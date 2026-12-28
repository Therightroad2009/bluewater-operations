// KEY F: USE WHAT YOU LOOK AT, while walking on the bridge. Every system that can be used registers a finder:
//   USE.add((o, d) => null or {id, dist, label, use})     o: the eye, d: the direction of view, both in ship axes, metres. use() is called when F is pressed.
// The nearest thing found wins. In the middle of the picture a small mark and one line say what F would do; nothing is shown while there is nothing to use.
window.INTERACT=function({walk,eye}){const finders=[],el=document.createElement('div');el.id='use';el.setAttribute('aria-live','off');el.innerHTML='<i></i><span><kbd>F</kbd><b></b></span>';document.body.appendChild(el);
 document.head.insertAdjacentHTML('beforeend','<style>#use{position:fixed;left:50%;top:50%;width:0;height:0;z-index:3;pointer-events:none;opacity:0;transition:opacity .16s;font:500 13px var(--interface);color:var(--ink)}#use.on{opacity:1}#use i{position:absolute;left:-2px;top:-2px;width:4px;height:4px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 1px rgba(4,12,20,.55)}#use span{position:absolute;top:18px;left:0;transform:translateX(-50%);display:flex;align-items:center;gap:7px;white-space:nowrap;padding:4px 9px 4px 5px;background:var(--panel);border:1px solid var(--line);border-radius:var(--round)}#use kbd{font:600 11px var(--technical);min-width:17px;height:17px;line-height:17px;text-align:center;border:1px solid var(--line-strong);border-radius:3px;color:var(--accent-high)}#use b{font-weight:500}</style>');
 const word=el.querySelector('b'),o=[0,0,0],d=[0,0,0];let now=null,text='',shown=false;
 const api={add(f){finders.push(f);return api},get target(){return now},
  update(){now=null;if(walk.on&&!walk.near&&!NAV.open){eye(o,d);for(const f of finders){const h=f(o,d);if(h&&(!now||h.dist<now.dist))now=h}}
   const v=!!now;if(v!==shown){shown=v;el.classList.toggle('on',v)}if(now&&now.label!==text)word.textContent=text=now.label}};
 addEventListener('keydown',e=>{if(e.code!=='KeyF'||e.ctrlKey||e.altKey||e.metaKey||!walk.on||e.target.matches&&e.target.matches('input,select,textarea'))return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&now)now.use()},true);
 return api};
