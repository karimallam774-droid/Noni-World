const $ = (id) => document.getElementById(id);
const qsa = (sel) => [...document.querySelectorAll(sel)];
const STORAGE_KEY = 'noni_world_system_v3_username_auth';
const SUPABASE_URL = 'https://qkauchlfbvqhakrxoxej.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_-wYuIPozMyV2EiIygiWbXw_u8lhHsz8';
const SUPABASE_ANON_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFrYXVjaGxmYnZxaGFrcnhveGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxNzgyMTIsImV4cCI6MjA5NDc1NDIxMn0.A-nZy_3NXIXaaMCLyXvX3MNe3uvD47dsTR-9DlK_5N4';
const SUPABASE_KEY = SUPABASE_PUBLISHABLE_KEY || SUPABASE_ANON_JWT;
const DEMO_USERS = {
  admin: { email: 'admin@noniworld.local', password: 'admin123', role: 'admin' },
  designer: { email: 'designer@noniworld.local', password: 'designer123', role: 'designer' }
};

const ASSETS = [
  'عالم نوني.png','بيت نوني.png','غرفة نوم نوني.png','غرفة المعيشة بتاعت نوني.png',
  'WhatsApp Image 2026-05-19 at 11.52.27 AM.jpeg','WhatsApp Image 2026-05-19 at 11.52.28 AM.jpeg',
  'WhatsApp Image 2026-05-19 at 11.52.29 AM.jpeg','ChatGPT Image May 19, 2026, 12_39_26 PM.png'
];

const MASTER_LOCKS = {
  noni: `NONI MASTER CHARACTER LOCK\n- Noni is the official cyan-blue round child-like fantasy character.\n- Body has visible SHORT FINE FUR, not plastic, not smooth rubber only, not long fur.\n- Keep exact round proportions, large head/body silhouette, tiny arms, tiny legs, no clothes, no hair, no ears, no nose, no fingers.\n- Large glossy dark navy oval eyes with white highlights, soft pink cheeks, tiny expressive mouth.\n- Noni is always larger than Moka, but smaller than house doors/windows/furniture.\n- The floating orb above Noni never disappears and never touches the head.\n- Orb color follows emotional state: happy yellow/gold, excited orange, thinking light blue, sad dark blue, scared purple, danger red, surprised bright white, sleepy calm blue, curious turquoise, proud strong gold, confused pink-violet.\n- Never redesign Noni, never change cyan color, never change size relation, never add clothing or accessories.`,
  moka: `MOKA MASTER CHARACTER LOCK\n- Moka is the official small brown-and-white puppy with short soft fur.\n- Moka is 60% to 75% of Noni height and always smaller than Noni.\n- Keep cyan collar/tag matching Noni world identity.\n- Cute expressive eyes, rounded puppy body, child-safe proportions.\n- Never make Moka too tiny, too large, realistic scary, or a different dog breed.`,
  house: `NONI HOUSE MASTER LOCK\n- Noni house is a large layered cloud-shaped house above the clouds.\n- Rounded pastel architecture, warm glowing windows, arched wooden doors, soft cloud roof/body layers.\n- Must feel habitable with bedroom, living room, kitchen and interior spaces.\n- Exterior includes cloud garden, pastel flowers, warm lanterns, soft wooden sign near entrance reading بيت نوني.\n- Keep house scale: Noni height is only 45%-55% of the main door height.\n- Never turn it into a normal ground house, modern villa, dark castle, or hard-edged structure.`,
  world: `NONI WORLD MASTER LOCK\n- The entire world floats above clouds.\n- Dreamy pastel 3D animated world, child-friendly, soft sky blue, lavender clouds, pastel pink, mint green, baby yellow, soft purple, warm orange light.\n- Contains floating cloud islands, rainbow bridge, waterfall, round trees, mushroom lights, glowing stars, hot air balloon, small seating areas.\n- Large central sign reads عالم نوني and is separate from the small بيت نوني sign.\n- No cars, no realistic humans, no dark city, no scary elements, no harsh contrast.`,
  style: `VISUAL STYLE MASTER LOCK\n- 16:9 cinematic frame unless changed explicitly.\n- Pixar-quality pastel 3D animation, soft clay/plush/cloud materials, rounded edges only.\n- Warm sunrise/golden-hour glow, volumetric soft light, shallow depth of field when useful.\n- Low saturation creamy colors. No neon, no harsh shadows, no horror, no sharp weapons, no adult realism.`,
  promptRules: `PROMPT GENERATION RULES\n- Every scene prompt must inject all relevant master locks automatically.\n- Scene-specific action can change, but character identity, house identity, world identity and scale cannot change.\n- Always include camera angle, environment, action, emotion, orb color, scale lock, continuity lock, and negative prompt.\n- If the story introduces a new object, describe it in the same pastel rounded child-safe design language.`
};

