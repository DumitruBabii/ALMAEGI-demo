// Theme toggle (same as others)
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

function escapeHTML(s){ return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function getSlug(){
  const parts = location.pathname.split('/').filter(Boolean);
  const idx = parts.indexOf('news');
  return idx >= 0 ? parts[idx+1] : parts[1];
}

async function load(){
  const titleEl = document.getElementById('title');
  const excerptEl = document.getElementById('excerpt');

  const slug = getSlug();
  const isPreview = new URLSearchParams(location.search).get('preview') === '1';
  const url = `/api/public/news/${encodeURIComponent(slug)}${isPreview ? '?preview=1' : ''}`;

  // Timeout to avoid endless "Loading..."
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 10000);

  try{
    const res = await fetch(url, { credentials: 'same-origin', signal: ctrl.signal });
    clearTimeout(to);

    if (!res.ok) {
      titleEl.textContent = 'Not found';
      excerptEl.textContent = 'Эта новость не найдена или она в черновике (preview доступен только админу).';
      return;
    }

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) {
      const txt = await res.text();
      titleEl.textContent = 'Ошибка загрузки';
      excerptEl.textContent = `Сервер вернул не JSON (HTTP ${res.status}). Обычно это значит: запущен другой сервер на этом порту или сработал fallback вместо API.`;
      // Helpful debug snippet (short)
      console.warn('Unexpected response content-type:', ct);
      console.warn('Response preview:', txt.slice(0, 200));
      return;
    }

    const data = await res.json();
    const n = data.item;

    document.title = `${n.title} — ALMAEGI`;
    document.getElementById('title').textContent = n.title;
    document.getElementById('excerpt').textContent = n.excerpt || '';

    const meta = `${n.date || ''} · ${n.author || 'ALMAEGI'}`;
    document.getElementById('meta').textContent = meta;

    if (n.coverImage) {
      const img = document.getElementById('cover');
      img.src = n.coverImage;
      img.alt = n.title;
      document.getElementById('coverWrap').style.display = '';
    }

    document.getElementById('content').innerHTML = n.contentHtml || '<p></p>';

    const tagsWrap = document.getElementById('tags');
    tagsWrap.innerHTML = '';
    (n.tags || []).forEach(t => {
      const a = document.createElement('span');
      a.className = 'pill';
      a.style.padding = '6px 10px';
      a.style.fontSize = '12px';
      a.textContent = '#' + t;
      tagsWrap.appendChild(a);
    });

    if (n.externalUrl) {
      const sbtn = document.getElementById('sourceBtn');
      sbtn.href = n.externalUrl;
      sbtn.style.display = '';
    }

    // If preview mode, show note + edit link
    if (isPreview) {
      document.getElementById('previewNote').style.display = '';
    }

    // show edit link if user is logged-in (best effort)
    try{
      const me = await fetch('/api/admin/me', { credentials:'same-origin' });
      if (me.ok) {
        const ebtn = document.getElementById('editBtn');
        ebtn.href = `/admin#news`;
        ebtn.style.display = '';
      }
    }catch{}
  }catch(err){
    clearTimeout(to);
    titleEl.textContent = 'Ошибка загрузки';
    excerptEl.textContent = (err && err.name === 'AbortError')
      ? 'Таймаут запроса. Сервер не отвечает на API /api/public/news/...'
      : 'Не удалось загрузить новость. Открой консоль (F12) и посмотри ошибку.';
    console.error(err);
  }
}

load();
