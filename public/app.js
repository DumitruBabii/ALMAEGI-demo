// Smooth anchors
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  const el = document.querySelector(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({behavior:'smooth', block:'start'});
  history.replaceState(null, '', id);
});

// Drawer
const drawer = document.getElementById('drawer');
const openMenu = document.getElementById('openMenu');
const closeMenu = document.getElementById('closeMenu');
const setDrawer = (open) => {
  drawer?.setAttribute('aria-hidden', open ? 'false' : 'true');
  document.body.style.overflow = open ? 'hidden' : '';
};
openMenu?.addEventListener('click', () => setDrawer(true));
closeMenu?.addEventListener('click', () => setDrawer(false));
drawer?.addEventListener('click', (e) => { if (e.target === drawer) setDrawer(false); });
document.querySelectorAll('[data-drawer-link]').forEach(a => a.addEventListener('click', ()=>setDrawer(false)));
document.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') setDrawer(false); });

// Theme toggle (light/dark) with persistence
const root = document.documentElement;
const themeBtn = document.getElementById('themeToggle');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  try { localStorage.setItem('theme', theme); } catch {}
}
function initTheme(defaultThemeFromServer) {
  let t = null;
  try { t = localStorage.getItem('theme'); } catch {}
  if (t === 'light' || t === 'dark') return applyTheme(t);
  // If user didn't choose, use server default, else system
  if (defaultThemeFromServer === 'light' || defaultThemeFromServer === 'dark') return applyTheme(defaultThemeFromServer);
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(prefersLight ? 'light' : 'dark');
}
themeBtn?.addEventListener('click', () => {
  const cur = root.getAttribute('data-theme') || 'dark';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
});

