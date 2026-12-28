(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let token = "";
  let students = [];
  let activeStudent = null;
  let activeCategory = "all";
  const notice = (message, error=false) => { $("#admin-notice").textContent=message; $("#admin-notice").className=error?"admin-notice error":"admin-notice"; };
  async function api(url) {
    const res = await fetch(url,{headers:{Authorization:"Bearer "+token},cache:"no-store"});
    const data=await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error||"Request failed.");
    return data;
  }
  function renderStudents() {
    const q=$("#student-search").value.trim().toLowerCase();
    const rows=students.filter(s=>[s.email,s.profile?.full_name,s.profile?.username,s.profile?.matric_id].some(v=>String(v||"").toLowerCase().includes(q)));
    $("#student-count").textContent=students.length+" accounts";
    $("#student-list").innerHTML=rows.length?rows.map(s=>`<button class="student-row ${activeStudent?.id===s.id?"active":""}" data-id="${esc(s.id)}"><span class="student-avatar">${esc((s.profile?.full_name||s.email||"S").slice(0,1).toUpperCase())}</span><span class="student-meta"><strong>${esc(s.profile?.full_name||"Name not set")}</strong><small>${esc(s.email)}</small><small>${esc(s.profile?.institution||"Institution not set")} · ${esc(s.profile?.department||"Department not set")}</small></span><span class="student-chevron">›</span></button>`).join(""):'<p class="muted empty-list">No matching student accounts.</p>';
    $("#student-list").querySelectorAll("[data-id]").forEach(b=>b.addEventListener("click",()=>loadStudent(b.dataset.id)));
  }
  function renderDetail(student) {
    activeStudent=student;
    const p=student.profile||{};
    const fields=[["Full name",p.full_name],["Email",student.email],["Username",p.username],["Matric number",p.matric_id],["Institution",p.institution],["Institution type",p.institution_type],["Department",p.department],["Level",p.level],["Selected service",(p.services||[]).join(", ")],["Account created",student.created_at?new Date(student.created_at).toLocaleDateString():"—"],["Last sign in",student.last_sign_in_at?new Date(student.last_sign_in_at).toLocaleString():"Never"]];
    const files=student.files||[];
    const categories=[["all","All files"],["avatar","Avatars"],["evidence","Evidence"],["voice_note","Voice notes"],["diagram","Diagrams"]];
    const filtered=files.filter(f=>activeCategory==="all"||f.category===activeCategory||(activeCategory==="evidence"&&f.category==="attachment"));
    $("#student-detail").innerHTML=`<div class="detail-heading"><div><p>STUDENT ACCOUNT</p><h2>${esc(p.full_name||student.email)}</h2><span>${esc(student.email)}</span></div><span class="status ${student.email_confirmed?"confirmed":"pending"}">${student.email_confirmed?"Verified":"Unverified"}</span></div><div class="profile-grid">${fields.map(([k,v])=>`<div class="profile-field"><small>${esc(k)}</small><strong>${esc(v||"—")}</strong></div>`).join("")}</div><div class="storage-heading"><div><p>PRIVATE STORAGE</p><h3>Workspace files</h3></div><span>${files.length} files</span></div><div class="category-tabs">${categories.map(([id,label])=>`<button data-cat="${id}" class="${activeCategory===id?"active":""}">${label}</button>`).join("")}</div><div class="file-list">${filtered.length?filtered.map(f=>`<div class="file-row"><span class="file-type">${esc((f.mime_type||"FILE").split("/").pop().toUpperCase())}</span><span class="file-meta"><strong>${esc(f.original_filename)}</strong><small>${esc(f.bucket_name)} · ${esc(f.storage_path)}</small><small>${(Number(f.file_size||0)/1024).toFixed(1)} KB · ${f.created_at?new Date(f.created_at).toLocaleString():""}</small></span>${f.signedUrl?`<a href="${esc(f.signedUrl)}" target="_blank" rel="noopener">View</a>`:""}</div>`).join(""):'<p class="muted">No files in this category.</p>'}</div>`;
    $("#student-detail").querySelectorAll("[data-cat]").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.cat;renderDetail(student);}));
    renderStudents();
  }
  async function loadStudent(id) {
    try { notice("Loading student details…"); const data=await api("./api/admin/users/"+encodeURIComponent(id)); activeCategory="all"; renderDetail(data.student); notice(""); }
    catch(e){notice(e.message,true);}
  }
  async function start() {
    try {
      if(!window.KOLEVO_AUTH) throw new Error("Authentication module did not load.");
      await window.KOLEVO_AUTH.init();
      token=await window.KOLEVO_AUTH.getSessionToken();
      if(!token){location.href="./login.html";return;}
      const data=await api("./api/admin/users");
      students=data.students||[];
      renderStudents();
      notice("");
    } catch(e) { notice(e.message,true); $("#student-list").innerHTML='<p class="muted">Owner access is required. Check the KOLEVO_OWNER_EMAIL server setting.</p>'; }
  }
  $("#student-search").addEventListener("input",renderStudents);
  start();
})();