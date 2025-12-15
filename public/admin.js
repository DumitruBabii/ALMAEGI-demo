// Theme toggle (same logic as landing)
const root = document.documentElement;
const themeBtn = document.getElementById('themeToggle');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  try { localStorage.setItem('theme', theme); } catch {}
}
function initTheme() {
  let t = null;
  try { t = localStorage.getItem('theme'); } catch {}
  if (t === 'light' || t === 'dark') return applyTheme(t);
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(prefersLight ? 'light' : 'dark');
}
themeBtn?.addEventListener('click', () => {
  const cur = root.getAttribute('data-theme') || 'dark';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
});
initTheme();

const loginCard = document.getElementById('loginCard');
const app = document.getElementById('app');
const logoutBtn = document.getElementById('logoutBtn');

function qs(sel){ return document.querySelector(sel); }
function show(view){
  document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
  const el = document.getElementById('view-' + view);
  if (el) el.style.display = 'block';
  document.querySelectorAll('[data-route]').forEach(a => {
    a.setAttribute('aria-current', a.getAttribute('data-route') === view ? 'page' : 'false');
  });
}

async function api(url, opts = {}){
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...opts
  });
  const data = await res.json().catch(()=>({ ok:false, error:"BAD_JSON" }));
  if (!res.ok) throw data;
  return data;
}

async function checkLogin(){
  try {
    const me = await api('/api/admin/me');
    if (me.ok) {
      loginCard.style.display = 'none';
      app.style.display = '';
      logoutBtn.style.display = '';
      return true;
    }
  } catch {}
  loginCard.style.display = '';
  app.style.display = 'none';
  logoutBtn.style.display = 'none';
  return false;
}

document.getElementById('loginBtn')?.addEventListener('click', async () => {
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPass').value;
  const msg = document.getElementById('loginMsg');
  msg.textContent = "…";
  try{
    const r = await api('/api/auth/login', { method:'POST', body: JSON.stringify({ email, password }) });
    msg.innerHTML = `<span class="ok">OK</span> — вошли как ${r.user.email}`;
    await checkLogin();
    route();
  }catch(e){
    msg.innerHTML = `<span class="error">Ошибка</span> — неверный логин/пароль`;
  }
});

logoutBtn?.addEventListener('click', async () => {
  try{ await api('/api/auth/logout', { method:'POST' }); }catch{}
  await checkLogin();
});

function route(){
  const hash = (location.hash || '#news').replace('#','');
  show(hash);
  if (hash === 'news') loadNews();
  if (hash === 'sections') loadSectionField();
  if (hash === 'settings') loadSettings();
  if (hash === 'users') loadUsers();
}
window.addEventListener('hashchange', route);

document.querySelectorAll('[data-route]').forEach(a => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    location.hash = a.getAttribute('data-route');
  });
});

// NEWS (Modern editor)
let currentNewsId = null;
let autosaveTimer = null;

function slugify(s){
  return String(s||'')
    .trim().toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'news';
}

function editorEl(){ return qs('#newsEditor'); }

function updateStats(){
  const html = editorEl().innerHTML || '';
  const text = editorEl().innerText || '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  qs('#newsStats').textContent = `Символов: ${text.length} · Слов: ${words}`;
}

function resetEditor(){
  currentNewsId = null;
  qs('#newsTitle').value = '';
  qs('#newsDate').value = '';
  qs('#newsSlug').value = '';
  qs('#newsStatus').value = 'published';
  qs('#newsExcerpt').value = '';
  qs('#newsTags').value = '';
  qs('#newsAuthor').value = 'ALMAEGI';
  qs('#newsSeoTitle').value = '';
  qs('#newsSeoDesc').value = '';
  qs('#newsExternalUrl').value = '';
  qs('#newsCover').value = '';
  qs('#newsFeatured').checked = false;
  editorEl().innerHTML = '<p></p>';
  qs('#newsCreateBtn').disabled = false;
  qs('#newsUpdateBtn').disabled = true;
  qs('#newsPreviewBtn').style.display = 'none';
  qs('#newsMsg').textContent = '';
  updateStats();
}

