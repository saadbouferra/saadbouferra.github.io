"use strict";
if(!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  try {
    if(!sessionStorage.getItem("sb-intro")) {
      sessionStorage.setItem("sb-intro","1");
      const intro=document.createElement("div");intro.className="site-intro";intro.setAttribute("aria-hidden","true");
      const mark=document.createElement("span");mark.textContent="SB";intro.append(mark);
      document.body.append(intro);
      intro.addEventListener("animationend",()=>intro.remove(),{once:true});
      setTimeout(()=>intro.remove(),2100);
    }
  } catch {}
}