const defaultState = {
  mode: 'demo', role: 'admin', currentEpisodeId: null,
  episodes: [{ id: crypto.randomUUID(), title: 'حلقة الفقاعة', description: 'نوني وموكا يكتشفان فقاعة مضيئة أمام بيت نوني فوق السحاب.', status: 'idea', cover: 'assets/references/عالم نوني.png', full_story: '' }],
  scenes: [], characters: [], tasks: [], conversations: [], sources: ASSETS.map((name,i)=>({id:crypto.randomUUID(), name, type:'reference', url:`assets/references/${name}`, tag:i<4?'official':'source'})),
  locks: MASTER_LOCKS, settings: { supabaseUrl:SUPABASE_URL, supabaseKey:SUPABASE_KEY, supabasePublishable:SUPABASE_PUBLISHABLE_KEY }
};
let state = loadState();
let supabaseClient = null;

function loadState(){ try { return {...defaultState, ...(JSON.parse(localStorage.getItem(STORAGE_KEY))||{})}; } catch { return structuredClone(defaultState); }}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2200); }
function isAdmin(){ return state.role === 'admin'; }
function enforceRole(){ qsa('.admin-only').forEach(el=>el.style.display=isAdmin()?'':'none'); $('roleLabel').textContent = isAdmin() ? 'Admin' : 'Designer'; }

function getSupabase(){
  if(!supabaseClient) supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  return supabaseClient;
}
function usernameToEmail(username){
  const key = (username||'').trim().toLowerCase();
  return DEMO_USERS[key]?.email || `${key}@noniworld.local`;
}
function localLogin(username, password){
  const u = (username || '').trim().toLowerCase();
  const user = DEMO_USERS[u];
  if(!user || user.password !== password) return false;
  state.mode='demo'; state.role=user.role; state.username=u; saveState(); showApp(); return true;
}
$('demoBtn').onclick = () => {
  const u = ($('loginUsername').value || 'admin').trim().toLowerCase();
  const p = $('loginPassword').value || DEMO_USERS[u]?.password || 'admin123';
  if(!localLogin(u,p)) return toast('Demo: استخدم admin/admin123 أو designer/designer123');
};
$('loginBtn').onclick = async () => {
  const username = $('loginUsername').value.trim().toLowerCase();
  const password = $('loginPassword').value;
  if(!username || !password) return toast('اكتب Username و Password');
  try {
    const client = getSupabase();
    const email = usernameToEmail(username);
    const { error } = await client.auth.signInWithPassword({ email, password });
    if(error) {
      if(localLogin(username,password)) return toast('دخلت Demo محلي لأن مستخدم Supabase غير موجود. نفذ ملف SETUP لتفعيل السحابة.');
      return toast('بيانات الدخول غير صحيحة أو المستخدم غير موجود في Supabase');
    }
    state.mode='supabase'; state.username=username; await hydrateFromSupabase(username); saveState(); showApp();
  } catch(err) {
    if(localLogin(username,password)) return toast('دخلت Demo محلي بسبب مشكلة اتصال Supabase');
    toast('تعذر الاتصال بـ Supabase');
  }
};
$('forgotBtn').onclick = () => openForgotPasswordPanel();
window.openForgotPasswordPanel = () => {
  const u = $('loginUsername').value.trim().toLowerCase();
  $('modalBody').innerHTML = `<h3>استعادة كلمة المرور</h3><p>اكتب الـ Username أو الإيميل المرتبط بالحساب. في Supabase سيتم إرسال Reset Link للإيميل.</p><label>Username</label><input id="forgotUsername" value="${u}" placeholder="admin أو designer"/><label>Recovery Email اختياري</label><input id="forgotEmail" placeholder="name@example.com"/><div class="row-actions"><button class="primary" onclick="sendResetPassword()">إرسال رابط الاستعادة</button><button class="secondary">إلغاء</button></div><small>ملحوظة: حسابات Demo المحلية لا ترسل إيميل. استخدم Settings بعد الدخول لتغيير كلمة المرور في Supabase.</small>`;
  $('modal').showModal();
};
window.sendResetPassword = async () => {
  const username = $('forgotUsername').value.trim().toLowerCase();
  const email = ($('forgotEmail').value.trim() || usernameToEmail(username));
  if(!username && !email) return toast('اكتب Username أو Email');
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, { redirectTo: location.href });
  if(error) return toast(error.message);
  $('modal').close(); toast('تم إرسال رابط استعادة كلمة المرور');
};
$('logoutBtn').onclick = async()=>{ if(supabaseClient) await supabaseClient.auth.signOut(); $('appView').classList.add('hidden'); $('loginView').classList.remove('hidden'); };