function fillEditor(item){
  currentNewsId = item.id;
  qs('#newsTitle').value = item.title || '';
  qs('#newsDate').value = item.date || '';
  qs('#newsSlug').value = item.slug || '';
  qs('#newsStatus').value = item.status || 'published';
  qs('#newsExcerpt').value = item.excerpt || '';
  qs('#newsTags').value = (item.tags || []).join(', ');
  qs('#newsAuthor').value = item.author || 'ALMAEGI';
  qs('#newsSeoTitle').value = item.seoTitle || '';
  qs('#newsSeoDesc').value = item.seoDescription || '';
  qs('#newsExternalUrl').value = item.externalUrl || '';
  qs('#newsCover').value = item.coverImage || '';
  qs('#newsFeatured').checked = !!item.featured;
  editorEl().innerHTML = item.contentHtml || '<p></p>';

  qs('#newsCreateBtn').disabled = true;
  qs('#newsUpdateBtn').disabled = false;

  const preview = qs('#newsPreviewBtn');
  preview.href = `/news/${encodeURIComponent(item.slug)}?preview=1`;
  preview.style.display = '';
  updateStats();
}

function gatherNewsPayload(){
  const title = qs('#newsTitle').value.trim();
  const date = qs('#newsDate').value.trim();
  const slugInput = qs('#newsSlug').value.trim();
  const status = qs('#newsStatus').value;
  const excerpt = qs('#newsExcerpt').value.trim();
  const tags = qs('#newsTags').value.split(',').map(x=>x.trim()).filter(Boolean);
  const author = qs('#newsAuthor').value.trim() || 'ALMAEGI';
  const seoTitle = qs('#newsSeoTitle').value.trim();
  const seoDescription = qs('#newsSeoDesc').value.trim();
  const externalUrl = qs('#newsExternalUrl').value.trim();
  const coverImage = qs('#newsCover').value.trim();
  const featured = qs('#newsFeatured').checked;
  const contentHtml = editorEl().innerHTML;

  // auto slug if empty
  const slug = slugInput ? slugify(slugInput) : slugify(title);

  return { title, date, slug, status, excerpt, tags, author, seoTitle, seoDescription, externalUrl, coverImage, featured, contentHtml };
}

async function loadNews(){
  const tbody = document.querySelector('#newsTable tbody');
  tbody.innerHTML = '<tr><td colspan="5" class="note">Загрузка…</td></tr>';
  try{
    const r = await api('/api/admin/news');
    tbody.innerHTML = '';
    r.news.forEach(item => {
      const tr = document.createElement('tr');
      const badge = item.status === 'draft'
        ? '<span class="pill" style="padding:4px 10px;font-size:12px">draft</span>'
        : '<span class="pill" style="padding:4px 10px;font-size:12px">published</span>';
      tr.innerHTML = `
        <td>${item.id}</td>
        <td>${escapeHtml(item.date || '')}</td>
        <td>
          <div style="font-weight:900">${escapeHtml(item.title || '')}</div>
          <div class="note">/${escapeHtml(item.slug || '')}</div>
        </td>
        <td>${item.featured ? '✓' : ''} ${badge}</td>
        <td class="rowActions">
          <button class="btn" data-act="edit">Edit</button>
          <a class="btn" href="/news/${escapeHtml(item.slug)}${item.status==='draft' ? '?preview=1' : ''}" target="_blank" rel="noreferrer">Open</a>
          <button class="btn" data-act="del">Delete</button>
        </td>
      `;
      tr.querySelector('[data-act="edit"]').addEventListener('click', () => fillEditor(item));
      tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
        if (!confirm('Удалить новость #' + item.id + '?')) return;
        await api('/api/admin/news/' + item.id, { method:'DELETE' });
        if (currentNewsId === item.id) resetEditor();
        loadNews();
      });
      tbody.appendChild(tr);
    });
  }catch(e){
    tbody.innerHTML = '<tr><td colspan="5" class="error">Ошибка загрузки</td></tr>';
  }
}

qs('#newsResetBtn')?.addEventListener('click', resetEditor);

// Auto slug while typing title (only when creating / slug empty)
qs('#newsTitle')?.addEventListener('input', () => {
  if (currentNewsId) return;
  if (qs('#newsSlug').value.trim()) return;
  qs('#newsSlug').value = slugify(qs('#newsTitle').value);
});

// Toolbar commands
document.querySelectorAll('[data-cmd]').forEach(btn => {
  btn.addEventListener('click', () => {
    const cmd = btn.getAttribute('data-cmd');
    const arg = btn.getAttribute('data-arg');
    if (cmd === 'formatBlock') document.execCommand(cmd, false, arg);
    else document.execCommand(cmd, false, null);
    editorEl().focus();
    updateStats();
  });
});

qs('#newsLinkBtn')?.addEventListener('click', () => {
  const url = prompt('Вставь ссылку (https://...)');
  if (!url) return;
  document.execCommand('createLink', false, url);
  editorEl().focus();
});

