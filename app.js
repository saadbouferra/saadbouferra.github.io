const $ = selector => document.querySelector(selector);
const make = (tag, className = "", text = "") => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};
const ns = "http://www.w3.org/2000/svg";
function svgElement(tag, attributes) {
  const node = document.createElementNS(ns, tag);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}
function drawStructure() {
  const svg = $("#structure");
  const project = (x, y, z) => [220 + (x - y) * 1.05, 194 + (x + y) * .40 - z];
  function line(a, b, color, opacity = 1) {
    const p = project(...a), q = project(...b);
    svg.append(svgElement("line", {x1:p[0], y1:p[1], x2:q[0], y2:q[1], stroke:color, "stroke-width":1.15, opacity}));
  }
  const green = "#bce965", purple = "#a99aff";
  for (let z = 0; z <= 112; z += 16) {
    const d = 58;
    for (let k = -d; k <= d; k += 14.5) {
      line([-d,k,z],[d,k,z],green,.42);
      line([k,-d,z],[k,d,z],green,.42);
    }
    const corners = [[-d,-d,z],[d,-d,z],[d,d,z],[-d,d,z]];
    corners.forEach((p,i) => line(p,corners[(i+1)%4],green,.9));
  }
  for (const x of [-58,58]) for (const y of [-58,58]) line([x,y,0],[x,y,112],green,.85);
  for (let z = 15; z <= 145; z += 26) {
    const d = 20;
    const corners = [[-d,-d,z],[d,-d,z],[d,d,z],[-d,d,z]];
    corners.forEach((p,i) => line(p,corners[(i+1)%4],purple,.95));
  }
  for (const x of [-20,20]) for (const y of [-20,20]) line([x,y,15],[x,y,145],purple,.9);
  line([0,0,-26],[0,0,160],purple,.7);
}
function projectArt(alternate) {
  const box = make("div", "project-art" + (alternate ? " alt" : ""));
  const svg = svgElement("svg", {viewBox:"0 0 110 90", "aria-hidden":"true"});
  const color = alternate ? "#b7aaff" : "#c6f36a";
  for (let i=0;i<6;i++) {
    const y=15+i*8;
    svg.append(svgElement("path",{d:"M 55 " + y + " l 31 15 -31 15 -31 -15 Z",fill:"none",stroke:color,"stroke-width":1,opacity:.5+i*.08}));
  }
  box.append(svg);
  return box;
}
const reader = $("#reader");
const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const itemKey = item => item.id || slug(item.title);
let analyticsReady=false;
let manageReady=false;
let viewCounts={};
function block(text) {
  const image=text.match(/^!\[([^\]]*)\]\((media\/[a-f0-9]{32}\.(?:png|jpg|webp|gif))\)$/);
  if(image) {
    const figure=make("figure","article-image");
    const img=document.createElement("img");
    img.src=image[2];img.alt=image[1];img.loading="lazy";
    figure.append(img);
    return figure;
  }
  if (text.startsWith("## ")) return make("h3","",text.slice(3));
  if (text.startsWith("```")) {
    const pre = make("pre");
    pre.append(make("code","",text.replace(/^```[^\n]*\n?/,"").replace(/\n?```$/,"")));
    return pre;
  }
  if (text.startsWith("- ")) {
    const ul = make("ul");
    text.split("\n").forEach(item => ul.append(make("li","",item.replace(/^- /,""))));
    return ul;
  }
  return make("p","",text);
}
function openItem(item, kind, update = true) {
  const article = $("#article");
  article.replaceChildren(make("h2","",item.title), make("p","entry-date",item.category || item.type),
    ...item.blocks.map(block));
  if(kind==="writeup" && analyticsReady) {
    article.insertBefore(make("p","reader-views",(viewCounts[itemKey(item)] || 0) + " unique views"),article.children[2] || null);
  }
  if (!reader.open) reader.showModal();
  if (update) location.hash = kind + "/" + slug(item.title);
}
function followLink() {
  const match = location.hash.match(/^#(writeup|project)\/(.+)$/);
  if (match) {
    if(match[1]==="writeup") {
      location.replace("writeup.html?id="+encodeURIComponent(match[2]));
      return;
    }
    const items = match[1] === "writeup" ? writeups : projects;
    const item = items.find(x => itemKey(x) === match[2]);
    if (item) {
      openItem(item,match[1],false);
      if(match[1]==="writeup" && analyticsReady) recordView(match[2]);
    }
  } else if (reader.open) reader.close();
  updateNav();
}
function closeReader() {
  if (/^#(writeup|project)\//.test(location.hash)) {
    history.replaceState(null,"",location.hash.startsWith("#project/") ? "#portfolio" : "#writeups");
  }
}
$("#close").addEventListener("click",() => reader.close());
reader.addEventListener("close",closeReader);
reader.addEventListener("click",e => { if(e.target === reader) reader.close(); });
window.addEventListener("hashchange",followLink);
function renderProjects() {
  const host = $("#projects");
  host.replaceChildren();
  projects.forEach((item,index) => {
    const button = make("a","project");
    button.href = "#project/" + itemKey(item);
    const copy = make("div");
    copy.append(make("span","project-type",item.type),make("h3","",item.title),make("p","",item.summary));
    button.append(projectArt(index%2),copy);
    mountItem(host,button,"projects",item);
  });
}
function mountItem(host,link,kind,item) {
  if(!manageReady) {host.append(link);return;}
  const row=make("div","managed-row");
  row.append(link,SiteManage.actions(kind,item,()=>location.reload()));
  host.append(row);
}
const categories = ["All",...new Set(writeups.map(item => item.category))];
let selected = "All";
function renderFilters() {
  const host = $("#filters");
  host.replaceChildren();
  categories.forEach(category => {
    const button = make("button","filter" + (selected===category?" active":""),category);
    button.setAttribute("aria-pressed",String(selected===category));
    button.addEventListener("click",()=>{selected=category;renderFilters();renderEntries();});
    host.append(button);
  });
}
function dateLabel(date) {
  return new Date(date+"T12:00:00").toLocaleDateString("en",{month:"short",day:"numeric",year:"numeric"});
}
function renderEntries() {
  const query = $("#search").value.trim().toLowerCase();
  const matches = writeups.filter(item =>
    (selected==="All" || selected===item.category) &&
    [item.title,item.category,item.summary,...item.blocks].join(" ").toLowerCase().includes(query)
  ).sort((a,b)=>b.date.localeCompare(a.date));
  const host = $("#entries");
  host.replaceChildren();
  matches.forEach(item => {
    const button = make("a","entry");
    button.href = "writeup.html?id=" + encodeURIComponent(itemKey(item));
    const copy = make("div");
    copy.append(make("h3","",item.title),make("p","",item.summary));
    const right = make("div","entry-right");
    if(analyticsReady) right.append(make("span","view-count",(viewCounts[itemKey(item)] || 0)+" views"));
    right.append(make("span","entry-tag",item.category),make("span","arrow","↗"));
    button.append(copy,make("span","entry-date",dateLabel(item.date)),right);
    mountItem(host,button,"writeups",item);
  });
  $("#count").textContent = matches.length + " / " + writeups.length + " entries";
  $("#empty").hidden = matches.length > 0;
}
$("#search").addEventListener("input",renderEntries);
$("#share").addEventListener("click",async () => {
  const status = $("#share-status");
  try {
    await navigator.clipboard.writeText(location.href);
    status.textContent = "Link copied.";
  } catch {
    status.textContent = "Copy the link from your address bar.";
  }
  setTimeout(() => { status.textContent = ""; },3000);
});
document.addEventListener("keydown",event => {
  if (event.key === "/" && !reader.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    event.preventDefault();
    $("#writeups").scrollIntoView();
    $("#search").focus({preventScroll:true});
  }
});
function updateNav() {
  const hash = location.hash.slice(1);
  const active = hash.startsWith("writeup/") ? "writeups" : hash.startsWith("project/") ? "portfolio" : hash || "home";
  document.querySelectorAll("[data-nav]").forEach(link => {
    link.classList.toggle("active",link.dataset.nav===active);
    if(link.dataset.nav===active) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
}
function renderOverview() {
  const recent = $("#recent-links");
  [...writeups].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).forEach(item => {
    const link = make("a","overview-link",item.title);
    link.href = "writeup.html?id=" + encodeURIComponent(itemKey(item));
    recent.append(link);
  });
  const categoryHost = $("#category-links");
  categories.filter(c=>c!=="All").forEach(category => {
    const link = make("a","overview-link",category);
    link.href = "#writeups";
    link.addEventListener("click",()=>{selected=category;$("#search").value="";renderFilters();renderEntries();});
    categoryHost.append(link);
  });
}
function applySettings() {
  if(typeof siteSettings==="undefined") return;
  const s=siteSettings;
  document.body.dataset.accent=s.accent || "lime";
  document.title=s.name+" — Portfolio & Writeups";
  document.querySelector(".brand > span:last-child").textContent=s.name;
  document.querySelector(".brand").setAttribute("aria-label",s.name+" home");
  const parts=s.name.trim().split(/\s+/);
  const h1=document.querySelector(".hero h1");
  h1.replaceChildren(document.createTextNode(parts.length>1?parts.slice(0,-1).join(" ")+" ": ""));
  h1.append(make("span","",parts.length>1?parts.at(-1)+".":s.name+"."));
  document.querySelector(".hero-copy p").textContent=s.tagline;
  document.querySelector(".about > p").textContent=s.bio;
  document.querySelector(".footer-inner > span").firstChild.textContent=s.name+" ";
  s.socials.forEach(social=>{
    const link=[...document.querySelectorAll(".social")].find(a=>a.querySelector("strong").textContent===social.platform);
    if(!link) return;
    try {const url=new URL(social.url);if(url.protocol==="https:") link.href=url.href;} catch {}
    link.querySelector("small").textContent=social.handle;
  });
}
async function recordView(id) {
  try {
    const response=await fetch("/api/view",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug:id})});
    if(!response.ok) return;
    const result=await response.json();viewCounts[id]=result.views;
    renderEntries();
    const label=$("#article .reader-views");
    if(label && location.hash==="#writeup/"+id) label.textContent=result.views+" unique views";
  } catch {}
}
async function initAnalytics() {
  if(!/^https?:$/.test(location.protocol)) return;
  try {
    const runtime=await fetch("/api/runtime");
    if(!runtime.ok) return;
    const info=await runtime.json();
    if(!info.server) return;
    manageReady=Boolean(info.admin);
    if(manageReady) {
      $("#hero-edit").append(SiteManage.profileLink());
      $("#about-edit").append(SiteManage.profileLink());
      renderProjects();
    }
    const response=await fetch("/api/stats");
    if(!response.ok) return;
    viewCounts=await response.json();analyticsReady=true;
    $("#admin-link").hidden=false;$("#admin-shortcut").hidden=false;
    $("#views-note").hidden=false;
    renderEntries();
    const match=location.hash.match(/^#writeup\/(.+)$/);
    if(match) {
      const item=writeups.find(w=>itemKey(w)===match[1]);
      if(item) {openItem(item,"writeup",false);recordView(match[1]);}
    }
  } catch {}
}
function animateRain() {
  const canvas = $("#rain");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const glyphs = "01ABCDEF<>[]{}:+*";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const motion=typeof siteSettings==="undefined" || siteSettings.motion!==false;
  const rainColor=getComputedStyle(document.body).getPropertyValue("--rain-color").trim() || "#9bb65d";
  let columns = [], width = 0, height = 0, frame = 0, last = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    columns = Array.from({length:Math.ceil(width/17)},()=>({
      y:Math.random()*(height+240), speed:1+Math.random()*2,
      color:Math.random()>.76?"#7896be":rainColor
    }));
    if (reduced.matches || !motion) draw(false);
  }
  function draw(move) {
    ctx.clearRect(0,0,width,height);
    ctx.font = "12px Consolas, monospace";
    columns.forEach((column,index)=>{
      const x=index*17+3;
      ctx.fillStyle=column.color;
      for(let j=0;j<15;j++){
        const y=column.y-j*16;
        if(y<0||y>height) continue;
        ctx.globalAlpha=(1-j/15)*.78;
        const n=(index*19+j*7+Math.floor(frame/4))%glyphs.length;
        ctx.fillText(glyphs[n],x,y);
      }
      if(move) {
        column.y+=column.speed*3;
        if(column.y>height+240) column.y=-Math.random()*180;
      }
    });
    ctx.globalAlpha=1;
  }
  function tick(time) {
    if(motion && !reduced.matches && !document.hidden && time-last>65) {
      frame++; draw(true); last=time;
    }
    if(motion && !reduced.matches) requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  if(motion && !reduced.matches) requestAnimationFrame(tick);
}
$("#year").textContent = new Date().getFullYear();
applySettings();
animateRain();
renderOverview();
renderProjects();
renderFilters();
renderEntries();
followLink();
initAnalytics();