async function hydrateFromSupabase(username=''){
  const { data: userData } = await supabaseClient.auth.getUser();
  const uid = userData?.user?.id;
  const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', uid).single();
  state.role = profile?.role || DEMO_USERS[username]?.role || 'designer';
  const tables = ['episodes','scenes','characters','tasks','conversations','sources','master_locks'];
  for (const table of tables){ const { data } = await supabaseClient.from(table).select('*').order('created_at',{ascending:true}); if(data){ if(table==='master_locks'){ state.locks = Object.fromEntries(data.map(x=>[x.key,x.content])); } else state[table] = data; } }
}
async function dbSave(table, row){ if(state.mode==='supabase' && supabaseClient){ const { error } = await supabaseClient.from(table).upsert(row).select(); if(error) toast(error.message); } saveState(); }
async function dbDelete(table, id){ if(state.mode==='supabase' && supabaseClient){ const { error } = await supabaseClient.from(table).delete().eq('id',id); if(error) toast(error.message); } saveState(); }

function showApp(){ $('loginView').classList.add('hidden'); $('appView').classList.remove('hidden'); enforceRole(); renderView('episodes'); }
function renderView(name){ qsa('.view').forEach(v=>v.classList.add('hidden')); $(name).classList.remove('hidden'); qsa('.nav').forEach(n=>n.classList.toggle('active', n.dataset.view===name)); $('pageTitle').textContent = ({episodes:'الحلقات',masterLocks:'Master Locks',sources:'Sources',tasks:'Tasks',settings:'Settings'})[name]||'الحلقات'; if(name==='episodes') renderEpisodes(); if(name==='masterLocks') renderLocks(); if(name==='sources') renderSources($('sources')); if(name==='tasks') renderTasks($('tasks')); if(name==='settings') renderSettings(); }
qsa('.nav').forEach(btn=>btn.onclick=()=>renderView(btn.dataset.view));
$('backEpisodes').onclick=()=>renderView('episodes');
$('addEpisodeBtn').onclick=()=>openEpisodeModal();
$('globalSearch').oninput=()=>renderEpisodes();