qs('#newsImgBtn')?.addEventListener('click', () => {
  const url = prompt('URL картинки (https://... или /uploads/...)');
  if (!url) return;
  document.execCommand('insertImage', false, url);
  editorEl().focus();
});

editorEl()?.addEventListener('input', updateStats);

// Cover upload
qs('#newsCoverFile')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const msg = qs('#newsMsg');
  msg.textContent = 'Загрузка обложки…';
  try{
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method:'POST', body: fd, credentials:'same-origin' });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error('upload failed');
    qs('#newsCover').value = data.url;
    msg.innerHTML = '<span class="ok">Обложка загружена</span>';
  }catch{
    msg.innerHTML = '<span class="error">Ошибка загрузки</span>';
  }finally{
    e.target.value = '';
  }
});

// Autosave draft locally (browser) every 10 sec while editing
function autosaveTick(){
  try{
    const payload = gatherNewsPayload();
    payload.__id = currentNewsId;
    localStorage.setItem('almaegi_news_autosave', JSON.stringify({ at: Date.now(), payload }));
    qs('#newsMsg').textContent = 'Auto-saved';
  }catch{}
}
function startAutosave(){
  if (autosaveTimer) clearInterval(autosaveTimer);
  autosaveTimer = setInterval(autosaveTick, 10000);
}
startAutosave();

// Restore autosave on load
(function restoreAutosave(){
  try{
    const raw = localStorage.getItem('almaegi_news_autosave');
    if (!raw) return;
    const obj = JSON.parse(raw);
    if (!obj?.payload) return;
    // only restore if editor is empty/new
    if (!currentNewsId && !qs('#newsTitle').value.trim()) {
      const p = obj.payload;
      qs('#newsTitle').value = p.title || '';
      qs('#newsDate').value = p.date || '';
      qs('#newsSlug').value = p.slug || '';
      qs('#newsStatus').value = p.status || 'draft';
      qs('#newsExcerpt').value = p.excerpt || '';
      qs('#newsTags').value = (p.tags || []).join(', ');
      qs('#newsAuthor').value = p.author || 'ALMAEGI';
      qs('#newsSeoTitle').value = p.seoTitle || '';
      qs('#newsSeoDesc').value = p.seoDescription || '';
      qs('#newsExternalUrl').value = p.externalUrl || '';
      qs('#newsCover').value = p.coverImage || '';
      qs('#newsFeatured').checked = !!p.featured;
      editorEl().innerHTML = p.contentHtml || '<p></p>';
      updateStats();
      qs('#newsMsg').textContent = 'Restored from autosave';
    }
  }catch{}
})();

qs('#newsCreateBtn')?.addEventListener('click', async () => {
  const msg = qs('#newsMsg');
  msg.textContent = '…';
  const payload = gatherNewsPayload();

  if (!payload.title || !payload.date) {
    msg.innerHTML = '<span class="error">Заполни заголовок и дату</span>';
    return;
  }

  try{
    const r = await api('/api/admin/news', { method:'POST', body: JSON.stringify(payload) });
    msg.innerHTML = '<span class="ok">Создано</span>';
    fillEditor(r.item);
    loadNews();
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка</span> — проверь поля (дата/заголовок)';
  }
});

qs('#newsUpdateBtn')?.addEventListener('click', async () => {
  if (!currentNewsId) return;
  const msg = qs('#newsMsg');
  msg.textContent = '…';
  const payload = gatherNewsPayload();

  try{
    const r = await api('/api/admin/news/' + currentNewsId, { method:'PUT', body: JSON.stringify(payload) });
    msg.innerHTML = '<span class="ok">Сохранено</span>';
    fillEditor(r.item);
    loadNews();
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка сохранения</span>';
  }
});

// SECTIONS
let _sectionsCache = null;

async function fetchSections(){
  const r = await api('/api/admin/sections');
  _sectionsCache = r.sections;
  return r.sections;
}

async function loadSectionField(){
  try{
    const sections = await fetchSections();
    const key = qs('#sectionKey').value;
    const field = qs('#sectionField').value;
    const it = sections?.[key]?.it?.[field] ?? '';
    const ru = sections?.[key]?.ru?.[field] ?? '';
    qs('#sectionIT').value = it;
    qs('#sectionRU').value = ru;
    qs('#sectionMsg').textContent = '';
  }catch{
    qs('#sectionMsg').innerHTML = '<span class="error">Ошибка загрузки</span>';
  }
}

