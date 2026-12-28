// ONE LEVEL IN A MENU: name, a box for the exact per cent, a slider. Both show the same value, 0 to 100 %, kept as 0 to 1.
// Knows nothing about sound: get reads the value, set takes it. The returned label can stand in any menu. label.show() writes the value again.
window.LEVEL=(name,data,get,set)=>{const l=document.createElement('label');l.className='level';l.innerHTML='<span></span><input type="text" inputmode="numeric" maxlength="3" autocomplete="off" spellcheck="false"><i>%</i><input type="range" min="0" max="1" step=".01">';
 const[box,bar]=l.querySelectorAll('input');l.firstChild.textContent=name;Object.assign(bar.dataset,data);box.setAttribute('aria-label',name+', per cent');bar.setAttribute('aria-label',name);
 const show=()=>{const v=get();bar.value=v;box.value=Math.round(v*100)},take=n=>set(Math.max(0,Math.min(100,n))/100);
 bar.oninput=()=>{set(+bar.value);box.value=Math.round(bar.value*100)};
 // typing works at once; anything but digits is left out. Leaving the box with nothing in it brings back the value
 box.oninput=()=>{const s=box.value.replace(/\D/g,'');if(s!==box.value)box.value=s;if(s){take(+s);bar.value=get();if(+s>100)box.value=100}};
 box.onfocus=()=>box.select();box.onblur=show;
 box.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){e.preventDefault();take(Math.round(get()*100)+d);show()}else if(e.key==='Enter'||e.key==='Escape'){e.stopPropagation();box.blur()}};
 l.show=show;show();return l};