function renderEpisodes(){
  const search = $('globalSearch').value.trim().toLowerCase();
  const items = state.episodes.filter(e => !search || `${e.title} ${e.description}`.toLowerCase().includes(search));
  $('episodes').innerHTML = items.map(e=>`<article class="card"><div class="icon-bubble">☁️</div><h3>${e.title}</h3><p>${e.description||'بدون وصف'}</p><span class="pill">${e.status||'draft'}</span><div class="row-actions"><button class="primary" onclick="openEpisode('${e.id}')">فتح الحلقة</button><button class="secondary admin-only" onclick="openEpisodeModal('${e.id}')">تعديل</button><button class="danger admin-only" onclick="deleteEpisode('${e.id}')">حذف</button></div></article>`).join('');
  enforceRole();
}
window.openEpisode = (id)=>{ state.currentEpisodeId=id; $('episodes').classList.add('hidden'); $('episodeDetail').classList.remove('hidden'); renderEpisodeDetail(); };
window.deleteEpisode = async(id)=>{ if(!isAdmin()) return toast('Designer لا يملك صلاحية الحذف'); state.episodes=state.episodes.filter(e=>e.id!==id); await dbDelete('episodes',id); renderEpisodes(); };
function currentEpisode(){ return state.episodes.find(e=>e.id===state.currentEpisodeId); }
function renderEpisodeDetail(){ const e=currentEpisode(); $('episodeTitle').textContent=e.title; $('episodeDesc').textContent=e.description; $('episodeStatus').textContent=e.status||'draft'; renderTab('story'); }
qsa('.tab').forEach(t=>t.onclick=()=>renderTab(t.dataset.tab));
function renderTab(tab){ qsa('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===tab)); const e=currentEpisode(); const el=$('tabContent');
 if(tab==='story') el.innerHTML = `<div class="card"><h3>القصة كاملة</h3><textarea id="storyText">${e.full_story||''}</textarea><div class="row-actions"><button class="primary admin-only" onclick="saveStory()">حفظ القصة</button><button class="secondary admin-only" onclick="analyzeStory()">تحليل القصة وتوليد المشاهد</button></div></div>`;
 if(tab==='characters') renderCharacters(el);
 if(tab==='scenes') renderScenes(el,false);
 if(tab==='prompts') renderPrompts(el);
 if(tab==='generate') renderScenes(el,true);
 if(tab==='episodeTasks') renderTasks(el, e.id);
 if(tab==='conversations') renderConversations(el);
 if(tab==='episodeSources') renderSources(el, e.id);
 enforceRole();
}
window.saveStory=async()=>{ const e=currentEpisode(); e.full_story=$('storyText').value; await dbSave('episodes',e); toast('تم حفظ القصة'); };
window.analyzeStory=async()=>{ saveStory(); const e=currentEpisode(); if(!isAdmin()) return toast('Designer لا يملك صلاحية تحليل القصة');
 if(state.mode==='supabase' && supabaseClient){ const { data,error }= await supabaseClient.functions.invoke('analyze-story',{body:{episode:e, locks:state.locks}}); if(error) return toast(error.message); addGeneratedScenes(data.scenes||[]); }
 else { addGeneratedScenes(localAnalyze(e.full_story)); }
 renderTab('scenes'); toast('تم توليد المشاهد والبرومبتات');
};
function localAnalyze(story){ const parts=(story||'مشهد أمام بيت نوني. نوني يرى فقاعة مضيئة. موكا يحاول لمسها. الفقاعة تطير فوق السحاب. نوني يتعلم الهدوء والصبر.').split(/[.؟!\n]+/).filter(Boolean).slice(0,8); return parts.map((p,i)=>({scene_number:i+1,title:`المشهد ${i+1}`,description:p.trim(),emotion:i===0?'curious':'happy'})); }
function addGeneratedScenes(list){ const ep=currentEpisode(); list.forEach((s,i)=>{ const row={id:crypto.randomUUID(),episode_id:ep.id,scene_number:s.scene_number||i+1,title:s.title||`المشهد ${i+1}`,description:s.description||'',emotion:s.emotion||'happy',prompt:buildPrompt(s),negative_prompt:negativePrompt(),image_url:'',status:'not_started',notes:''}; state.scenes.push(row); dbSave('scenes',row); }); }
function buildPrompt(s){ return `ULTRA-STRICT NONI WORLD SCENE PROMPT\n\nSCENE: ${s.title||''}\nACTION: ${s.description||''}\nEMOTION: ${s.emotion||'happy'}\nORB COLOR: ${orbColor(s.emotion||'happy')}\n\n${Object.values(state.locks).join('\n\n')}\n\nCAMERA: 16:9 cinematic child-friendly composition, clear action, emotional readable framing.\nOUTPUT: premium pastel 3D animated still, consistent with official Noni World references.`; }
function negativePrompt(){ return `NEGATIVE PROMPT: do not redesign Noni, do not change Noni color, do not remove short fine fur, do not change orb, do not make orb wrong color, do not redesign Moka, do not change the cloud world, do not make dark horror style, no realistic humans, no sharp edges, no harsh shadows, no saturated neon colors, no extra friends unless explicitly requested, no text errors.`; }
function orbColor(e){ return ({happy:'yellow/gold',excited:'orange',thinking:'light blue',sad:'dark blue',scared:'purple',danger:'red',surprised:'bright white',sleepy:'calm blue',curious:'turquoise',proud:'strong gold',confused:'pink-violet'})[e]||'yellow/gold'; }
function renderScenes(el, generation){ const ep=currentEpisode(); const scenes=state.scenes.filter(s=>s.episode_id===ep.id).sort((a,b)=>a.scene_number-b.scene_number); el.innerHTML = `<div class="row-actions admin-only"><button class="primary" onclick="addSceneManual()">+ إضافة مشهد</button></div>` + scenes.map(s=>`<article class="card scene-card"><div><span class="pill">${s.status}</span><h3>${s.scene_number}. ${s.title}</h3><p>${s.description}</p><label>الحالة الشعورية</label><select onchange="updateScene('${s.id}','emotion',this.value)">${['happy','excited','thinking','sad','scared','danger','surprised','sleepy','curious','proud','confused'].map(x=>`<option ${s.emotion===x?'selected':''}>${x}</option>`).join('')}</select><label>البرومبت</label><textarea onchange="updateScene('${s.id}','prompt',this.value)">${s.prompt||''}</textarea><div class="row-actions"><button class="secondary" onclick="copyPrompt('${s.id}')">نسخ البرومبت</button>${generation?`<button class="primary" onclick="generateImage('${s.id}')">توليد الصورة</button>`:''}<button class="danger admin-only" onclick="deleteScene('${s.id}')">حذف</button></div></div><div><div class="scene-image">${s.image_url?`<img src="${s.image_url}"/>`:'☁️ لا توجد صورة محفوظة'}</div><label>رابط/مسار الصورة المحفوظة</label><input value="${s.image_url||''}" onchange="updateScene('${s.id}','image_url',this.value)" /></div></article>`).join('') || '<div class="card">لا توجد مشاهد بعد.</div>'; enforceRole(); }
function renderPrompts(el){ const scenes=state.scenes.filter(s=>s.episode_id===currentEpisode().id); el.innerHTML=scenes.map(s=>`<article class="card"><h3>${s.title}</h3><div class="prompt-box">${s.prompt}</div><button class="secondary" onclick="copyPrompt('${s.id}')">نسخ</button></article>`).join(''); }
window.updateScene=async(id,key,val)=>{ const s=state.scenes.find(x=>x.id===id); if(!s) return; if(!isAdmin() && !['image_url','status'].includes(key)) return toast('Designer لا يملك صلاحية تعديل البرومبت'); s[key]=val; if(key==='emotion') s.prompt=buildPrompt(s); await dbSave('scenes',s); };
window.copyPrompt=(id)=>{ const s=state.scenes.find(x=>x.id===id); navigator.clipboard.writeText(`${s.prompt}\n\n${s.negative_prompt}`); toast('تم نسخ البرومبت'); };
window.deleteScene=async(id)=>{ if(!isAdmin()) return toast('Designer لا يملك صلاحية الحذف'); state.scenes=state.scenes.filter(s=>s.id!==id); await dbDelete('scenes',id); renderTab('scenes'); };
window.addSceneManual=()=>{ const ep=currentEpisode(); const n=state.scenes.filter(s=>s.episode_id===ep.id).length+1; const s={id:crypto.randomUUID(),episode_id:ep.id,scene_number:n,title:`مشهد جديد ${n}`,description:'',emotion:'happy',prompt:'',negative_prompt:negativePrompt(),image_url:'',status:'not_started',notes:''}; s.prompt=buildPrompt(s); state.scenes.push(s); dbSave('scenes',s); renderTab('scenes'); };
window.generateImage=async(id)=>{ const s=state.scenes.find(x=>x.id===id); s.status='generating'; await dbSave('scenes',s); toast('جاري توليد الصورة...'); if(state.mode==='supabase' && supabaseClient){ const { data,error }= await supabaseClient.functions.invoke('generate-scene',{body:{scene:s, references:state.sources.slice(0,8), locks:state.locks}}); if(error) {toast(error.message); s.status='needs_revision'; return;} s.image_url=data.image_url || s.image_url; s.status='generated'; } else { s.image_url='assets/references/عالم نوني.png'; s.status='generated_demo'; } await dbSave('scenes',s); renderTab('generate'); };
function renderCharacters(el){ el.innerHTML=`<div class="card"><h3>الشخصيات الأساسية</h3><p>نوني وموكا مقفولين من Master Locks ولا يتم تعديلهم إلا من الأدمن.</p><div class="two-col"><div class="card"><h3>نوني</h3><p>كائن سماوي دائري بفرو قصير ولمبة عائمة حسب الحالة.</p></div><div class="card"><h3>موكا</h3><p>جرو بني وأبيض أصغر من نوني بطوق سماوي.</p></div></div></div>`; }
function renderConversations(el){ el.innerHTML=`<div class="card"><h3>المحادثات والملاحظات</h3><textarea id="convText" placeholder="احفظ هنا أي قرارات أو محادثات مهمة عن الحلقة..."></textarea><button class="primary admin-only" onclick="saveConversation()">حفظ ملاحظة</button></div>`; enforceRole(); }
window.saveConversation=()=>{ const c={id:crypto.randomUUID(),episode_id:currentEpisode().id,title:'ملاحظة',content:$('convText').value,created_at:new Date().toISOString()}; state.conversations.push(c); dbSave('conversations',c); toast('تم الحفظ'); };
function renderTasks(el, episodeId=null){ const list=state.tasks.filter(t=>!episodeId||t.episode_id===episodeId); el.innerHTML=`<div class="card"><h3>Tasks</h3><div class="row-actions"><button class="primary admin-only" onclick="addTask('${episodeId||''}')">+ إضافة تاسك</button></div></div>` + list.map(t=>`<div class="card"><h3>${t.title}</h3><p>${t.notes||''}</p><select onchange="updateTask('${t.id}',this.value)">${['todo','in_progress','done','blocked'].map(x=>`<option ${t.status===x?'selected':''}>${x}</option>`).join('')}</select></div>`).join(''); enforceRole(); }
window.addTask=(episodeId)=>{ const title=prompt('اسم التاسك'); if(!title) return; const t={id:crypto.randomUUID(),episode_id:episodeId||state.currentEpisodeId,title,status:'todo',notes:'',created_at:new Date().toISOString()}; state.tasks.push(t); dbSave('tasks',t); renderTab('episodeTasks'); };
window.updateTask=(id,status)=>{ const t=state.tasks.find(x=>x.id===id); t.status=status; dbSave('tasks',t); };
function renderSources(el){ el.innerHTML=`<div class="card"><h3>Sources / References</h3><p>كل المراجع الرسمية لعالم نوني محفوظة هنا وتستخدم في البرومبتات.</p></div><div class="source-grid">${state.sources.map(s=>`<article class="card"><div class="source-thumb"><img src="${s.url}"/></div><h3 class="small">${s.name}</h3><span class="pill">${s.tag}</span></article>`).join('')}</div>`; }
function renderLocks(){ $('masterLocks').innerHTML = Object.entries(state.locks).map(([k,v])=>`<article class="card"><h3>${k}</h3><textarea class="lock-block admin-edit" onchange="updateLock('${k}',this.value)">${v}</textarea></article>`).join(''); enforceRole(); }
window.updateLock=(key,val)=>{ if(!isAdmin()) return toast('Designer لا يملك صلاحية تعديل Master Locks'); state.locks[key]=val; if(state.mode==='supabase'&&supabaseClient) supabaseClient.from('master_locks').upsert({key,content:val}); saveState(); toast('تم تحديث Master Lock'); };
function renderSettings(){ $('settings').innerHTML=`<div class="card"><h3>Settings</h3><p>Supabase مضبوط على Project qkauchlfbvqhakrxoxej. Gemini API Key مضبوط كـ default داخل Edge Functions، والأصح وضعه في Secrets باسم GEMINI_API_KEY.</p><p>Edge Functions المطلوبة: analyze-story و generate-scene.</p><div class="settings-grid"><div class="field"><label>كلمة المرور الجديدة</label><input id="newPassword" type="password" placeholder="Password جديد" /></div><button class="primary" onclick="changePassword()">تغيير كلمة المرور</button></div><hr/><button class="secondary" onclick="exportData()">تصدير JSON Backup</button><button class="danger admin-only" onclick="resetDemo()">Reset Demo</button></div>`; enforceRole(); }
window.changePassword=async()=>{ const pass=$('newPassword').value; if(!pass || pass.length<6) return toast('كلمة المرور لازم تكون 6 أحرف على الأقل'); if(state.mode!=='supabase') return toast('تغيير كلمة المرور يعمل بعد دخول Supabase فقط'); const { error } = await getSupabase().auth.updateUser({ password: pass }); if(error) return toast(error.message); $('newPassword').value=''; toast('تم تغيير كلمة المرور بنجاح'); };
window.exportData=()=>{ const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='noni-world-backup.json'; a.click(); };
window.resetDemo=()=>{ localStorage.removeItem(STORAGE_KEY); location.reload(); };
function openEpisodeModal(id=null){ if(!isAdmin()) return toast('Designer لا يملك صلاحية الإضافة أو التعديل'); const e=id?state.episodes.find(x=>x.id===id):{id:crypto.randomUUID(),title:'',description:'',status:'idea',cover:'assets/references/عالم نوني.png',full_story:''}; $('modalBody').innerHTML=`<h3>${id?'تعديل':'إضافة'} حلقة</h3><label>اسم الحلقة</label><input id="mTitle" value="${e.title||''}"/><label>الوصف</label><textarea id="mDesc">${e.description||''}</textarea><label>الحالة</label><select id="mStatus">${['idea','story','scenes','generating','done'].map(x=>`<option ${e.status===x?'selected':''}>${x}</option>`).join('')}</select><div class="row-actions"><button class="primary" onclick="saveEpisodeModal('${e.id}','${id?'edit':'new'}')">حفظ</button><button class="secondary">إلغاء</button></div>`; $('modal').showModal(); }
window.saveEpisodeModal=async(id,mode)=>{ let e=state.episodes.find(x=>x.id===id); if(!e){ e={id}; state.episodes.push(e); } e.title=$('mTitle').value; e.description=$('mDesc').value; e.status=$('mStatus').value; e.cover=e.cover||'assets/references/عالم نوني.png'; e.full_story=e.full_story||''; await dbSave('episodes',e); $('modal').close(); renderEpisodes(); };