qs('#sectionLoadBtn')?.addEventListener('click', loadSectionField);
qs('#sectionKey')?.addEventListener('change', loadSectionField);
qs('#sectionField')?.addEventListener('change', loadSectionField);

qs('#sectionSaveBtn')?.addEventListener('click', async () => {
  const key = qs('#sectionKey').value;
  const field = qs('#sectionField').value;
  const itVal = qs('#sectionIT').value;
  const ruVal = qs('#sectionRU').value;
  const msg = qs('#sectionMsg');
  msg.textContent = '…';
  try{
    const payload = { it: { [field]: itVal }, ru: { [field]: ruVal } };
    await api('/api/admin/sections/' + key, { method:'PUT', body: JSON.stringify(payload) });
    msg.innerHTML = '<span class="ok">Сохранено</span>';
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка</span>';
  }
});

// SETTINGS
async function loadSettings(){
  const msg = qs('#settingsMsg');
  msg.textContent = '…';
  try{
    const r = await api('/api/admin/settings');
    const s = r.settings || {};
    const c = s.company || {};
    const social = s.socials || {};

    qs('#setName').value = c.name || '';
    qs('#setAddress').value = c.address || '';
    qs('#setPhone').value = c.phone || '';
    qs('#setEmail').value = c.email || '';
    qs('#setFB').value = social.facebook || '';
    qs('#setIG').value = social.instagram || '';
    qs('#setTagIT').value = c.tagline_it || '';
    qs('#setTagRU').value = c.tagline_ru || '';
    qs('#setTheme').value = s.themeDefault || 'dark';

    msg.textContent = '';
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка загрузки</span>';
  }
}

qs('#settingsLoadBtn')?.addEventListener('click', loadSettings);

qs('#settingsSaveBtn')?.addEventListener('click', async () => {
  const msg = qs('#settingsMsg');
  msg.textContent = '…';
  try{
    const payload = {
      themeDefault: qs('#setTheme').value,
      company: {
        name: qs('#setName').value.trim(),
        address: qs('#setAddress').value.trim(),
        phone: qs('#setPhone').value.trim(),
        email: qs('#setEmail').value.trim(),
        tagline_it: qs('#setTagIT').value.trim(),
        tagline_ru: qs('#setTagRU').value.trim()
      },
      socials: {
        facebook: qs('#setFB').value.trim(),
        instagram: qs('#setIG').value.trim()
      }
    };
    await api('/api/admin/settings', { method:'PUT', body: JSON.stringify(payload) });
    msg.innerHTML = '<span class="ok">Сохранено</span>';
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка</span>';
  }
});

// USERS
async function loadUsers(){
  const tbody = document.querySelector('#usersTable tbody');
  tbody.innerHTML = '<tr><td colspan="3" class="note">Загрузка…</td></tr>';
  try{
    const r = await api('/api/admin/users');
    tbody.innerHTML = '';
    r.users.forEach(u => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${u.id}</td><td>${u.email}</td><td>${u.createdAt || ''}</td>`;
      tbody.appendChild(tr);
    });
  }catch(e){
    tbody.innerHTML = '<tr><td colspan="3" class="error">Ошибка загрузки</td></tr>';
  }
}

qs('#passBtn')?.addEventListener('click', async () => {
  const oldPassword = qs('#oldPass').value;
  const newPassword = qs('#newPass').value;
  const msg = qs('#passMsg');
  msg.textContent = '…';
  try{
    await api('/api/admin/users/change-password', { method:'POST', body: JSON.stringify({ oldPassword, newPassword }) });
    msg.innerHTML = '<span class="ok">Пароль изменён</span>';
    qs('#oldPass').value = '';
    qs('#newPass').value = '';
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка</span> — проверь старый пароль и длину нового (>=6)';
  }
});

qs('#userCreateBtn')?.addEventListener('click', async () => {
  const email = qs('#newUserEmail').value.trim();
  const password = qs('#newUserPass').value;
  const msg = qs('#userMsg');
  msg.textContent = '…';
  try{
    await api('/api/admin/users', { method:'POST', body: JSON.stringify({ email, password }) });
    msg.innerHTML = '<span class="ok">Пользователь создан</span>';
    qs('#newUserEmail').value = '';
    qs('#newUserPass').value = '';
    loadUsers();
  }catch(e){
    msg.innerHTML = '<span class="error">Ошибка</span> — возможно email уже существует';
  }
});

// init
(async function(){
  const ok = await checkLogin();
  if (ok) route();
})();
