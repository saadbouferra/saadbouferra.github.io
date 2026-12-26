"use strict";
(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches)return;
 const cursor=document.createElement('div');cursor.className='hacker-cursor';cursor.innerHTML='<svg viewBox="0 0 36 40" aria-hidden="true"><ellipse cx="18" cy="20" rx="13" ry="16" fill="#111820" stroke="#a6ff65" stroke-width="1.5"/><ellipse cx="18" cy="25" rx="8" ry="9" fill="#eaffed"/><circle cx="13.5" cy="15" r="2" fill="#eaffed"/><circle cx="22.5" cy="15" r="2" fill="#eaffed"/><circle cx="14" cy="15" r=".8" fill="#050805"/><circle cx="23" cy="15" r=".8" fill="#050805"/><path d="m16 18 2-2 2 2-2 2z" fill="#ffbd4a"/><path d="M11 35q-3 3-6 1m20-1q3 3 6 1" fill="none" stroke="#ffbd4a" stroke-width="2" stroke-linecap="round"/></svg>';document.body.append(cursor);
 let x=innerWidth/2,y=innerHeight/2,tx=x,ty=y,px=x,py=y,raf=0,last=0;
 function animate(t){x+=(tx-x)*.36;y+=(ty-y)*.36;cursor.style.transform=`translate3d(${x-18}px,${y-20}px,0)`;if(t-last>65&&Math.hypot(tx-px,ty-py)>8){const dot=document.createElement('i');dot.className='cursor-trail';dot.style.left=px+'px';dot.style.top=py+'px';document.body.append(dot);setTimeout(()=>dot.remove(),520);px=tx;py=ty;last=t}raf=requestAnimationFrame(animate)}
 document.addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY;if(!raf)raf=requestAnimationFrame(animate)});
 document.querySelectorAll('a,button,.project,.entry').forEach(el=>{el.addEventListener('mouseenter',()=>cursor.classList.add('active'));el.addEventListener('mouseleave',()=>cursor.classList.remove('active'))});
})();