// Language toggle (IT/RU) – keep UI strings + load section texts from API
const dict = {
  it: {
    nav_value: "Perché noi",
    nav_services: "Servizi",
    nav_process: "Come lavoriamo",
    nav_news: "Notizie",
    nav_contact: "Contatti",
    nav_cta: "Richiedi una consulenza",
    drawer_hint: "Suggerimento: premi <span class='kbd'>Esc</span> per chiudere.",

    hero_cta_primary: "Parla con noi",
    hero_cta_secondary: "Vedi i servizi",
    hero_call: "Chiama",

    kpi_1_big: "Prima agenzia IT in MD",
    kpi_1_small:"Marketing & comunicazione italiana in Moldova",
    kpi_2_big:"Rete di partner",
    kpi_2_small:"Collaboratori locali e internazionali",
    kpi_3_big:"Progetti su misura",
    kpi_3_small:"Soluzioni personalizzate, end‑to‑end",
    kpi_4_big:"Focus business",
    kpi_4_small:"Opportunità, investimenti, turismo",

    v1_title:"Ponte Italia ↔ Moldova",
    v1_body:"Supportiamo aziende italiane nell’espansione, facilitando l’ingresso nel mercato locale e le opportunità di business.",
    v2_title:"Strategia prima di tutto",
    v2_body:"Ricerca di mercato, posizionamento e piano d’azione: niente “tentativi”, solo obiettivi chiari e misurabili.",
    v3_title:"Rete e relazioni",
    v3_body:"Relazioni con istituzioni e professionisti: una rete che accelera decisioni, contatti e collaborazione.",

    s1_title:"Marketing",
    s1_body:"Strategia, ricerche di mercato e campagne di promozione mirate per crescita e brand awareness.",
    s2_title:"Comunicazione & Media",
    s2_body:"Media strategy, PR, conferenze stampa e contenuti per canali digitali e tradizionali.",
    s3_title:"Branding & Design",
    s3_body:"Logo, identità visiva e materiali coerenti per presentarsi in modo professionale e riconoscibile.",

    p1_title:"Call & obiettivi",
    p1_body:"Capire contesto, target, vincoli, risultati attesi e tempistiche.",
    p2_title:"Ricerca & insight",
    p2_body:"Analisi mercato, competitor e opportunità specifiche per Moldova.",
    p3_title:"Piano operativo",
    p3_body:"Strategia, canali, messaggi, budget e KPI. Un documento chiaro e attuabile.",
    p4_title:"Esecuzione & report",
    p4_body:"Implementazione, ottimizzazione continua e report periodici.",

    news_title:"Notizie & attività",
    news_sub:"Gli ultimi aggiornamenti — gestibili dall’admin.",
    news_pick:"In evidenza",
    news_pick_body:"Eventi, partnership e iniziative: credibilità e fiducia.",
    news_admin:"Admin →",
    news_block_title:"Idea per migliorare",
    news_block_body:"Porta le notizie “dentro” la landing: 3–5 card con immagini, data e CTA. Aumenta fiducia e conversione senza distrarre.",
    news_block_hint:"Suggerimento: aggiungere anche loghi/partner e testimonianze.",

    contact_direct:"Contatto diretto",
    contact_tel_label:"Tel",
    contact_social:"Social",
    contact_hours:"Orari",
    contact_hours_body:"Lun–Ven: 09:00–18:00<br/>Risposta entro 1–2 giorni lavorativi.",

    form_title:"Richiesta rapida",
    form_name:"Nome",
    form_email:"Email",
    form_topic:"Di cosa hai bisogno?",
    form_message:"Messaggio",
    form_submit:"Invia",

    footer_services:"Servizi",
    footer_contact:"Contatti",
  },
  ru: {
    nav_value: "Почему мы",
    nav_services: "Услуги",
    nav_process: "Как работаем",
    nav_news: "Новости",
    nav_contact: "Контакты",
    nav_cta: "Запросить консультацию",
    drawer_hint: "Подсказка: нажмите <span class='kbd'>Esc</span>, чтобы закрыть.",

    hero_cta_primary: "Связаться",
    hero_cta_secondary: "Смотреть услуги",
    hero_call: "Позвонить",

    kpi_1_big: "Первое IT‑агентство в MD",
    kpi_1_small:"Итальянский маркетинг и коммуникации в Молдове",
    kpi_2_big:"Сеть партнёров",
    kpi_2_small:"Локальные и международные контакты",
    kpi_3_big:"Проекты под задачу",
    kpi_3_small:"Персональные решения end‑to‑end",
    kpi_4_big:"Фокус на бизнес",
    kpi_4_small:"Возможности, инвестиции, туризм",

    v1_title:"Италия ↔ Молдова",
    v1_body:"Сопровождаем итальянские компании при выходе на рынок Молдовы и в поиске бизнес‑возможностей.",
    v2_title:"Стратегия прежде всего",
    v2_body:"Аналитика, позиционирование и план действий — без «угадываний», только измеримые цели.",
    v3_title:"Связи и отношения",
    v3_body:"Контакты с институтами и экспертами — ускоряем решения и коммуникацию.",

    s1_title:"Маркетинг",
    s1_body:"Стратегия, исследования рынка и промо‑кампании для роста и узнаваемости.",
    s2_title:"Коммуникации и медиа",
    s2_body:"Медиа‑стратегия, PR, пресс‑активности и контент для digital и офлайн‑каналов.",
    s3_title:"Брендинг и дизайн",
    s3_body:"Логотип, визуальная идентика и материалы — единый стиль и профессиональная подача.",

    p1_title:"Звонок и цели",
    p1_body:"Уточняем контекст, аудиторию, ограничения, сроки и ожидания.",
    p2_title:"Исследование и инсайты",
    p2_body:"Анализ рынка, конкурентов и возможностей именно для Молдовы.",
    p3_title:"План действий",
    p3_body:"Стратегия, каналы, сообщения, бюджет и KPI — понятный документ для запуска.",
    p4_title:"Реализация и отчётность",
    p4_body:"Запуск, оптимизация и регулярные отчёты.",

    news_title:"Новости и активность",
    news_sub:"Последние обновления — управляются из админки.",
    news_pick:"Важное",
    news_pick_body:"События, партнёрства и инициативы: доверие и репутация.",
    news_admin:"Админка →",
    news_block_title:"Идея улучшения",
    news_block_body:"Вынести новости в лендинг: 3–5 карточек с датой, фото и CTA. Это повышает доверие и конверсию.",
    news_block_hint:"Совет: добавьте логотипы партнёров и отзывы.",

    contact_direct:"Прямые контакты",
    contact_tel_label:"Тел.",
    contact_social:"Соцсети",
    contact_hours:"Время работы",
    contact_hours_body:"Пн–Пт: 09:00–18:00<br/>Ответ в течение 1–2 рабочих дней.",

    form_title:"Быстрый запрос",
    form_name:"Имя",
    form_email:"Email",
    form_topic:"Что нужно?",
    form_message:"Сообщение",
    form_submit:"Отправить",

    footer_services:"Услуги",
    footer_contact:"Контакты",
  },

  ro: {
    nav_value: "De ce noi",
    nav_services: "Servicii",
    nav_process: "Cum lucrăm",
    nav_news: "Noutăți",
    nav_contact: "Contacte",
    nav_cta: "Cere o consultanță",
    drawer_hint: "Sfat: apasă <span class='kbd'>Esc</span> pentru a închide.",

    hero_cta_primary: "Vorbește cu noi",
    hero_cta_secondary: "Vezi serviciile",
    hero_call: "Sună",

    kpi_1_big: "Prima agenție IT în MD",
    kpi_1_small:"Marketing & comunicare italiană în Moldova",
    kpi_2_big:"Rețea de parteneri",
    kpi_2_small:"Colaboratori locali și internaționali",
    kpi_3_big:"Proiecte personalizate",
    kpi_3_small:"Soluții end‑to‑end",
    kpi_4_big:"Focus pe business",
    kpi_4_small:"Oportunități, investiții, turism",

    v1_title:"Punte Italia ↔ Moldova",
    v1_body:"Sprijinim companiile italiene în extindere, facilitând intrarea pe piața locală și oportunități de business.",
    v2_title:"Strategia înainte de toate",
    v2_body:"Cercetare de piață, poziționare și plan de acțiune: fără „încercări”, doar obiective clare și măsurabile.",
    v3_title:"Relații și rețea",
    v3_body:"Relații cu instituții și profesioniști: o rețea care accelerează decizii și colaborarea.",

    s1_title:"Marketing",
    s1_body:"Strategie, cercetări de piață și campanii țintite pentru creștere și notorietate.",
    s2_title:"Comunicare & Media",
    s2_body:"Strategie media, PR, conferințe de presă și conținut pentru canale digitale și tradiționale.",
    s3_title:"Branding & Design",
    s3_body:"Logo, identitate vizuală și materiale coerente pentru o prezentare profesionistă.",

    p1_title:"Call & obiective",
    p1_body:"Înțelegem contextul, publicul, constrângerile, rezultatele și termenele.",
    p2_title:"Cercetare & insight",
    p2_body:"Analiză de piață, competitori și oportunități specifice pentru Moldova.",
    p3_title:"Plan operațional",
    p3_body:"Strategie, canale, mesaje, buget și KPI. Un document clar și aplicabil.",
    p4_title:"Execuție & rapoarte",
    p4_body:"Implementare, optimizare continuă și rapoarte periodice.",

    news_title:"Noutăți & activitate",
    news_sub:"Ultimele actualizări — gestionate din admin.",
    news_pick:"În evidență",
    news_pick_body:"Evenimente, parteneriate și inițiative: credibilitate și încredere.",
    news_admin:"Admin →",
    news_block_title:"Idee de îmbunătățire",
    news_block_body:"Adu noutățile în landing: 3–5 carduri cu dată, imagine și CTA. Crește încrederea și conversia fără a distrage.",
    news_block_hint:"Sfat: adaugă și logouri/parteneri și testimoniale.",

    contact_direct:"Contact direct",
    contact_tel_label:"Tel",
    contact_social:"Social",
    contact_hours:"Program",
    contact_hours_body:"Lun–Vin: 09:00–18:00<br/>Răspuns în 1–2 zile lucrătoare.",

    form_title:"Cerere rapidă",
    form_name:"Nume",
    form_email:"Email",
    form_topic:"De ce ai nevoie?",
    form_message:"Mesaj",
    form_submit:"Trimite",

    footer_services:"Servicii",
    footer_contact:"Contacte",
  }
};

