
const cfg = window.NONI_CONFIG || {};
const sb = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

let state = {
  user: JSON.parse(localStorage.getItem("noni_user") || "null"),
  episodes: [],
  activeEpisode: null,
  tab: "story",
  locks: [],
  scenes: []
};

const $ = (s) => document.querySelector(s);
const app = $("#app");

function toast(msg){ const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),3200); }
function isAdmin(){ return state.user?.role === "admin"; }
function guardAdmin(){ if(!isAdmin()){ toast("الصلاحية غير متاحة للمصمم. الأدمن فقط."); return false; } return true; }

async function rpc(name, args){
  if(!sb) throw new Error("Supabase client is not configured.");
  const { data, error } = await sb.rpc(name, args || {});
  if(error) throw error;
  return data;
}

function render(){
  if(!state.user) return renderLogin();
  renderDashboard();
}

function renderLogin(){
  app.innerHTML = `
  <section class="login-wrap">
    <div class="login-card">
      <div class="hero">
        <div class="noni-orb"></div>
        <h1>عالم نوني<br/>Studio</h1>
        <p>سيستم إنتاج الحلقات، القصص، المشاهد، البرومبتات، والتوليد الصارم بالـ AI مع Master Locks ثابتة.</p>
        <div class="mascot"><span class="eye e1"></span><span class="eye e2"></span></div>
      </div>
      <div class="form">
        <h2>تسجيل الدخول</h2>
        <label>Username</label>
        <input id="username" class="input" value="admin" autocomplete="username"/>
        <label>Password</label>
        <input id="password" class="input" value="admin123" type="password" autocomplete="current-password"/>
        <button class="btn" id="loginBtn">دخول</button>
        <button class="btn alt" id="forgotBtn">نسيت كلمة المرور</button>
        <div id="forgotPanel" class="hidden">
          <hr/>
          <label>Username</label>
          <input id="resetUser" class="input" placeholder="admin"/>
          <button class="btn gold" id="getCodeBtn">احصل على Reset Code</button>
          <input id="resetCode" class="input" placeholder="Reset Code"/>
          <input id="newPass" class="input" placeholder="New Password" type="password"/>
          <button class="btn" id="resetBtn">تغيير كلمة المرور</button>
        </div>
        <p class="badge">Demo: admin/admin123 — designer/designer123</p>
      </div>
    </div>
  </section>`;
  $("#loginBtn").onclick = login;
  $("#forgotBtn").onclick = ()=>$("#forgotPanel").classList.toggle("hidden");
  $("#getCodeBtn").onclick = getResetCode;
  $("#resetBtn").onclick = resetPassword;
}

async function login(){
  const username = $("#username").value.trim();
  const password = $("#password").value;
  try{
    let user = null;
    if(sb){
      const rows = await rpc("app_login", { p_username: username, p_password: password });
      user = rows?.[0];
    }
    if(!user){
      if(username==="admin" && password==="admin123") user = {id:"local-admin",username:"admin",display_name:"Noni Admin",role:"admin"};
      if(username==="designer" && password==="designer123") user = {id:"local-designer",username:"designer",display_name:"Noni Designer",role:"designer"};
    }
    if(!user) return toast("بيانات الدخول غير صحيحة أو SQL Setup لم يتم تشغيله.");
    state.user = user; localStorage.setItem("noni_user", JSON.stringify(user));
    await loadAll(); render();
  }catch(e){ console.error(e); toast("Login Error: " + e.message); }
}

async function getResetCode(){
  try{
    const username = $("#resetUser").value.trim();
    if(!username) return toast("اكتب username");
    const code = await rpc("app_set_reset_code", { p_username: username });
    toast("Reset Code: " + code + " — في الإنتاج يتم إرساله بالإيميل.");
  }catch(e){ toast("Reset Error: "+e.message); }
}
async function resetPassword(){
  try{
    const ok = await rpc("app_reset_password", { p_username: $("#resetUser").value.trim(), p_code: $("#resetCode").value.trim(), p_new_password: $("#newPass").value });
    toast(ok ? "تم تغيير كلمة المرور" : "الكود غير صحيح أو منتهي");
  }catch(e){ toast("Reset Error: "+e.message); }
}

async function loadAll(){
  if(!sb){
    state.episodes = [{id:"local-1",title:"حلقة تجريبية — فقاعة نوني",description:"Demo",full_story:"نوني وموكا أمام بيت نوني فوق السحاب.",status:"idea"}];
    state.activeEpisode = state.episodes[0];
    state.scenes = [];
    return;
  }
  const [ep, locks] = await Promise.all([
    sb.from("episodes").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false}),
    sb.from("master_locks").select("*").order("lock_key")
  ]);
  if(ep.error) throw ep.error;
  if(locks.error) throw locks.error;
  state.episodes = ep.data || [];
  state.locks = locks.data || [];
  state.activeEpisode = state.activeEpisode || state.episodes[0] || null;
  await loadScenes();
}

async function loadScenes(){
  if(!sb || !state.activeEpisode){ state.scenes=[]; return; }
  const {data,error}=await sb.from("scenes").select("*").eq("episode_id",state.activeEpisode.id).order("scene_number");
  if(error) throw error;
  state.scenes=data||[];
}

