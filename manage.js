"use strict";
window.SiteManage = {
  async available() {
    if(!/^https?:$/.test(location.protocol)) return false;
    try {
      const response=await fetch("/api/runtime");
      if(!response.ok) return false;
      return Boolean((await response.json()).admin);
    } catch {return false;}
  },
  key(item) {return item.id || item.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");},
  actions(kind,item,afterDelete) {
    const box=document.createElement("div");box.className="manage-actions";
    const edit=document.createElement("a");edit.textContent="Edit";edit.href="/admin?kind="+kind+"&id="+encodeURIComponent(this.key(item));
    const del=document.createElement("button");del.type="button";del.textContent="Delete";
    del.addEventListener("click",async()=>{
      if(!confirm("Delete “"+item.title+"” permanently?"))return;
      try {
        const response=await fetch("/api/content");
        if(!response.ok)throw Error("Sign in to admin first.");
        const data=await response.json();
        data[kind]=data[kind].filter(x=>this.key(x)!==this.key(item));
        const save=await fetch("/api/content",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
        if(!save.ok)throw Error((await save.json()).error || "Delete failed");
        afterDelete();
      } catch(error){alert(error.message);}
    });
    box.append(edit,del);return box;
  },
  profileLink() {
    const link=document.createElement("a");link.className="inline-profile-edit";link.href="/admin?kind=settings";link.textContent="Edit profile";return link;
  }
};
