const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const multer = require("multer");
const bcrypt = require("bcryptjs");

const app = express();

const BUILD_ID = "20251215-090134";
app.use((req, res, next) => { res.setHeader("X-Almaegi-Server", "almaegi-cms/"+BUILD_ID); next(); });

const PORT = process.env.PORT || 3000;

const DB_PATH = path.join(__dirname, "data", "db.json");

function readDB() {
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}
function writeDB(db) {
  // atomic-ish write
  const tmp = DB_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, DB_PATH);
}

function escapeHtml(str){
  return String(str || "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function stripDangerous(html){
  // Basic hardening: remove <script> blocks (admin content is trusted, but keep safe)
  return String(html || "").replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
}
function renderNewsHtml(item, opts){
  const theme = (opts && opts.theme) ? opts.theme : "dark";
  const build = typeof BUILD_ID !== "undefined" ? BUILD_ID : "dev";
  const title = item.seoTitle || item.title || "News";
  const desc = item.seoDescription || item.excerpt || "";
  const cover = item.coverImage || "";
  const tags = Array.isArray(item.tags) ? item.tags : [];

  const safeContent = stripDangerous(item.contentHtml || "<p></p>");
  const metaLine = `${escapeHtml(item.date || "")} · ${escapeHtml(item.author || "ALMAEGI")}`;

  const coverBlock = cover
    ? `<div style="margin-top:14px"><img src="${escapeHtml(cover)}" alt="${escapeHtml(item.title || "")}" style="width:100%;border-radius:18px;border:1px solid color-mix(in oklab, var(--line) 70%, transparent)"></div>`
    : "";

  const tagsBlock = tags.length
    ? `<div class="links" style="margin-top:10px;gap:8px;flex-wrap:wrap">${tags.map(t => `<span class="pill" style="padding:6px 10px;font-size:12px">#${escapeHtml(t)}</span>`).join("")}</div>`
    : "";

  const sourceBtn = item.externalUrl
    ? `<a class="btn" href="${escapeHtml(item.externalUrl)}" target="_blank" rel="noreferrer">Источник</a>`
    : "";

  const previewNote = (opts && opts.preview)
    ? `<div class="note" style="margin-top:10px">Preview mode: visible only for logged-in admin.</div>`
    : "";

  return `<!doctype html>
<html lang="it" data-theme="${escapeHtml(theme)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — ALMAEGI</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <meta name="almaegi-build" content="${escapeHtml(build)}" />
  ${cover ? `<meta property="og:image" content="${escapeHtml(cover)}" />` : ""}
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <header>
    <div class="wrap">
      <div class="nav">
        <a class="brand" href="/" aria-label="Back to home">
          <img src="/assets/logo.png" alt="Almaegi logo" />
        </a>

        <nav aria-label="Primary">
          <ul>
            <li><a href="/#news">Notizie</a></li>
            <li><a href="/#services">Servizi</a></li>
            <li><a href="/#contact">Contatti</a></li>
          </ul>
        </nav>

        <div class="actions">
          <button class="btn" id="themeToggle" title="Theme">🌓</button>
          <a class="btn" href="/admin">Admin</a>
        </div>
      </div>
    </div>
  </header>

  <main class="wrap" style="padding: 26px 0 44px">
    <article class="panel">
      <div class="panelInset">
        <div class="pill" style="justify-content:space-between;width:100%;gap:14px;flex-wrap:wrap">
          <div style="display:flex;gap:10px;align-items:center">
            <span class="dot"></span>
            <span>${metaLine}</span>
          </div>
          <div class="links" style="align-items:center">
            <a class="btn" href="/#news">← Back</a>
            ${sourceBtn}
            ${(opts && opts.isAdmin) ? `<a class="btn" href="/admin#news">Редактировать</a>` : ""}
          </div>
        </div>

        <h1 style="margin-top:18px">${escapeHtml(item.title || "")}</h1>
        ${item.excerpt ? `<p class="lead" style="margin-top:10px">${escapeHtml(item.excerpt)}</p>` : ""}
        ${coverBlock}

        <div class="hr"></div>
        <div id="content" style="max-width: 78ch">${safeContent}</div>
        ${tagsBlock}
        ${previewNote}
      </div>
    </article>
  </main>

  <script>
    // Theme toggle (per-page, no API needed)
    const root = document.documentElement;
    const btn = document.getElementById('themeToggle');
    function applyTheme(t){ root.setAttribute('data-theme', t); try{ localStorage.setItem('theme', t);}catch(e){} }
    function init(){
      let t=null; try{ t=localStorage.getItem('theme'); }catch(e){}
      if(t==='light'||t==='dark'){ applyTheme(t); return; }
      const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      applyTheme(prefersLight?'light':'dark');
    }
    btn && btn.addEventListener('click', ()=>{
      const cur = root.getAttribute('data-theme') || 'dark';
      applyTheme(cur==='dark'?'light':'dark');
    });
    init();
  </script>
</body>
</html>`;
}



// Uploads (images for news)
const UPLOAD_DIR = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, UPLOAD_DIR); },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".bin";
    const safeBase = (path.basename(file.originalname || "file", ext)).replace(/[^a-z0-9_-]+/gi, "-").slice(0, 50);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  }
});
function fileFilter(req, file, cb){
  const ok = ["image/png","image/jpeg","image/webp","image/gif"].includes(file.mimetype);
  cb(ok ? null : new Error("Only images allowed"), ok);
}
const upload = multer({ storage, fileFilter, limits: { fileSize: 4 * 1024 * 1024 } }); // 4MB

