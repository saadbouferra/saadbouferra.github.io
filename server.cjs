"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const root = __dirname;
const host = process.env.HOST || "127.0.0.1";
const local = host === "127.0.0.1" || host === "localhost" || host === "::1";
const token = process.env.ADMIN_TOKEN || "";
if (!local && token.length < 24) throw new Error("Set ADMIN_TOKEN to a long random value before exposing the server.");
const port = Number(process.env.PORT || 4173);
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, ".data"));
fs.mkdirSync(dataDir,{recursive:true});
const secretFile = path.join(dataDir,"analytics-key");
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile,crypto.randomBytes(32),{mode:0o600,flag:"wx"});
const secret = fs.readFileSync(secretFile);
const mac = value => crypto.createHmac("sha256",secret).update(value).digest("hex");
const contentFile = local ? path.join(root,"content.json") : path.join(dataDir,"content.json");
const statsFile = path.join(dataDir,"views.json");
const mediaDir = path.join(local ? root : dataDir,"media");
function readJson(file, fallback) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,"utf8").replace(/^\uFEFF/,"")) : fallback;
}
function writeJson(file, data) {
  const temp = file + ".tmp";
  fs.writeFileSync(temp,JSON.stringify(data,null,2)+"\n",{mode:0o600});
  fs.renameSync(temp,file);
}
function publishLocalContent() {
  execFileSync("git",["add","content.json","content.js","media"],{cwd:root,stdio:"ignore"});
  try { execFileSync("git",["diff","--cached","--quiet"],{cwd:root,stdio:"ignore"}); return; }
  catch {}
  execFileSync("git",["-c","user.name=Saad Bouferra","-c","user.email=saadbouferra@users.noreply.github.com","commit","-m","Update portfolio content"],{cwd:root,stdio:"ignore"});
  execFileSync("git",["push","origin","main"],{cwd:root,stdio:"ignore",timeout:60000});
}
let content = readJson(contentFile,readJson(path.join(root,"content.json"),{projects:[],writeups:[]}));
let stats = readJson(statsFile,{});
const sessions = new Map();
const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function equal(a,b) {
  const x=crypto.createHash("sha256").update(String(a)).digest();
  const y=crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x,y);
}
function cookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map(x=>x.trim().split("=")).filter(x=>x.length===2));
}
function cookie(name,value,age) {
  const secure = process.env.COOKIE_SECURE === "1" ? "; Secure" : "";
  return name+"="+value+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+age+secure;
}
function session(res) {
  const id=crypto.randomBytes(32).toString("hex");
  sessions.set(id,Date.now()+12*3600*1000);
  res.setHeader("Set-Cookie",[cookie("sb_session",id,43200),cookie("sb_owner",mac("owner"),31536000)]);
}
function authenticated(req) {
  const expiry=sessions.get(cookies(req).sb_session);
  return Boolean(expiry && expiry>Date.now());
}
function owner(req) { return equal(cookies(req).sb_owner || "",mac("owner")); }
function ip(req) {
  let address=req.socket.remoteAddress || "";
  if (process.env.TRUST_PROXY === "1" && req.headers["x-forwarded-for"]) {
    address=String(req.headers["x-forwarded-for"]).split(",").at(-1).trim();
  }
  return address.replace(/^::ffff:/,"");
}
const excluded = new Set((process.env.OWNER_IPS || "").split(",").map(x=>x.trim().replace(/^::ffff:/,"")).filter(Boolean));
function json(res,status,body) {
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
  res.end(JSON.stringify(body));
}
function file(res,name,type) {
  const p=path.join(root,name);
  if (!fs.existsSync(p)) return json(res,404,{error:"Not found"});
  res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});
  fs.createReadStream(p).pipe(res);
}
function script(data) {
  return "/* Generated from content.json */\nconst projects = "+JSON.stringify(data.projects,null,2)+";\nconst writeups = "+JSON.stringify(data.writeups,null,2)+";\nconst siteSettings = "+JSON.stringify(data.settings,null,2)+";\n";
}
function validate(data) {
  if (!data || !Array.isArray(data.projects) || !Array.isArray(data.writeups)) return false;
  const s=data.settings;
  if(!s || typeof s.name!=="string" || !s.name.trim() || s.name.length>100 ||
    (s.accent!==undefined && !["lime","cyan","violet"].includes(s.accent)) ||
    (s.motion!==undefined && typeof s.motion!=="boolean") ||
    typeof s.tagline!=="string" || s.tagline.length>300 ||
    typeof s.bio!=="string" || s.bio.length>2000 || !Array.isArray(s.socials) ||
    s.socials.length!==3 || s.socials.some(x=>!x || !["Instagram","GitHub","LinkedIn"].includes(x.platform) ||
      typeof x.handle!=="string" || x.handle.length>100 || typeof x.url!=="string" || !/^https:\/\//i.test(x.url))) return false;
  for (const [kind,items] of Object.entries({projects:data.projects,writeups:data.writeups})) {
    if(items.length>1000) return false;
    const seen=new Set(), ids=new Set();
    for(const item of items) {
      if(!item || typeof item.title!=="string" || !item.title.trim() || item.title.length>160 ||
        typeof item.summary!=="string" || item.summary.length>1000 ||
        !Array.isArray(item.blocks) || item.blocks.some(b=>typeof b!=="string" || b.length>100000)) return false;
      const id=item.title.trim().toLowerCase();
      if(seen.has(id)) return false;
      seen.add(id);
      if(item.id!==undefined && (typeof item.id!=="string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id))) return false;
      const key=item.id || slug(item.title);
      if(!key) return false;
      if(ids.has(key)) return false;
      ids.add(key);
      if(kind==="writeups" && (typeof item.category!=="string" || !item.category.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(item.date))) return false;
      if(kind==="projects" && typeof item.type!=="string") return false;
    }
  }
  return true;
}
async function body(req) {
  let size=0, chunks=[];
  for await(const chunk of req) {
    size+=chunk.length;
    if(size>5*1024*1024) throw new Error("Request too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
function sameOrigin(req) {
  try {
    const origin=new URL(req.headers.origin || "");
    return origin.host===req.headers.host && ["http:","https:"].includes(origin.protocol);
  } catch { return false; }
}
const loginAttempts = new Map();
const server=http.createServer(async (req,res)=>{
  try {
    if(local && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || "")) return json(res,403,{error:"Invalid host"});
    const url=new URL(req.url,"http://localhost");
    const route=url.pathname;
    if(req.method==="POST" && (!sameOrigin(req) || !String(req.headers["content-type"] || "").startsWith("application/json"))) {
      return json(res,403,{error:"Invalid request"});
    }
    if(route==="/api/runtime" && req.method==="GET") return json(res,200,{server:true,admin:authenticated(req)});
    if(route==="/admin" && req.method==="GET") {
      if(local && !authenticated(req)) session(res);
      return file(res,"admin-local.html","text/html; charset=utf-8");
    }
    if(route==="/api/login" && req.method==="POST") {
      const address=ip(req);
      const attempt=loginAttempts.get(address) || {count:0,until:Date.now()+60000};
      if(attempt.until<Date.now()) {attempt.count=0;attempt.until=Date.now()+60000;}
      if(attempt.count>=10) return json(res,429,{error:"Try again later"});
      const input=await body(req);
      if(!token || !equal(input.token || "",token)) {
        attempt.count++;loginAttempts.set(address,attempt);
        return json(res,401,{error:"Invalid access token"});
      }
      loginAttempts.delete(address);session(res);return json(res,200,{ok:true});
    }
    if(route==="/api/content") {
      if(!authenticated(req)) return json(res,401,{error:"Sign in required"});
      if(req.method==="GET") return json(res,200,content);
      if(req.method==="POST") {
        const incoming=await body(req);
        if(!validate(incoming)) return json(res,400,{error:"Invalid content or duplicate titles"});
        if(!local) fs.mkdirSync(dataDir,{recursive:true});
        writeJson(contentFile,incoming);
        if(local) fs.writeFileSync(path.join(root,"content.js"),script(incoming),"utf8");
        content=incoming;
        if(local) {
          try { publishLocalContent(); }
          catch { return json(res,503,{error:"Saved locally, but publishing to GitHub failed. Check that GitHub credentials are available, then save again."}); }
        }
        return json(res,200,{ok:true});
      }
    }
    if(route==="/api/media" && req.method==="POST") {
      if(!authenticated(req)) return json(res,401,{error:"Sign in required"});
      const input=await body(req);
      const bytes=Buffer.from(String(input.data || ""),"base64");
      if(bytes.length>3*1024*1024 || bytes.length<12) return json(res,400,{error:"Image must be under 3 MB"});
      let ext="";
      if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) ext="png";
      else if(bytes[0]===255 && bytes[1]===216 && bytes[2]===255) ext="jpg";
      else if(bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WEBP") ext="webp";
      else if(["GIF87a","GIF89a"].includes(bytes.toString("ascii",0,6))) ext="gif";
      if(!ext) return json(res,400,{error:"Use PNG, JPEG, WebP or GIF"});
      fs.mkdirSync(mediaDir,{recursive:true});
      const name=crypto.randomBytes(16).toString("hex")+"."+ext;
      fs.writeFileSync(path.join(mediaDir,name),bytes);
      return json(res,200,{url:"media/"+name});
    }
    const mediaMatch=route.match(/^\/media\/([a-f0-9]{32}\.(png|jpg|webp|gif))$/);
    if(mediaMatch && req.method==="GET") {
      const location=path.join(mediaDir,mediaMatch[1]);
      if(!fs.existsSync(location)) return json(res,404,{error:"Not found"});
      const types={png:"image/png",jpg:"image/jpeg",webp:"image/webp",gif:"image/gif"};
      res.writeHead(200,{"Content-Type":types[mediaMatch[2]],"X-Content-Type-Options":"nosniff"});
      return fs.createReadStream(location).pipe(res);
    }
    if(route==="/api/stats" && req.method==="GET") {
      return json(res,200,Object.fromEntries(content.writeups.map(w=>{
        const id=w.id || slug(w.title);return [id,(stats[id] || []).length];
      })));
    }
    if(route==="/api/view" && req.method==="POST") {
      const input=await body(req);
      const id=String(input.slug || "");
      if(!content.writeups.some(w=>(w.id || slug(w.title))===id)) return json(res,404,{error:"Unknown writeup"});
      if(!local && !owner(req) && !authenticated(req) && !excluded.has(ip(req))) {
        const fingerprint=mac("view:"+ip(req));
        const list=stats[id] || [];
        if(!list.includes(fingerprint)) {
          stats[id]=[...list,fingerprint];
          writeJson(statsFile,stats);
        }
      }
      return json(res,200,{views:(stats[id] || []).length});
    }
    if(route==="/content.js" && req.method==="GET") {
      res.writeHead(200,{"Content-Type":"text/javascript; charset=utf-8","Cache-Control":"no-cache"});
      return res.end(script(content));
    }
    const files={
      "/":["index.html","text/html; charset=utf-8"],
      "/index.html":["index.html","text/html; charset=utf-8"],
      "/writeup.html":["writeup.html","text/html; charset=utf-8"],
      "/saad-mark.jpg":["saad-mark.jpg","image/jpeg"],
      "/article.js":["article.js","text/javascript; charset=utf-8"],
      "/manage.js":["manage.js","text/javascript; charset=utf-8"],
      "/intro.js":["intro.js","text/javascript; charset=utf-8"],
      "/styles.css":["styles.css","text/css; charset=utf-8"],
      "/app.js":["app.js","text/javascript; charset=utf-8"],
        "/pointer.js":["pointer.js","text/javascript; charset=utf-8"],
        "/scroll-motion.js":["scroll-motion.js","text/javascript; charset=utf-8"],
      "/admin.js":["admin-local.js","text/javascript; charset=utf-8"],
      "/blocks.js":["blocks.js","text/javascript; charset=utf-8"],
      "/admin.css":["admin-local.css","text/css; charset=utf-8"]
    };
    if(req.method==="GET" && files[route]) return file(res,...files[route]);
    return json(res,404,{error:"Not found"});
  } catch(error) {
    console.error(error.message);
    if(!res.headersSent) json(res,400,{error:"Request could not be processed"});
    else res.end();
  }
});
server.listen(port,host,()=>console.log("Saad Bouferra site at http://"+host+":"+port+"  |  Admin /admin"));