let currentLang = 'it';
function setLang(lang, content) {
  currentLang = lang;
  document.getElementById('langIT')?.setAttribute('aria-pressed', lang === 'it' ? 'true' : 'false');
  document.getElementById('langRU')?.setAttribute('aria-pressed', lang === 'ru' ? 'true' : 'false');
  document.getElementById('langRO')?.setAttribute('aria-pressed', lang === 'ro' ? 'true' : 'false');
  document.documentElement.lang = (lang === 'ru') ? 'ru' : (lang === 'ro') ? 'ro' : 'it';

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = dict?.[lang]?.[key];
    if (val) el.innerHTML = val;
  });

  // section texts from server
  const s = content?.sections;
  if (s?.hero?.[lang]) {
    document.getElementById('heroBadge').textContent = s.hero[lang].badge || '';
    document.getElementById('heroTitle').textContent = s.hero[lang].title || '';
    document.getElementById('heroLead').textContent = s.hero[lang].lead || '';
  }
  if (s?.value?.[lang]) {
    document.getElementById('valueTitle').textContent = s.value[lang].title || '';
    document.getElementById('valueSub').textContent = s.value[lang].sub || '';
  }
  if (s?.services?.[lang]) {
    document.getElementById('servicesTitle').textContent = s.services[lang].title || '';
    document.getElementById('servicesSub').textContent = s.services[lang].sub || '';
  }
  if (s?.process?.[lang]) {
    document.getElementById('processTitle').textContent = s.process[lang].title || '';
    document.getElementById('processSub').textContent = s.process[lang].sub || '';
  }
  if (s?.contact?.[lang]) {
    document.getElementById('contactTitle').textContent = s.contact[lang].title || '';
    document.getElementById('contactSub').textContent = s.contact[lang].sub || '';
    document.getElementById('contactNote').textContent = s.contact[lang].note || '';
  }

  // tagline per language
  const company = content?.settings?.company;
  const tagline = (lang === 'ru') ? company?.tagline_ru : (lang === 'ro') ? company?.tagline_ro : company?.tagline_it;
  if (tagline) document.getElementById('tagline').textContent = tagline;
}