function requireAuth(req, res, next) {
  if (req.session && req.session.userId) return next();
  return res.status(401).json({ ok: false, error: "UNAUTHORIZED" });
}

app.use(helmet({
  contentSecurityPolicy: false, // keep simple for local/dev
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || "almaegi_dev_secret_change_me",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 6 // 6h
  }
}));

// Static files (landing + admin)
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

// --- Public API (landing pulls content) ---
app.get("/api/public/content", (req, res) => {
  const db = readDB();
  const news = (db.news || [])
    .filter(n => (n.status || "published") === "published")
    .slice()
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, 8)
    .map(n => ({
      id: n.id,
      slug: n.slug,
      date: n.date,
      title: n.title,
      excerpt: n.excerpt || "",
      coverImage: n.coverImage || "",
      featured: !!n.featured
    }));

  res.json({
    ok: true,
    settings: db.settings,
    sections: db.sections,
    news
  });

// Public news page data (published). For preview: /api/public/news/:slug?preview=1 requires auth cookie.
app.get("/api/public/news/:slug", (req, res) => {
  const slug = String(req.params.slug || "");
  const db = readDB();
  const item = (db.news || []).find(n => String(n.slug) === slug);
  if (!item) return res.status(404).json({ ok: false, error: "NOT_FOUND" });

  const wantsPreview = String(req.query.preview || "") === "1";
  if ((item.status || "published") !== "published") {
    if (!wantsPreview || !(req.session && req.session.userId)) {
      return res.status(404).json({ ok: false, error: "NOT_FOUND" });
    }
  }

  res.json({
    ok: true,
    item: {
      id: item.id,
      slug: item.slug,
      title: item.title,
      date: item.date,
      featured: !!item.featured,
      excerpt: item.excerpt || "",
      contentHtml: item.contentHtml || "",
      coverImage: item.coverImage || "",
      tags: item.tags || [],
      author: item.author || "ALMAEGI",
      externalUrl: item.externalUrl || "",
      seoTitle: item.seoTitle || item.title,
      seoDescription: item.seoDescription || item.excerpt || ""
    }
  });
});


});