function renderDashboard(){
  app.innerHTML = `
  <section class="page">
    <div class="topbar">
      <div class="brand"><div class="logo">💡</div><div><h2>NONI WORLD STUDIO</h2><span class="pill">${state.user.display_name} — ${state.user.role}</span></div></div>
      <div class="row">
        <button class="btn alt" id="changePass">تغيير كلمة المرور</button>
        <button class="btn danger" id="logout">خروج</button>
      </div>
    </div>
    <div class="grid">
      <aside class="panel">
        <div class="row"><h3>الحلقات</h3><button class="btn gold" id="addEpisode">+ حلقة</button></div>
        <div class="episodes">${state.episodes.map(ep=>`<div class="episode-card ${state.activeEpisode?.id===ep.id?'active':''}" data-id="${ep.id}"><b>${ep.title}</b><p>${ep.description||""}</p><span class="badge">${ep.status}</span></div>`).join("")}</div>
      </aside>
      <section class="panel">
        ${state.activeEpisode ? renderEpisode() : `<h2>لا توجد حلقات بعد</h2>`}
      </section>
    </div>
  </section>`;
  $("#logout").onclick=()=>{localStorage.removeItem("noni_user");state.user=null;render();};
  $("#changePass").onclick=changePassPrompt;
  $("#addEpisode").onclick=addEpisode;
  document.querySelectorAll(".episode-card").forEach(c=>c.onclick=async()=>{state.activeEpisode=state.episodes.find(e=>e.id===c.dataset.id);await loadScenes();render();});
  document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{state.tab=t.dataset.tab;render();});
  bindTabActions();
}

function renderEpisode(){
  const ep=state.activeEpisode;
  const tabs=[["story","القصة كاملة"],["characters","الشخصيات"],["scenes","المشاهد"],["prompts","البرومبتات"],["generate","توليد المشاهد"],["tasks","التاسكات"],["conversations","المحادثات"],["sources","Sources"],["locks","Master Locks"]];
  return `<div class="row"><h2>${ep.title}</h2><span class="badge">${ep.status}</span></div>
  <div class="tabs">${tabs.map(([k,v])=>`<button class="tab ${state.tab===k?'active':''}" data-tab="${k}">${v}</button>`).join("")}</div>
  <div id="tabBody">${tabContent()}</div>`;
}

function tabContent(){
  const ep=state.activeEpisode;
  if(state.tab==="story") return `<h3>القصة كاملة</h3><textarea id="fullStory">${ep.full_story||""}</textarea><button class="btn" id="saveStory">حفظ القصة</button><button class="btn gold" id="aiAnalyze">تحليل القصة وتوليد المشاهد</button>`;
  if(state.tab==="scenes"||state.tab==="generate") return `<div class="row"><h3>المشاهد</h3><button class="btn gold" id="addScene">+ مشهد</button></div><div class="cards">${state.scenes.map(sceneCard).join("")}</div>`;
  if(state.tab==="locks") return `<h3>Master Locks</h3>${state.locks.map(l=>`<div class="lock-box"><b>${l.title}</b><pre>${JSON.stringify(l.content,null,2)}</pre></div>`).join("")}`;
  return `<h3>${state.tab}</h3><p>هذا القسم جاهز للحفظ والتطوير داخل Supabase.</p><textarea placeholder="اكتب المحتوى هنا..."></textarea><button class="btn">حفظ</button>`;
}

function sceneCard(s){
  return `<article class="scene">
    <div class="row"><b>${s.scene_number}. ${s.title}</b><span class="badge">${s.status}</span></div>
    <p>${s.description||""}</p>
    <div class="scene-img">${s.image_url?`<img src="${s.image_url}" />`:"لا توجد صورة مولدة بعد"}</div>
    <textarea data-prompt="${s.id}">${s.prompt||""}</textarea>
    <div class="row">
      <button class="btn" data-generate="${s.id}">توليد صورة Gemini</button>
      <button class="btn alt" data-saveprompt="${s.id}">حفظ البرومبت</button>
      <button class="btn danger" data-delete="${s.id}">حذف</button>
    </div>
  </article>`;
}

function bindTabActions(){
  const saveStory=$("#saveStory"); if(saveStory) saveStory.onclick=saveStoryFn;
  const aiAnalyze=$("#aiAnalyze"); if(aiAnalyze) aiAnalyze.onclick=analyzeStory;
  const addSceneBtn=$("#addScene"); if(addSceneBtn) addSceneBtn.onclick=addScene;
  document.querySelectorAll("[data-generate]").forEach(b=>b.onclick=()=>generateImage(b.dataset.generate));
  document.querySelectorAll("[data-saveprompt]").forEach(b=>b.onclick=()=>savePrompt(b.dataset.saveprompt));
  document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteScene(b.dataset.delete));
}

