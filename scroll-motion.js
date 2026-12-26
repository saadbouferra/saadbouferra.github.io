"use strict";
(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const hero=document.querySelector('.hero');let frame=0,px=0,py=0;
 if(hero&&!matchMedia('(pointer: coarse)').matches){hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;if(!frame)frame=requestAnimationFrame(()=>{hero.style.setProperty('--hero-x',`${px*18}px`);hero.style.setProperty('--hero-y',`${py*14}px`);frame=0})});hero.addEventListener('pointerleave',()=>{hero.style.setProperty('--hero-x','0px');hero.style.setProperty('--hero-y','0px')})}
 const reveal=document.querySelectorAll('.section-top,.archive-panel,.project-grid,.about,.connect,.overview');reveal.forEach(el=>el.classList.add('scroll-reveal'));
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target)}}),{threshold:.12});reveal.forEach(el=>observer.observe(el));
})();