// Health / debug
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    build: BUILD_ID,
    node: process.version,
    cwd: process.cwd(),
    dbPath: path.join(__dirname, "data", "db.json")
  });
});

// Debug: list routes (helps verify correct server is running)
app.get("/api/debug/routes", (req, res) => {
  try{
    const routes = [];
    const stack = (app._router && app._router.stack) ? app._router.stack : [];
    stack.forEach(layer => {
      if (layer.route && layer.route.path) {
        const methods = Object.keys(layer.route.methods || {}).filter(k => layer.route.methods[k]).map(k => k.toUpperCase());
        routes.push({ path: layer.route.path, methods });
      }
    });
    routes.sort((a,b)=>a.path.localeCompare(b.path));
    res.json({ ok: true, build: BUILD_ID, count: routes.length, routes });
  }catch(e){
    res.status(500).json({ ok:false, error:"ROUTES_ENUM_FAIL" });
  }
});

// --- Auth ---
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const db = readDB();
  const user = db.users.find(u => (u.email || "").toLowerCase() === String(email || "").toLowerCase());
  if (!user) return res.status(400).json({ ok: false, error: "INVALID_CREDENTIALS" });

  const ok = bcrypt.compareSync(String(password || ""), user.passwordHash);
  if (!ok) return res.status(400).json({ ok: false, error: "INVALID_CREDENTIALS" });

  req.session.userId = user.id;
  req.session.email = user.email;
  res.json({ ok: true, user: { id: user.id, email: user.email } });
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/admin/me", requireAuth, (req, res) => {
  res.json({ ok: true, user: { id: req.session.userId, email: req.session.email } });
});


// --- Admin: Upload ---
app.post("/api/admin/upload", requireAuth, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ ok: false, error: "NO_FILE" });
  const publicPath = "/uploads/" + req.file.filename;
  res.json({ ok: true, url: publicPath });
});

// --- Admin: Settings ---
app.get("/api/admin/settings", requireAuth, (req, res) => {
  const db = readDB();
  res.json({ ok: true, settings: db.settings });
});

app.put("/api/admin/settings", requireAuth, (req, res) => {
  const db = readDB();
  db.settings = { ...db.settings, ...(req.body || {}) };
  writeDB(db);
  res.json({ ok: true, settings: db.settings });
});

// --- Admin: Sections ---
app.get("/api/admin/sections", requireAuth, (req, res) => {
  const db = readDB();
  res.json({ ok: true, sections: db.sections });
});

app.put("/api/admin/sections/:key", requireAuth, (req, res) => {
  const key = req.params.key;
  const db = readDB();
  if (!db.sections[key]) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
  // expect { it: {...}, ru: {...} } partial
  db.sections[key] = { ...db.sections[key], ...(req.body || {}) };
  writeDB(db);
  res.json({ ok: true, section: db.sections[key] });
});

// --- Admin: News CRUD ---
function ensureUniqueSlug(db, desired, currentId=null){
  let base = String(desired || "news").toLowerCase().trim();
  base = base.replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!base) base = "news";
  let slug = base;
  let i = 2;
  while ((db.news || []).some(n => String(n.slug) === slug && Number(n.id) !== Number(currentId))) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

app.get("/api/admin/news", requireAuth, (req, res) => {
  const db = readDB();
  const items = (db.news || []).slice().sort((a,b)=> (b.date||"").localeCompare(a.date||""));
  res.json({ ok: true, news: items });
});

