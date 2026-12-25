"use strict";
const $=s=>document.querySelector(s);
const key=item=>item.id || item.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const id=new URLSearchParams(location.search).get("id");
const entry=writeups.find(w=>key(w)===id);
const make=(tag,text="",className="")=>{const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;return node;};
function renderBlock(text,index) {
  const image=text.match(/^!\[([^\]]*)\]\((media\/[a-f0-9]{32}\.(?:png|jpg|webp|gif))\)$/);
  if(image) {
    const figure=make("figure","","article-image"),img=document.createElement("img");
    img.src=image[2];img.alt=image[1];img.loading="lazy";figure.append(img);
    if(image[1] && image[1]!=="Image") figure.append(make("figcaption",image[1]));
    return figure;
  }
  if(text.startsWith("## ")) {const h=make("h2",text.slice(3));h.id="section-"+index;return h;}
  if(text.startsWith("```")) {
    const pre=make("pre"),code=make("code",text.replace(/^```[^\n]*\n?/,"").replace(/\n?```$/,""));
    pre.append(code);return pre;
  }
  if(text.startsWith("- ")) {
    const list=make("ul");text.split("\n").forEach(line=>list.append(make("li",line.replace(/^- /,""))));return list;
  }
  if(text.startsWith("> ")) return make("blockquote",text.slice(2));
  return make("p",text);
}
function render() {
  if(!entry) {
    $("#article-title").textContent="Writeup not found";
    $("#article-summary").textContent="Return to the archive to choose another article.";
    return;
  }
  document.title=entry.title+" — "+siteSettings.name;
  $("#article-title").textContent=entry.title;
  $("#article-summary").textContent=entry.summary;
  $("#article-author").textContent=siteSettings.name;
  $("#crumb-category").textContent=entry.category;
  $("#article-category").textContent=entry.category;
  $("#article-date").textContent=new Date(entry.date+"T12:00:00").toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"});
  const words=entry.blocks.join(" ").split(/\s+/).filter(Boolean).length;
  $("#read-time").textContent=Math.max(1,Math.ceil(words/200))+" min read";
  const reading=$("#reading"),toc=$("#toc");
  entry.blocks.forEach((text,i)=>{
    const node=renderBlock(text,i);reading.append(node);
    if(node.id) {const link=make("a",node.textContent);link.href="#"+node.id;toc.append(link);}
  });
  if(!toc.children.length) toc.append(make("span","No sections"));
  const related=$("#related");
  writeups.filter(w=>key(w)!==id).slice(0,5).forEach(w=>{
    const link=make("a",w.title);link.href="writeup.html?id="+encodeURIComponent(key(w));related.append(link);
  });
  const share=make("button","Copy link","article-share");share.type="button";
  share.addEventListener("click",async()=>{
    try {await navigator.clipboard.writeText(location.href);share.textContent="Copied";}
    catch {share.textContent="Copy URL from address bar";}
    setTimeout(()=>share.textContent="Copy link",2500);
  });
  $("#article-actions").append(share);
}
async function connect() {
  if(!entry || !/^https?:$/.test(location.protocol))return;
  try {
    const response=await fetch("/api/runtime");
    if(!response.ok)return;
    const runtime=await response.json();if(!runtime.server)return;
    const view=await fetch("/api/view",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug:id})});
    if(view.ok) {const result=await view.json();$("#article-views").textContent=result.views+" views";}
    if(runtime.admin) $("#article-actions").append(SiteManage.actions("writeups",entry,()=>location.href="index.html#writeups"));
  } catch {}
}
document.body.dataset.accent=siteSettings.accent || "lime";
$("#year").textContent=new Date().getFullYear();
render();connect();