document.getElementById('langIT')?.addEventListener('click', () => setLang('it', window.__CONTENT__));
document.getElementById('langRU')?.addEventListener('click', () => setLang('ru', window.__CONTENT__));
document.getElementById('langRO')?.addEventListener('click', () => setLang('ro', window.__CONTENT__));

// Lead form -> mailto
const form = document.getElementById('leadForm');
const hint = document.getElementById('formHint');
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const name = String(data.get('name')||'').trim();
  const email = String(data.get('email')||'').trim();
  const topic = String(data.get('topic')||'').trim();
  const msg = String(data.get('message')||'').trim();

  if (!name || !email || !topic) {
    hint.textContent = currentLang === 'ru'
      ? 'Заполните поля: имя, email и тема.'
      : 'Compila i campi: nome, email e argomento.';
    return;
  }

  const companyEmail = window.__CONTENT__?.settings?.company?.email || 'almaegi@yahoo.com';
  const subject = encodeURIComponent(`[ALMAEGI] ${topic}`);
  const body = encodeURIComponent(
    `Nome: ${name}\nEmail: ${email}\n\nRichiesta:\n${msg || '(nessun messaggio)'}\n\n— inviato dal landing`
  );

  window.location.href = `mailto:${companyEmail}?subject=${subject}&body=${body}`;

  hint.textContent = currentLang === 'ru'
    ? 'Откроется почтовый клиент — просто нажмите “Отправить”.'
    : 'Si aprirà il client di posta — premi “Invia”.';
});

function fmtDate(iso) {
  if (!iso) return "";
  // keep as YYYY-MM-DD for simplicity
  return iso;
}

// Load content from server
(async function init() {
  const res = await fetch("/api/public/content");
  const data = await res.json();
  if (!data.ok) return;

  window.__CONTENT__ = data;

  // Theme default from server (if user didn't choose)
  initTheme(data.settings?.themeDefault);

  // Fill company
  const c = data.settings?.company || {};
  document.getElementById('companyName').textContent = c.name || "ALMAEGI";
  document.getElementById('companyAddress').textContent = c.address || "";
  const phone = c.phone || "";
  document.getElementById('companyPhone').textContent = phone;
  // create tel href digits only
  const telHref = "tel:" + phone.replace(/[^\d+]/g, "");
  document.getElementById('companyPhone').setAttribute('href', telHref);
  document.getElementById('companyEmail').textContent = c.email || "";
  document.getElementById('companyEmail').setAttribute('href', "mailto:" + (c.email || ""));
  document.getElementById('emailFooter').textContent = c.email || "";
  document.getElementById('emailFooter').setAttribute('href', "mailto:" + (c.email || ""));

  const socials = data.settings?.socials || {};
  if (socials.facebook) document.getElementById('fbLink').href = socials.facebook;
  if (socials.instagram) document.getElementById('igLink').href = socials.instagram;

  // News render
  const list = document.getElementById('newsList');
  list.innerHTML = "";
  const items = (data.news || []).slice(0, 6);
  items.forEach(n => {
    const div = document.createElement('div');
    div.className = "post";
    const href = `/news/${n.slug}`;
    div.innerHTML = `
      <small>${fmtDate(n.date)}</small>
      <h4><a href="${href}">${n.title}</a></h4>
      ${n.excerpt ? `<div style="margin-top:6px;color:var(--muted);font-size:13px">${n.excerpt}</div>` : ''}
    `;
    list.appendChild(div);
  });

  // Language default IT
  setLang('it', data);

  document.getElementById('year').textContent = new Date().getFullYear();
})();
