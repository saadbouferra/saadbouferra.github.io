"use strict";
(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches)return;
 const cursor=document.createElement('div');cursor.className='hacker-cursor';cursor.innerHTML='<svg viewBox="0 0 34 34" aria-hidden="true"><path class="reticle" d="M17 2 21 9 29 7 27 14 33 17 27 20 29 27 21 25 17 32 13 25 5 27 7 20 1 17 7 14 5 7 13 9Z"/><circle class="core" cx="17" cy="17" r="3"/></svg>';document.body.append(cursor);
 let x=innerWidth/2,y=innerHeight/2,tx=x,ty=y,px=x,py=y,raf=0,last=0;
 function animate(t){x+=(tx-x)*.36;y+=(ty-y)*.36;cursor.style.transform=`translate3d(${x-17}px,${y-17}px,0)`;if(t-last>65&&Math.hypot(tx-px,ty-py)>8){const dot=document.createElement('i');dot.className='cursor-trail';dot.style.left=px+'px';dot.style.top=py+'px';document.body.append(dot);setTimeout(()=>dot.remove(),520);px=tx;py=ty;last=t}raf=requestAnimationFrame(animate)}
 document.addEventListener('mousemove',e=>{tx=e.clientX;ty=e.clientY;if(!raf)raf=requestAnimationFrame(animate)});
 document.querySelectorAll('a,button,.project,.entry').forEach(el=>{el.addEventListener('mouseenter',()=>cursor.classList.add('active'));el.addEventListener('mouseleave',()=>cursor.classList.remove('active'))});
})();