app.post("/api/admin/news", requireAuth, (req, res) => {
  const db = readDB();
  const body = req.body || {};
  const title = String(body.title || "").trim();
  const date = String(body.date || "").trim(); // YYYY-MM-DD
  if (!title || !date) return res.status(400).json({ ok: false, error: "VALIDATION" });

  const nextId = (db.news.reduce((m, x) => Math.max(m, x.id || 0), 0) || 0) + 1;
  const slug = ensureUniqueSlug(db, body.slug || title, nextId);

  const now = new Date().toISOString();
  const item = {
    id: nextId,
    slug,
    title,
    date,
    featured: !!body.featured,
    status: (body.status === "draft") ? "draft" : "published",
    excerpt: String(body.excerpt || "").trim(),
    contentHtml: String(body.contentHtml || "").trim() || "<p></p>",
    coverImage: String(body.coverImage || "").trim(),
    tags: Array.isArray(body.tags) ? body.tags.map(t => String(t).trim()).filter(Boolean).slice(0, 20) : [],
    author: String(body.author || "ALMAEGI").trim(),
    externalUrl: String(body.externalUrl || "").trim(),
    seoTitle: String(body.seoTitle || title).trim(),
    seoDescription: String(body.seoDescription || body.excerpt || "").trim(),
    createdAt: now,
    updatedAt: now
  };

  // internal url used by landing (kept for backward compat)
  item.url = `/news/${item.slug}`;

  db.news.push(item);
  writeDB(db);
  res.json({ ok: true, item });
});

app.put("/api/admin/news/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const db = readDB();
  const idx = (db.news || []).findIndex(x => Number(x.id) === id);
  if (idx < 0) return res.status(404).json({ ok: false, error: "NOT_FOUND" });

  const cur = db.news[idx];
  const body = req.body || {};

  const title = body.title !== undefined ? String(body.title).trim() : cur.title;
  const date = body.date !== undefined ? String(body.date).trim() : cur.date;
  const desiredSlug = body.slug !== undefined ? String(body.slug).trim() : cur.slug;

  const slug = ensureUniqueSlug(db, desiredSlug || title, id);

  const item = {
    ...cur,
    title,
    date,
    slug,
    url: `/news/${slug}`,
    featured: body.featured !== undefined ? !!body.featured : cur.featured,
    status: body.status !== undefined ? ((body.status === "draft") ? "draft" : "published") : (cur.status || "published"),
    excerpt: body.excerpt !== undefined ? String(body.excerpt).trim() : (cur.excerpt || ""),
    contentHtml: body.contentHtml !== undefined ? String(body.contentHtml) : (cur.contentHtml || ""),
    coverImage: body.coverImage !== undefined ? String(body.coverImage).trim() : (cur.coverImage || ""),
    tags: body.tags !== undefined ? (Array.isArray(body.tags) ? body.tags.map(t => String(t).trim()).filter(Boolean).slice(0, 20) : []) : (cur.tags || []),
    author: body.author !== undefined ? String(body.author).trim() : (cur.author || "ALMAEGI"),
    externalUrl: body.externalUrl !== undefined ? String(body.externalUrl).trim() : (cur.externalUrl || ""),
    seoTitle: body.seoTitle !== undefined ? String(body.seoTitle).trim() : (cur.seoTitle || title),
    seoDescription: body.seoDescription !== undefined ? String(body.seoDescription).trim() : (cur.seoDescription || cur.excerpt || ""),
    updatedAt: new Date().toISOString()
  };

  db.news[idx] = item;
  writeDB(db);
  res.json({ ok: true, item });
});

app.delete("/api/admin/news/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const db = readDB();
  const before = (db.news || []).length;
  db.news = (db.news || []).filter(x => Number(x.id) !== id);
  if (db.news.length === before) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
  writeDB(db);
  res.json({ ok: true });
});

// --- Admin: Users ---
app.get("/api/admin/users", requireAuth, (req, res) => {
  const db = readDB();
  res.json({ ok: true, users: db.users.map(u => ({ id: u.id, email: u.email, createdAt: u.createdAt })) });
});

