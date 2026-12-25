"use strict";
window.BlockEditor=(()=>{
  const host=()=>document.querySelector("#blocks");
  const fence=String.fromCharCode(96).repeat(3);
  const el=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
  const changed=()=>document.dispatchEvent(new Event("blocks-change"));
  const btn=(label,action,cls="")=>{const b=el("button",label,cls);b.type="button";b.addEventListener("click",action);return b;};
  function parse(text) {
    const image=text.match(/^!\[([^\]]*)\]\((media\/[a-f0-9]{32}\.(?:png|jpg|webp|gif))\)$/);
    if(image)return ["image",image[2],image[1]];
    if(text.startsWith("## "))return ["heading",text.slice(3)];
    if(text.startsWith(fence))return ["code",text.split("\n").slice(1,-1).join("\n")];
    if(text.startsWith("- "))return ["list",text.split("\n").map(x=>x.replace(/^- /,"")).join("\n")];
    if(text.startsWith("> "))return ["quote",text.slice(2)];
    return ["text",text];
  }
  async function upload(file) {
    if(file.size>3*1024*1024)throw Error("Image must be under 3 MB.");
    const dataUrl=await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
    });
    const response=await fetch("/api/media",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:String(dataUrl).split(",")[1]})});
    const result=await response.json();if(!response.ok)throw Error(result.error || "Upload failed");return result.url;
  }
  function add(type="text",value="",caption="",after=null,notify=true) {
    const card=el("div","","edit-block");card.dataset.type=type;
    const head=el("div","","block-tools"),label=el("strong",type.toUpperCase());
    const tools=el("div","","block-tools-right");
    tools.append(
      btn("↑",()=>{const prev=card.previousElementSibling;if(prev){host().insertBefore(card,prev);changed();}}),
      btn("↓",()=>{const next=card.nextElementSibling;if(next){host().insertBefore(next,card);changed();}}),
      btn("Remove",()=>{card.remove();changed();},"remove-block")
    );
    head.append(label,tools);card.append(head);
    if(type==="image") {
      card.dataset.url=value;
      const preview=el("img","","block-preview");preview.alt=caption || "Image";if(value)preview.src=value;else preview.hidden=true;
      const picker=el("input");picker.type="file";picker.accept="image/png,image/jpeg,image/webp,image/gif";
      const alt=el("input");alt.className="block-caption";alt.placeholder="Image caption / description";alt.value=caption || "";
      const state=el("span","","block-status");state.setAttribute("role","status");
      picker.addEventListener("change",async()=>{
        if(!picker.files[0])return;
        card.dataset.pending="true";state.textContent="Uploading…";
        try {const url=await upload(picker.files[0]);card.dataset.url=url;preview.src=url;preview.hidden=false;state.textContent="Image ready.";changed();}
        catch(error){state.textContent=error.message;}
        finally {delete card.dataset.pending;picker.value="";}
      });
      card.append(preview,picker,alt,state);
    } else {
      const input=el(type==="heading"?"input":"textarea","","block-value");
      if(type!=="heading")input.rows=type==="code"?7:4;
      input.placeholder={text:"Write a paragraph…",heading:"Section heading",code:"Code block",list:"One item per line",quote:"Quote"}[type] || "";
      input.value=value;card.append(input);
    }
    const insert=el("div","","insert-after");
    for(const [t,label] of [["text","+ Text"],["heading","+ Heading"],["image","+ Image"]]) {
      insert.append(btn(label,()=>add(t,"","",card)));
    }
    card.append(insert);
    if(after)host().insertBefore(card,after.nextElementSibling);else host().append(card);
    if(notify)changed();
    return card;
  }
  function load(blocks) {
    host().replaceChildren();
    (blocks.length?blocks:[""]).forEach(text=>{const [type,value,caption]=parse(text);add(type,value,caption,null,false);});
  }
  function collect() {
    const result=[];
    for(const card of host().children) {
      if(card.dataset.pending)throw Error("Wait for image upload to finish.");
      const type=card.dataset.type;
      if(type==="image") {
        const url=card.dataset.url,caption=card.querySelector(".block-caption").value.trim().replace(/[\[\]]/g,"");
        if(!url)throw Error("Choose an image or remove the empty image block.");
        result.push("!["+(caption || "Image")+"]("+url+")");continue;
      }
      const value=card.querySelector(".block-value").value.trim();if(!value)continue;
      if(type==="heading")result.push("## "+value);
      else if(type==="code")result.push(fence+"\n"+value+"\n"+fence);
      else if(type==="list")result.push(value.split("\n").map(x=>"- "+x.replace(/^- /,"")).join("\n"));
      else if(type==="quote")result.push("> "+value);
      else result.push(value);
    }
    if(!result.length)throw Error("Add at least one content block.");
    return result;
  }
  document.addEventListener("DOMContentLoaded",()=>{
    const toolbar=document.querySelector("#add-block");
    for(const [type,label] of [["text","+ Text"],["heading","+ Heading"],["image","+ Image"],["code","+ Code"],["list","+ List"],["quote","+ Quote"]]) {
      toolbar.append(btn(label,()=>add(type)));
    }
  });
  return {load,collect};
})();
