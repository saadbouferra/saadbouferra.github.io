"use strict";
const $=s=>document.querySelector(s);
let data=null, kind="writeups", index=-1, dirty=false;
const slug=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const status=message=>{$("#status").textContent=message;};
async function api(url,body) {
  const response=await fetch(url,body===undefined?{}:{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)
  });
  const result=await response.json();
  if(!response.ok) throw new Error(result.error || "Request failed");
  return result;
}
function mayLeave() {return !dirty || confirm("Discard unsaved changes?");}
function clearEditor() {
  index=-1;dirty=false;
  $("#editor-form").hidden=true;
  $("#settings-form").hidden=kind!=="settings";
  $("#editor-empty").hidden=kind==="settings";
}
function renderList() {
  const list=$("#list");list.replaceChildren();
  if(kind==="settings") return;
  data[kind].forEach((item,i)=>{
    const button=document.createElement("button");
    button.type="button";button.textContent=item.title;
    button.classList.toggle("active",i===index);
    button.addEventListener("click",()=>{if(mayLeave()) edit(i);});
    list.append(button);
  });
}
function edit(i) {
  index=i;dirty=false;
  const item=i<0?{}:data[kind][i];
  $("#editor-empty").hidden=true;$("#settings-form").hidden=true;$("#editor-form").hidden=false;
  $("#editor-title").textContent=i<0?"New entry":"Edit entry";
  $("#entry-kind").textContent=kind==="writeups"?"WRITEUP":"PORTFOLIO";
  $("#title").value=item.title || "";
  $("#category").value=item.category || "";
  $("#date").value=item.date || new Date().toISOString().slice(0,10);
  $("#type").value=item.type || "PROJECT";
  $("#summary").value=item.summary || "";
  BlockEditor.load(item.blocks || []);
  const isWriteup=kind==="writeups";
  $("#category-label").hidden=!isWriteup;$("#date-label").hidden=!isWriteup;$("#type-label").hidden=isWriteup;
  $("#category").required=isWriteup;$("#date").required=isWriteup;$("#type").required=!isWriteup;
  $("#delete").hidden=i<0;
  renderList();status("");
  if(i<0) $("#title").focus();
}
function selectKind(next) {
  if(!mayLeave()) return;
  kind=next;clearEditor();
  document.querySelectorAll("[data-kind]").forEach(b=>b.classList.toggle("active",b.dataset.kind===kind));
  $("#new").hidden=kind==="settings";
  $("#new").textContent=kind==="writeups"?"+ New writeup":"+ New project";
  $("#list").hidden=kind==="settings";
  if(kind==="settings") fillSettings();
  renderList();status("");
}
async function commit(next) {
  await api("/api/content",next);
  data=next;dirty=false;
}
$("#editor-form").addEventListener("input",()=>{dirty=true;});
$("#settings-form").addEventListener("input",()=>{dirty=true;});
document.addEventListener("blocks-change",()=>{dirty=true;});
$("#editor-form").addEventListener("submit",async e=>{
  e.preventDefault();
  let blocks;try {blocks=BlockEditor.collect();} catch(error){status(error.message);return;}
  const item={title:$("#title").value.trim(),summary:$("#summary").value.trim(),blocks};
  const previous=index<0?null:data[kind][index];
  item.id=previous?(previous.id || slug(previous.title)):(slug(item.title) || "entry-"+Date.now().toString(36));
  if(kind==="writeups") {item.category=$("#category").value.trim();item.date=$("#date").value;}
  else item.type=$("#type").value.trim();
  const next=structuredClone(data);
  const savedIndex=index<0?next[kind].length:index;
  next[kind][savedIndex]=item;
  try {await commit(next);edit(savedIndex);status("Saved successfully.");}
  catch(error){status(error.message);}
});
$("#delete").addEventListener("click",async()=>{
  if(index<0 || !confirm("Delete this entry permanently?")) return;
  const next=structuredClone(data);next[kind].splice(index,1);
  try {await commit(next);clearEditor();renderList();status("Entry deleted.");}
  catch(error){status(error.message);}
});
$("#new").addEventListener("click",()=>{if(mayLeave()) edit(-1);});
document.querySelectorAll("[data-kind]").forEach(b=>b.addEventListener("click",()=>selectKind(b.dataset.kind)));
function fillSettings() {
  const s=data.settings;
  $("#site-name").value=s.name;$("#tagline").value=s.tagline;$("#bio").value=s.bio;
  $("#accent").value=s.accent || "lime";$("#motion").value=s.motion===false?"off":"on";
  const host=$("#social-settings");host.replaceChildren();
  s.socials.forEach((social,i)=>{
    const group=document.createElement("div");group.className="social-field";
    const heading=document.createElement("h3");heading.textContent=social.platform;group.append(heading);
    for(const [field,label,type] of [["handle","Display handle","text"],["url","Profile URL","url"]]) {
      const wrap=document.createElement("label");wrap.textContent=label;
      const input=document.createElement("input");input.id="social-"+i+"-"+field;
      input.type=type;input.required=true;input.value=social[field];wrap.append(input);group.append(wrap);
    }
    host.append(group);
  });
}
$("#settings-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const next=structuredClone(data);
  next.settings.name=$("#site-name").value.trim();
  next.settings.tagline=$("#tagline").value.trim();
  next.settings.bio=$("#bio").value.trim();
  next.settings.accent=$("#accent").value;next.settings.motion=$("#motion").value==="on";
  next.settings.socials.forEach((s,i)=>{
    s.handle=$("#social-"+i+"-handle").value.trim();
    s.url=$("#social-"+i+"-url").value.trim();
  });
  try {await commit(next);status("Profile saved.");}
  catch(error){status(error.message);}
});
$("#login-form").addEventListener("submit",async e=>{
  e.preventDefault();
  try {await api("/api/login",{token:$("#token").value});$("#token").value="";await start();}
  catch(error){status(error.message);}
});
async function start() {
  try {
    data=await api("/api/content");
    $("#login").hidden=true;$("#workspace").hidden=false;
    selectKind("writeups");
    const params=new URLSearchParams(location.search), target=params.get("kind");
    if(["writeups","projects","settings"].includes(target)) {
      selectKind(target);
      if(target!=="settings") {const i=data[target].findIndex(x=>(x.id || slug(x.title))===params.get("id"));if(i>=0)edit(i);}
    }
    status("");
  } catch {$("#login").hidden=false;$("#workspace").hidden=true;status("");}
}
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue="";}});
start();