app.post("/api/admin/users", requireAuth, (req, res) => {
  const db = readDB();
  const { email, password } = req.body || {};
  const e = String(email || "").trim().toLowerCase();
  if (!e || !password) return res.status(400).json({ ok: false, error: "VALIDATION" });
  if (db.users.some(u => (u.email || "").toLowerCase() === e)) return res.status(400).json({ ok: false, error: "EMAIL_EXISTS" });

  const nextId = (db.users.reduce((m, x) => Math.max(m, x.id || 0), 0) || 0) + 1;
  const passwordHash = bcrypt.hashSync(String(password), 10);
  const user = { id: nextId, email: e, passwordHash, createdAt: new Date().toISOString() };
  db.users.push(user);
  writeDB(db);
  res.json({ ok: true, user: { id: user.id, email: user.email, createdAt: user.createdAt } });
});

app.post("/api/admin/users/change-password", requireAuth, (req, res) => {
  const db = readDB();
  const { oldPassword, newPassword } = req.body || {};
  const user = db.users.find(u => u.id === req.session.userId);
  if (!user) return res.status(400).json({ ok: false, error: "INVALID" });

  const ok = bcrypt.compareSync(String(oldPassword || ""), user.passwordHash);
  if (!ok) return res.status(400).json({ ok: false, error: "INVALID_OLD_PASSWORD" });
  if (!newPassword || String(newPassword).length < 6) return res.status(400).json({ ok: false, error: "WEAK_PASSWORD" });

  user.passwordHash = bcrypt.hashSync(String(newPassword), 10);
  writeDB(db);
  res.json({ ok: true });
});




// Error handler (uploads/JSON)
app.use((err, req, res, next) => {
  if (!err) return next();
  if (String(err.message || "").includes("Only images allowed")) {
    return res.status(400).json({ ok: false, error: "ONLY_IMAGES" });
  }
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ ok: false, error: "FILE_TOO_LARGE" });
  }
  console.error("SERVER_ERROR:", err);
  // If API request, return JSON; otherwise simple text
  if (String(req.path || "").startsWith("/api/")) {
    return res.status(500).json({ ok: false, error: "SERVER_ERROR" });
  }
  res.status(500).send("Server error");
});


// News page route (server-side render; no client fetch)
app.get("/news/:slug", (req, res) => {
  const slug = String(req.params.slug || "");
  const db = readDB();
  const item = (db.news || []).find(n => String(n.slug) === slug);
  if (!item) {
    res.status(404).send(renderNewsHtml({
      title: "Not found",
      excerpt: "Эта новость не найдена.",
      date: "",
      author: "ALMAEGI",
      contentHtml: "<p>Проверь ссылку или создай новость в админке.</p>",
      tags: []
    }, { theme: (db.settings && db.settings.themeDefault) || "dark" }));
    return;
  }

  const wantsPreview = String(req.query.preview || "") === "1";
  const isAdmin = !!(req.session && req.session.userId);
  const status = String(item.status || "published");

  if (status !== "published") {
    if (!wantsPreview || !isAdmin) {
      res.status(404).send(renderNewsHtml({
        title: "Not found",
        excerpt: "Эта новость в черновике (preview доступен только админу).",
        date: "",
        author: "ALMAEGI",
        contentHtml: "<p>Открой страницу из админки или залогинься в /admin и добавь ?preview=1</p>",
        tags: []
      }, { theme: (db.settings && db.settings.themeDefault) || "dark" }));
      return;
    }
  }

  const html = renderNewsHtml(item, {
    theme: (db.settings && db.settings.themeDefault) || "dark",
    preview: (status !== "published") && wantsPreview,
    isAdmin
  });

  res.send(html);
});


// Unknown API route -> JSON 404 (avoid returning HTML to fetch callers)
app.use("/api", (req, res) => {
  res.status(404).json({ ok: false, error: "API_NOT_FOUND", path: req.originalUrl, build: BUILD_ID });
});


// Fallback to landing
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`ALMAEGI server running on http://localhost:${PORT}`);
  console.log(`Landing: http://localhost:${PORT}`);
  console.log(`Admin:   http://localhost:${PORT}/admin`);
});