async function saveStoryFn(){
  if(!guardAdmin()) return;
  const full_story=$("#fullStory").value;
  if(!sb){ state.activeEpisode.full_story=full_story; return toast("تم الحفظ محليًا"); }
  const {error}=await sb.from("episodes").update({full_story}).eq("id",state.activeEpisode.id);
  if(error) return toast(error.message);
  state.activeEpisode.full_story=full_story; toast("تم حفظ القصة");
}

async function addEpisode(){
  if(!guardAdmin()) return;
  const title=prompt("اسم الحلقة:");
  if(!title) return;
  if(!sb){ state.episodes.push({id:crypto.randomUUID(),title,description:"",full_story:"",status:"idea"}); render(); return; }
  const {error}=await sb.from("episodes").insert({title,description:"",status:"idea"});
  if(error) return toast(error.message);
  await loadAll(); render();
}

async function addScene(){
  if(!guardAdmin()) return;
  const title=prompt("عنوان المشهد:");
  if(!title) return;
  const payload={episode_id:state.activeEpisode.id,scene_number:state.scenes.length+1,title,description:"",status:"not_started",prompt:buildMasterPrompt(title,"happy")};
  if(!sb){ state.scenes.push({...payload,id:crypto.randomUUID()}); render(); return; }
  const {error}=await sb.from("scenes").insert(payload);
  if(error) return toast(error.message);
  await loadScenes(); render();
}

function buildMasterPrompt(sceneText, emotion){
  return `STRICT NONI WORLD IMAGE PROMPT
Apply NONI_MASTER_CHARACTER_LOCK.
Apply MOKA_MASTER_CHARACTER_LOCK.
Apply NONI_HOUSE_MASTER_LOCK.
Apply NONI_WORLD_MASTER_LOCK.
Noni must keep cyan-blue round body, short fine fur texture, same proportions, large glossy eyes, floating orb above head.
Moka must remain a smaller brown-and-white puppy with cyan collar.
World must remain above clouds, soft pastel, premium 3D animated child-friendly look.
Emotion: ${emotion}. Orb color must match emotion.
Scene: ${sceneText}
16:9 cinematic composition, high quality, no character redesign, no reference image replacement.`;
}

async function analyzeStory(){
  if(!guardAdmin()) return;
  if(!sb) return toast("Supabase غير متصل. شغل SQL وارفع الموقع.");
  try{
    const res=await fetch(`${cfg.EDGE_BASE_URL}/analyze-story`,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+cfg.SUPABASE_ANON_KEY},body:JSON.stringify({episodeId:state.activeEpisode.id,story:$("#fullStory").value})});
    const data=await res.json();
    if(!res.ok) throw new Error(data.error||"Analyze failed");
    toast("تم تحليل القصة وتوليد المشاهد");
    await loadScenes(); render();
  }catch(e){ toast("Analyze Error: "+e.message); }
}

async function savePrompt(id){
  if(!guardAdmin()) return;
  const promptText=document.querySelector(`[data-prompt="${id}"]`).value;
  if(!sb){ const s=state.scenes.find(x=>x.id===id); if(s)s.prompt=promptText; return toast("تم حفظ البرومبت محليًا");}
  const {error}=await sb.from("scenes").update({prompt:promptText}).eq("id",id);
  if(error) return toast(error.message); toast("تم حفظ البرومبت");
}

async function deleteScene(id){
  if(!guardAdmin()) return;
  if(!confirm("حذف المشهد؟")) return;
  if(!sb){ state.scenes=state.scenes.filter(s=>s.id!==id); render(); return; }
  const {error}=await sb.from("scenes").delete().eq("id",id);
  if(error) return toast(error.message);
  await loadScenes(); render();
}

async function generateImage(id){
  const s=state.scenes.find(x=>x.id===id);
  const promptText=document.querySelector(`[data-prompt="${id}"]`).value || s.prompt;
  try{
    if(!sb) throw new Error("Supabase غير متصل.");
    toast("جاري توليد صورة جديدة من Gemini...");
    const res=await fetch(`${cfg.EDGE_BASE_URL}/generate-scene`,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+cfg.SUPABASE_ANON_KEY},body:JSON.stringify({episodeId:state.activeEpisode.id,sceneId:id,prompt:promptText})});
    const data=await res.json();
    if(!res.ok) throw new Error(data.error||"Generate failed");
    if(!data.imageUrl) throw new Error("Gemini لم يرجع صورة. لن يتم استخدام الريفرنس كبديل.");
    await loadScenes(); render(); toast("تم توليد وحفظ الصورة");
  }catch(e){ toast("Generate Error: "+e.message); }
}

async function changePassPrompt(){
  const oldp=prompt("كلمة المرور الحالية:");
  if(!oldp) return;
  const newp=prompt("كلمة المرور الجديدة:");
  if(!newp) return;
  if(!sb) return toast("تغيير كلمة المرور يحتاج Supabase.");
  try{
    const ok=await rpc("app_change_password",{p_username:state.user.username,p_old_password:oldp,p_new_password:newp});
    toast(ok?"تم تغيير كلمة المرور":"كلمة المرور الحالية غير صحيحة");
  }catch(e){ toast(e.message); }
}

loadAll().catch(()=>{}).finally(render);
