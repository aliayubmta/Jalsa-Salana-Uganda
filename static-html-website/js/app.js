import QRCode from './qrcode.min.js';
import {
  ABOUT,
  COUNTRIES,
  EDITION,
  EXHIBITIONS,
  LANGUAGES,
  MEDIA_ASSETS,
  NEWS_ARTICLES,
  PROGRAMME_SESSIONS,
  REGISTRATION_CATEGORIES,
  SPEAKERS,
  TRANSLATIONS,
  VENUE,
  VOLUNTEER_DEPARTMENTS,
  YOUTUBE_CHANNEL,
} from './data.js';
import {
  buildCsv,
  FIELD_LIMITS,
  PRIMARY_ORGANIZER_EMAIL,
  removeRegistration,
  setRegistrationStatus,
  signInOrganizer,
  signOutOrganizer,
  subscribeOrganizerAuth,
  subscribeRegistrationsList,
  submitRegistration,
} from './firebase-db.js';

const LOCAL_PASSES_KEY = 'jalsa_local_passes';

const state = {
  route: '/',
  lang: 'en',
  programmeDay: 'all',
  programmeSearch: '',
  galleryCategory: 'All',
  aboutPurposeLang: 'both',
  aboutOpenFaq: 0,
  liveMode: 'recorded',
  activePass: null,
  savedPasses: loadLocalPasses(),
  familyMembers: [],
  organizerUser: null,
  isOrganizer: false,
  organizerRecords: [],
  organizerUnsub: null,
  organizerSearch: '',
  organizerScope: 'all',
  countdownInterval: null,
};

function loadLocalPasses() {
  try {
    const raw = localStorage.getItem(LOCAL_PASSES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalPass(pass) {
  const updated = [pass, ...state.savedPasses.filter((p) => p.referenceCode !== pass.referenceCode)].slice(0, 10);
  state.savedPasses = updated;
  try {
    localStorage.setItem(LOCAL_PASSES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

function esc(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function t(key, fallback) {
  return (TRANSLATIONS[state.lang] && TRANSLATIONS[state.lang][key]) || fallback;
}

function parseHashRoute() {
  const hash = (window.location.hash || '').replace(/^#/, '');
  if (!hash || hash === 'home') return '/';
  return hash.startsWith('/') ? hash : `/${hash}`;
}

function navigate(path) {
  const norm = path.startsWith('/') ? path : `/${path}`;
  state.route = norm;
  window.location.hash = norm === '/' ? '#home' : `#${norm.slice(1)}`;
  closeMobileDrawer();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyLanguage(code) {
  const langObj = LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
  state.lang = langObj.code;
  document.documentElement.lang = langObj.code;
  document.documentElement.dir = langObj.direction;

  const footerSelect = document.getElementById('footer-language');
  if (footerSelect) footerSelect.value = langObj.code;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key, el.textContent);
  });

  renderDrawer();
  render();
}

function closeMobileDrawer() {
  const drawer = document.getElementById('mobile-drawer');
  const toggle = document.getElementById('mobile-menu-toggle');
  if (drawer) drawer.classList.add('hidden');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
}

function renderDrawer() {
  const linksEl = document.getElementById('drawer-links');
  const langsEl = document.getElementById('drawer-lang-buttons');
  if (linksEl) {
    const allLinks = [
      { path: '/', label: t('nav.home', 'Home') },
      { path: '/about', label: t('nav.about', 'About Jalsa') },
      { path: '/programme', label: t('nav.programme', 'Programme Timetable') },
      { path: '/speakers', label: 'Speakers & Guests' },
      { path: '/live', label: t('nav.livestream', 'Live Streaming') },
      { path: '/gallery', label: t('nav.gallery', 'Media Gallery') },
      { path: '/news', label: t('nav.news', 'News & Notices') },
      { path: '/venue', label: 'Venue & Directions' },
      { path: '/volunteer', label: 'Volunteer Registration' },
      { path: '/contact', label: t('nav.contact', 'Contact Desk') },
      { path: '/registration', label: t('nav.registration', 'Participant Registration') },
    ];
    linksEl.innerHTML = allLinks
      .map(
        (l) =>
          `<a href="#${l.path === '/' ? 'home' : l.path.slice(1)}" class="drawer-link ${
            state.route === l.path ? 'active' : ''
          }" data-nav="${l.path}">${esc(l.label)}</a>`
      )
      .join('');
  }
  if (langsEl) {
    langsEl.innerHTML = LANGUAGES.map(
      (l) =>
        `<button type="button" class="lang-pill ${state.lang === l.code ? 'active' : ''}" data-lang="${l.code}">${esc(
          l.nativeName
        )}</button>`
    ).join('');
  }
}

function updateActiveNav() {
  document.querySelectorAll('.desktop-nav .nav-link').forEach((el) => {
    const path = el.getAttribute('data-nav');
    el.classList.toggle('active', path === state.route);
  });
  renderDrawer();
}

/* ---------------- Modals ---------------- */
function openModal(html, dark = false) {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-content');
  if (!root || !card) return;
  card.className = dark ? 'modal-card modal-dark' : 'modal-card';
  card.innerHTML = html;
  root.classList.remove('hidden');
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.classList.add('hidden');
}

function showLegalModal(type) {
  const title = type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions';
  const body =
    type === 'privacy'
      ? 'Participant and volunteer records submitted through this platform are used solely for Jalsa Salana Uganda event coordination, safety, hospitality, and official communication.'
      : 'Attendance and registration are subject to official guidelines issued by the Jalsa Salana Uganda Organising Committee.';
  openModal(`
    <h3 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);margin-bottom:0.75rem;">${title}</h3>
    <p style="font-size:0.9rem;color:rgba(23,42,38,0.82);line-height:1.65;">${body}</p>
    <div style="margin-top:1.5rem;display:flex;justify-content:flex-end;">
      <button type="button" class="btn btn-primary btn-sm" data-close-modal>Close</button>
    </div>
  `);
}

function showImageModal(src, title, caption = '') {
  openModal(
    `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:0.9rem 1.25rem;border-bottom:1px solid rgba(255,255,255,0.1);">
      <span style="font-size:0.9rem;font-weight:600;">${esc(title)}</span>
      <button type="button" class="icon-btn icon-btn-light" data-close-modal aria-label="Close">&times;</button>
    </div>
    <div style="background:#000;display:flex;justify-content:center;max-height:74vh;">
      <img src="${esc(src)}" alt="${esc(title)}" style="max-height:74vh;width:auto;object-fit:contain;" />
    </div>
    ${caption ? `<p style="padding:0.85rem 1.25rem;font-size:0.85rem;color:rgba(247,244,234,0.8);">${esc(caption)}</p>` : ''}
  `,
    true
  );
}

function showArticleModal(articleId) {
  const art = NEWS_ARTICLES.find((a) => a.id === Number(articleId));
  if (!art) return;
  const dateStr = new Date(art.publishedAt).toLocaleDateString('en-UG', { dateStyle: 'long' });
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
      <span style="font-size:0.75rem;font-weight:700;color:var(--emerald-forest);">${esc(art.category)} · ${esc(dateStr)}</span>
      <button type="button" class="icon-btn" data-close-modal aria-label="Close">&times;</button>
    </div>
    <h2 class="font-display" style="font-size:1.65rem;color:var(--emerald-deep);margin-bottom:1rem;">${esc(art.title)}</h2>
    <div class="aspect-16-9" style="border-radius:0.75rem;margin-bottom:1.15rem;">
      <img src="${esc(art.coverImageUrl)}" alt="${esc(art.title)}" />
    </div>
    <div style="font-size:0.95rem;color:rgba(23,42,38,0.86);line-height:1.7;white-space:pre-line;">${esc(art.content)}</div>
    <div style="margin-top:1.25rem;padding-top:0.85rem;border-top:1px solid var(--border-subtle);font-size:0.78rem;color:rgba(23,42,38,0.6);">
      Published by ${esc(art.authorName)}
    </div>
  `);
}

/* ---------------- Countdown ---------------- */
function getCountdownParts() {
  const now = Date.now();
  const start = new Date(EDITION.startDate).getTime();
  const end = new Date(EDITION.endDate).getTime();
  if (now >= end) return { status: 'concluded', days: 0, hours: 0, minutes: 0, seconds: 0 };
  if (now >= start) return { status: 'ongoing', days: 0, hours: 0, minutes: 0, seconds: 0 };
  const diff = start - now;
  return {
    status: 'upcoming',
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function tickCountdown() {
  const daysEl = document.getElementById('cd-days');
  if (!daysEl) return;
  const p = getCountdownParts();
  document.getElementById('cd-days').textContent = String(p.days).padStart(2, '0');
  document.getElementById('cd-hours').textContent = String(p.hours).padStart(2, '0');
  document.getElementById('cd-minutes').textContent = String(p.minutes).padStart(2, '0');
  document.getElementById('cd-seconds').textContent = String(p.seconds).padStart(2, '0');
}

/* ---------------- Page Views ---------------- */
function renderHome() {
  const cd = getCountdownParts();
  const highlights = [
    { title: 'Online Registration', desc: 'Register as an individual, family, or international delegate and receive your QR pass.', path: '/registration' },
    { title: 'Event Programme', desc: 'Explore session timings, addresses, prayer schedules, and speaker appearances.', path: '/programme' },
    { title: 'Volunteer Service', desc: 'Apply to serve in hospitality, security, transport, or technical convention teams.', path: '/volunteer' },
    { title: 'Live Streaming', desc: 'Watch live exclusively on HILL TV (Sami Wa Basri Uganda Dept) and access recorded addresses.', path: '/live' },
    { title: 'Venue & Directions', desc: 'Directions to Rabwah Farm, Kyantamba, Kiboga District, parking, and facilities.', path: '/venue' },
    { title: 'Latest Announcements', desc: 'Read official notices and updates from the National Organising Committee.', path: '/news' },
  ];

  const featuredSessions = PROGRAMME_SESSIONS.filter((s) => s.isHighlighted);
  const featuredNews = NEWS_ARTICLES.slice(0, 2);

  return `
    <section class="hero-section">
      <img src="assets/aistudio/WhatsApp_Image_2026-12-02_at_01.25.28__3__2d762b63.jpeg" alt="Congregation gathered inside the main Jalsa Salana Uganda pavilion tent" class="hero-bg-img" />
      <div class="hero-overlay"></div>
      <div class="hero-lattice islamic-lattice-bg"></div>
      <div class="container">
        <div class="hero-content">
          <p class="hero-bismillah" dir="rtl" lang="ar">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
          <div class="hero-kicker">
            <span>Ahmadiyya Muslim Community Uganda</span>
            <span class="text-gold">&middot;</span>
            <span>Annual Spiritual Convention</span>
          </div>
          <h1 class="hero-title">${esc(t('hero.heading', EDITION.title.toUpperCase()))}</h1>
          <p class="hero-subtitle">${esc(t('hero.subheading', EDITION.subtitle))}</p>
          <p class="hero-theme">Theme: <span class="text-gold">${esc(EDITION.theme)}</span></p>
          <p class="hero-tagline">${esc(EDITION.tagline)}</p>
          <div class="hero-meta-row">
            <span class="hero-meta-item"><strong class="text-gold">&#128197;</strong> 8–10 January 2027</span>
            <span class="hero-meta-item"><strong class="text-gold">&#128205;</strong> ${esc(EDITION.venueSummary)}</span>
          </div>
          <div class="hero-cta-row">
            <a href="#registration" class="btn btn-gold btn-lg" data-nav="/registration">${esc(t('cta.registerNow', 'REGISTER NOW'))} &rarr;</a>
            <a href="#programme" class="btn btn-outline-light btn-lg" data-nav="/programme">${esc(t('cta.exploreProgramme', 'VIEW PROGRAMME'))}</a>
            <a href="#live" class="btn btn-ghost-gold btn-lg" data-nav="/live">&#9679; ${esc(t('cta.watchLive', 'WATCH LIVE'))}</a>
          </div>
        </div>
      </div>
    </section>

    <section class="container countdown-wrap">
      <div class="countdown-card">
        <div class="stack-sm">
          <p class="section-kicker">Countdown to ${esc(EDITION.title)} &middot; ${esc(EDITION.timezone)}</p>
          <h2 class="font-display" style="font-size:1.75rem;color:var(--emerald-deep);">8 January 2027</h2>
          <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);">${esc(EDITION.venueSummary)}</p>
        </div>
        <div class="countdown-boxes">
          <div class="countdown-box"><div class="countdown-num" id="cd-days">${String(cd.days).padStart(2, '0')}</div><div class="countdown-label">Days</div></div>
          <div class="countdown-box"><div class="countdown-num" id="cd-hours">${String(cd.hours).padStart(2, '0')}</div><div class="countdown-label">Hours</div></div>
          <div class="countdown-box"><div class="countdown-num" id="cd-minutes">${String(cd.minutes).padStart(2, '0')}</div><div class="countdown-label">Minutes</div></div>
          <div class="countdown-box"><div class="countdown-num" id="cd-seconds">${String(cd.seconds).padStart(2, '0')}</div><div class="countdown-label">Seconds</div></div>
        </div>
      </div>
    </section>

    <section class="section container">
      <div class="section-header-flex">
        <div>
          <p class="section-kicker">Delegate Services</p>
          <h2 class="section-title">Prepare for Jalsa Salana Uganda</h2>
        </div>
        <p style="font-size:0.875rem;color:rgba(23,42,38,0.7);max-width:420px;">
          Essential portals for participant registration, hospitality, programme timetables, and real-time updates.
        </p>
      </div>
      <div class="grid grid-3">
        ${highlights
          .map(
            (c, i) => `
          <a href="#${c.path.slice(1)}" class="card card-interactive stack-sm" data-nav="${c.path}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
              <div class="portal-icon-box">0${i + 1}</div>
              <span class="font-mono" style="font-size:0.75rem;color:rgba(11,89,68,0.65);">PORTAL</span>
            </div>
            <h3 class="font-display" style="font-size:1.25rem;color:var(--emerald-deep);">${esc(c.title)}</h3>
            <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);line-height:1.55;">${esc(c.desc)}</p>
            <span style="font-size:0.78rem;font-weight:700;color:var(--emerald-forest);margin-top:0.25rem;">Open Portal &rarr;</span>
          </a>`
          )
          .join('')}
      </div>
    </section>

    <section class="section section-white">
      <div class="container split-12" style="align-items:stretch;">
        <div class="col-span-6" style="min-height:330px;border-radius:1rem;overflow:hidden;border:1px solid var(--border-subtle);">
          <img src="assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.00_b7155b27.jpeg" alt="Congregation gathered under the Jalsa Salana Uganda pavilion tent" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <div class="col-span-6 stack-md" style="justify-content:center;">
          <p class="section-kicker">Spiritual Purpose &amp; Heritage</p>
          <h2 class="section-title">What is Jalsa Salana?</h2>
          <p style="font-size:0.98rem;color:rgba(23,42,38,0.85);line-height:1.65;">${esc(ABOUT.overview)}</p>
          <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);line-height:1.6;">${esc(ABOUT.history)}</p>
          <div class="grid grid-2" style="padding-top:0.75rem;border-top:1px solid var(--border-subtle);">
            ${ABOUT.objectives
              .slice(0, 4)
              .map(
                (obj, idx) =>
                  `<div style="font-size:0.84rem;color:rgba(23,42,38,0.82);"><span class="font-mono text-gold" style="font-weight:700;margin-right:0.4rem;">0${
                    idx + 1
                  }.</span>${esc(obj)}</div>`
              )
              .join('')}
          </div>
          <div class="row-wrap" style="padding-top:0.5rem;">
            <a href="#about" class="btn btn-primary" data-nav="/about">Read History, Prayers &amp; Luganda Guide &rarr;</a>
            <a href="#volunteer" class="btn btn-sage" data-nav="/volunteer">Serve as a Volunteer</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section container stack-lg">
      <div class="card-sage" style="padding:2rem;">
        <div class="section-header-flex" style="margin-bottom:1.25rem;">
          <div>
            <p class="section-kicker">Official Specification</p>
            <h2 class="font-display" style="font-size:1.65rem;color:var(--emerald-deep);">${esc(EDITION.title)} — Key Event Information</h2>
          </div>
          <span style="font-size:0.78rem;color:var(--emerald-deep);">Edition Year: <strong class="font-mono">2027</strong></span>
        </div>
        <div class="grid grid-3">
          <div class="card"><p class="section-kicker">Event Dates</p><p class="font-display" style="font-size:1.1rem;font-weight:600;color:var(--emerald-deep);">8–10 January 2027</p><p style="font-size:0.75rem;color:rgba(23,42,38,0.65);margin-top:0.25rem;">${esc(EDITION.durationText)}</p></div>
          <div class="card"><p class="section-kicker">Venue</p><p class="font-display" style="font-size:1.1rem;font-weight:600;color:var(--emerald-deep);">${esc(EDITION.venueSummary)}</p></div>
          <div class="card"><p class="section-kicker">Official Theme</p><p class="font-display" style="font-size:1.1rem;font-weight:600;color:var(--emerald-deep);">${esc(EDITION.theme)}</p></div>
          <div class="card"><p class="section-kicker">Registration Status</p><p class="font-display" style="font-size:1.1rem;font-weight:600;color:var(--emerald-deep);">Open for Registration</p></div>
          <div class="card"><p class="section-kicker">Official Broadcast Channel</p><p class="font-display" style="font-size:1.1rem;font-weight:600;color:var(--emerald-deep);">${esc(YOUTUBE_CHANNEL.name)}</p></div>
          <div class="card"><p class="section-kicker">Organising Desk</p><p class="font-display" style="font-size:1.1rem;font-weight:600;color:var(--emerald-deep);">+256 776 131529</p><p style="font-size:0.75rem;color:rgba(23,42,38,0.7);">info@jalsasalana.org</p></div>
        </div>
      </div>

      <div class="card" style="padding:2rem;">
        <div class="split-12" style="align-items:center;">
          <div class="col-span-5">
            <button type="button" data-enlarge-img="assets/aistudio/WhatsApp_Image_2026-12-01_at_02.24.54_09511ad0.jpeg" data-enlarge-title="Jalsa Salana Uganda Exhibition Pavilion" style="padding:0;border:1px solid var(--border-subtle);border-radius:1rem;overflow:hidden;cursor:pointer;background:var(--ivory-warm);width:100%;">
              <img src="assets/aistudio/WhatsApp_Image_2026-12-01_at_02.24.54_09511ad0.jpeg" alt="Jalsa Salana Uganda Exhibition Pavilion Tent" />
            </button>
            <p style="font-size:0.75rem;color:rgba(23,42,38,0.65);text-align:center;margin-top:0.5rem;">Official Exhibition Pavilion &middot; Click to enlarge</p>
          </div>
          <div class="col-span-7 stack-md">
            <div>
              <p class="section-kicker">On-Site Pavilions &amp; Media</p>
              <h2 class="section-title">Exhibitions Not To Miss Out</h2>
              <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);margin-top:0.4rem;">
                Alongside the main spiritual addresses at Rabwah Farm, Kyantamba, delegates can visit six official departmental exhibitions throughout the convention grounds.
              </p>
            </div>
            <div class="grid grid-2" style="padding-top:0.75rem;border-top:1px solid var(--border-subtle);">
              ${EXHIBITIONS.map(
                (ex, idx) => `
                <div class="card-ivory" style="padding:0.85rem 1rem;display:flex;gap:0.65rem;align-items:flex-start;">
                  <span class="font-mono text-gold" style="font-size:0.75rem;font-weight:700;">0${idx + 1}.</span>
                  <span class="font-display" style="font-size:1rem;font-weight:600;color:var(--emerald-deep);">${esc(ex)}</span>
                </div>`
              ).join('')}
            </div>
            <div class="row-wrap">
              <a href="${esc(EDITION.programmePdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Download 2027 Programme Booklet (PDF)</a>
              <a href="#live" class="btn btn-sage" data-nav="/live">Watch Live on HILL TV</a>
            </div>
          </div>
        </div>
      </div>

      <div class="split-12">
        <div class="col-span-7 card stack-md">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <p class="section-kicker">Schedule</p>
              <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);">Programme Highlights</h2>
            </div>
            <a href="#programme" style="font-size:0.78rem;font-weight:700;color:var(--emerald-forest);" data-nav="/programme">View Full Programme &rarr;</a>
          </div>
          <div>
            ${featuredSessions
              .map(
                (s) => `
              <div style="padding:0.85rem 0;border-bottom:1px solid var(--border-subtle);">
                <div style="font-size:0.75rem;color:var(--emerald-forest);font-weight:600;">
                  ${esc(s.dayLabel)} &middot; <span class="font-mono">${esc(s.startTime)} – ${esc(s.endTime)}</span> &middot; ${esc(s.venueHall)}
                </div>
                <h3 class="font-display" style="font-size:1.1rem;color:var(--emerald-deep);margin-top:0.2rem;">${esc(s.title)}</h3>
                ${s.speakerName ? `<p style="font-size:0.82rem;color:rgba(23,42,38,0.72);margin-top:0.15rem;">Speaker: ${esc(s.speakerName)}</p>` : ''}
              </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="col-span-5 card stack-md">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <p class="section-kicker">Addresses</p>
              <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);">Speakers &amp; Guests</h2>
            </div>
            <a href="#speakers" style="font-size:0.78rem;font-weight:700;color:var(--emerald-forest);" data-nav="/speakers">All Speakers &rarr;</a>
          </div>
          <div class="stack-md">
            ${SPEAKERS.slice(0, 4)
              .map(
                (sp) => `
              <div style="display:flex;gap:0.85rem;padding-bottom:0.85rem;border-bottom:1px solid var(--border-subtle);">
                <div style="width:3.25rem;height:3.25rem;border-radius:0.75rem;background:var(--sage-soft);color:var(--emerald-deep);display:flex;align-items:center;justify-content:center;font-weight:700;border:1px solid var(--border-gold);flex-shrink:0;">
                  ${esc(sp.fullName.slice(0, 2).toUpperCase())}
                </div>
                <div>
                  <h3 class="font-display" style="font-size:1rem;color:var(--emerald-deep);">${esc(sp.fullName)}</h3>
                  <p style="font-size:0.75rem;color:var(--emerald-forest);font-weight:600;">${esc(sp.officialTitle)}</p>
                  <p style="font-size:0.75rem;color:rgba(23,42,38,0.7);margin-top:0.2rem;">${esc(sp.sessionTopic)}</p>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </section>

    <section class="section section-emerald">
      <div class="hero-lattice islamic-lattice-bg" style="opacity:0.35;"></div>
      <div class="container" style="position:relative;z-index:2;text-align:center;max-width:780px;">
        <p class="section-kicker text-gold">Online Participant Registration</p>
        <h2 class="font-display" style="font-size:clamp(1.8rem,4vw,2.75rem);color:var(--ivory-warm);margin:0.4rem 0 0.85rem;">
          BE PART OF ${esc(EDITION.title.toUpperCase())}
        </h2>
        <p style="color:rgba(247,244,234,0.82);line-height:1.65;margin-bottom:1.5rem;">
          Confirm your attendance early so our hospitality, accommodation, and security teams can serve you and your family seamlessly. Receive your digital QR registration pass immediately.
        </p>
        <div class="row-wrap" style="justify-content:center;">
          <a href="#registration" class="btn btn-gold btn-lg" data-nav="/registration">REGISTER FOR JALSA</a>
          <a href="#volunteer" class="btn btn-outline-light btn-lg" data-nav="/volunteer">Apply as Volunteer</a>
        </div>
      </div>
    </section>

    <section class="section container stack-lg">
      <div>
        <div class="section-header-flex">
          <div>
            <p class="section-kicker">Visual Archive</p>
            <h2 class="section-title">Moments of Faith &amp; Hospitality</h2>
          </div>
          <a href="#gallery" style="font-size:0.875rem;font-weight:700;color:var(--emerald-forest);" data-nav="/gallery">View Full Gallery &rarr;</a>
        </div>
        <div class="grid grid-4">
          ${MEDIA_ASSETS.slice(0, 4)
            .map(
              (m) => `
            <button type="button" class="card card-interactive" style="padding:0;overflow:hidden;" data-enlarge-img="${esc(m.url)}" data-enlarge-title="${esc(m.title)}" data-enlarge-caption="${esc(m.caption)}">
              <div class="aspect-4-3"><img src="${esc(m.url)}" alt="${esc(m.title)}" /></div>
              <div style="padding:1rem;">
                <p style="font-size:0.75rem;color:var(--emerald-forest);">${esc(m.category)} &middot; <span class="font-mono">${m.eventYear}</span></p>
                <h3 class="font-display" style="font-size:1.05rem;color:var(--emerald-deep);margin-top:0.25rem;">${esc(m.title)}</h3>
              </div>
            </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="card" style="padding:2rem;">
        <div class="split-12" style="align-items:center;">
          <div class="col-span-5 stack-md">
            <p class="section-kicker">Hill TV Live &amp; Recorded Programmes</p>
            <h2 class="font-display" style="font-size:1.75rem;color:var(--emerald-deep);">37th Jalsa Salana Uganda — Live on Hill TV</h2>
            <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);line-height:1.6;">
              Join delegates worldwide exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.
            </p>
            <div class="row-wrap">
              <a href="#live" class="btn btn-primary" data-nav="/live">Open Live &amp; Recorded Portal &rarr;</a>
              <a href="${esc(YOUTUBE_CHANNEL.handleUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sage">Hill TV YouTube</a>
            </div>
          </div>
          <div class="col-span-7">
            <div class="aspect-video">
              <iframe src="${esc(YOUTUBE_CHANNEL.playlistEmbedUrl)}" title="Hill TV Jalsa Salana Uganda Broadcast" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-white">
      <div class="container">
        <div class="section-header-flex">
          <div>
            <p class="section-kicker">Press &amp; Notices</p>
            <h2 class="section-title">News &amp; Official Announcements</h2>
          </div>
          <a href="#news" style="font-size:0.875rem;font-weight:700;color:var(--emerald-forest);" data-nav="/news">All News &amp; Notices &rarr;</a>
        </div>
        <div class="grid grid-2">
          ${featuredNews
            .map(
              (a) => `
            <article class="card-ivory" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
              <div class="aspect-16-9"><img src="${esc(a.coverImageUrl)}" alt="${esc(a.title)}" /></div>
              <div style="padding:1.5rem;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;">
                <div>
                  <p style="font-size:0.75rem;color:var(--emerald-forest);font-weight:600;">${esc(a.category)} &middot; ${esc(
                    new Date(a.publishedAt).toLocaleDateString('en-UG', { dateStyle: 'medium' })
                  )}</p>
                  <h3 class="font-display" style="font-size:1.25rem;color:var(--emerald-deep);margin-top:0.4rem;">${esc(a.title)}</h3>
                  <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);margin-top:0.45rem;line-height:1.55;">${esc(a.summary)}</p>
                </div>
                <button type="button" class="btn btn-outline btn-sm" style="align-self:flex-start;" data-read-article="${a.id}">Read more &rarr;</button>
              </div>
            </article>`
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderAbout() {
  return `
    <div class="container page-wrap stack-lg">
      <header style="max-width:740px;" class="stack-sm">
        <p class="section-kicker">About the Annual Convention</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,3rem);color:var(--emerald-deep);">Jalsa Salana: Faith, Brotherhood &amp; Enlightenment</h1>
        <p style="font-size:1.05rem;color:rgba(23,42,38,0.82);line-height:1.65;">${esc(ABOUT.overview)}</p>
      </header>

      <div class="split-12" style="align-items:stretch;">
        <div class="col-span-6" style="border-radius:1rem;overflow:hidden;border:1px solid var(--border-subtle);min-height:300px;">
          <img src="assets/aistudio/whats_is_this_spiritual_gathering_be3b0600.jpeg" alt="Spiritual Gathering" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <div class="col-span-6 card stack-md" style="justify-content:center;">
          <div>
            <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);margin-bottom:0.4rem;">Historical Foundation</h2>
            <p style="font-size:0.95rem;color:rgba(23,42,38,0.82);line-height:1.65;">${esc(ABOUT.history)}</p>
          </div>
          <div style="padding-top:1rem;border-top:1px solid var(--border-subtle);">
            <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);margin-bottom:0.4rem;">Spiritual Purpose &amp; Religious Significance</h2>
            <p style="font-size:0.95rem;color:rgba(23,42,38,0.82);line-height:1.65;">${esc(ABOUT.purpose)}</p>
          </div>
        </div>
      </div>

      <section class="card stack-md">
        <div class="section-header-flex" style="margin-bottom:0;padding-bottom:1rem;border-bottom:1px solid var(--border-subtle);">
          <div>
            <p class="section-kicker">From the Writings of the Promised Messiah (as) &middot; ${esc(ABOUT.quoteSource)}</p>
            <h2 class="font-display" style="font-size:1.65rem;color:var(--emerald-deep);">Why Are You Attending the Annual Convention?</h2>
            <p style="font-size:0.85rem;color:rgba(23,42,38,0.7);margin-top:0.2rem;">Lwaki weetabye mu lukungaana lw'omwaka?</p>
          </div>
          <div class="segmented-group">
            ${['both', 'en', 'lg']
              .map(
                (k) =>
                  `<button type="button" class="segmented-btn ${state.aboutPurposeLang === k ? 'active' : ''}" data-purpose-lang="${k}">${
                    k === 'both' ? 'English & Luganda' : k === 'en' ? 'English' : 'Luganda'
                  }</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="stack-md">
          ${ABOUT.objectives
            .map(
              (obj, idx) => `
            <div class="card-ivory" style="padding:1rem 1.25rem;">
              <div style="display:flex;gap:0.75rem;">
                <span class="font-mono text-gold" style="font-weight:700;">0${idx + 1}.</span>
                <div class="stack-sm">
                  ${state.aboutPurposeLang !== 'lg' ? `<p style="font-size:0.95rem;color:rgba(23,42,38,0.9);">${esc(obj)}</p>` : ''}
                  ${
                    state.aboutPurposeLang !== 'en'
                      ? `<p style="font-size:0.875rem;color:var(--emerald-forest);font-style:italic;"><strong style="font-style:normal;font-size:0.72rem;text-transform:uppercase;">Luganda:</strong> ${esc(
                          ABOUT.lugandaObjectives[idx]
                        )}</p>`
                      : ''
                  }
                </div>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <section class="section-emerald" style="border-radius:1rem;padding:2rem;border:1px solid var(--border-gold);">
        <p class="section-kicker text-gold">${esc(ABOUT.prayersSource)}</p>
        <h2 class="font-display" style="font-size:1.75rem;color:var(--ivory-warm);margin-bottom:1.25rem;">Prescribed Daily Supplications</h2>
        <div class="stack-md">
          ${ABOUT.prayers
            .map(
              (pr, idx) => `
            <article style="background:rgba(255,255,255,0.07);border:1px solid var(--border-gold);border-radius:0.85rem;padding:1.25rem;" class="stack-md">
              <span class="font-mono text-gold" style="font-size:0.75rem;font-weight:700;">Prayer 0${idx + 1}</span>
              <p class="font-arabic" style="font-size:1.65rem;color:var(--gold-royal);text-align:right;line-height:2;" dir="rtl" lang="ar">${esc(
                pr.arabic
              )}</p>
              <div class="grid grid-2" style="padding-top:0.75rem;border-top:1px solid rgba(255,255,255,0.12);font-size:0.875rem;">
                <div class="stack-sm">
                  <span class="text-gold" style="font-size:0.7rem;text-transform:uppercase;font-weight:700;">English Translation &amp; Guidance</span>
                  <p>"${esc(pr.english)}"</p>
                  <p style="font-size:0.78rem;color:rgba(247,244,234,0.75);">${esc(pr.guidanceEnglish)}</p>
                </div>
                <div class="stack-sm">
                  <span class="text-gold" style="font-size:0.7rem;text-transform:uppercase;font-weight:700;">Luganda Translation &amp; Guidance</span>
                  <p>"${esc(pr.luganda)}"</p>
                  <p style="font-size:0.78rem;color:rgba(247,244,234,0.75);">${esc(pr.guidanceLuganda)}</p>
                </div>
              </div>
            </article>`
            )
            .join('')}
        </div>
      </section>

      <section class="card stack-md">
        <h2 class="font-display" style="font-size:1.65rem;color:var(--emerald-deep);">Frequently Asked Questions</h2>
        <div>
          ${ABOUT.faqs
            .map(
              (f, idx) => `
            <div style="padding:0.9rem 0;border-bottom:1px solid var(--border-subtle);">
              <button type="button" data-faq="${idx}" style="width:100%;display:flex;justify-content:space-between;align-items:center;background:none;border:none;text-align:left;cursor:pointer;color:var(--emerald-deep);font-family:var(--font-serif);font-size:1.1rem;font-weight:600;">
                <span>${esc(f.question)}</span>
                <span>${state.aboutOpenFaq === idx ? '−' : '+'}</span>
              </button>
              ${
                state.aboutOpenFaq === idx
                  ? `<p style="margin-top:0.65rem;font-size:0.9rem;color:rgba(23,42,38,0.8);line-height:1.6;">${esc(f.answer)}</p>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </div>
      </section>
    </div>
  `;
}

function renderProgramme() {
  const q = state.programmeSearch.trim().toLowerCase();
  const filtered = PROGRAMME_SESSIONS.filter((s) => {
    const dayOk = state.programmeDay === 'all' || String(s.dayNumber) === state.programmeDay;
    const textOk =
      !q ||
      s.title.toLowerCase().includes(q) ||
      (s.speakerName && s.speakerName.toLowerCase().includes(q)) ||
      s.category.toLowerCase().includes(q) ||
      s.venueHall.toLowerCase().includes(q);
    return dayOk && textOk;
  });

  return `
    <div class="container page-wrap stack-lg">
      <div class="section-header-flex" style="margin-bottom:0;">
        <div class="stack-sm">
          <p class="section-kicker">Official Schedule &middot; ${esc(EDITION.durationText)}</p>
          <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Programme Timetable</h1>
          <p style="font-size:0.95rem;color:rgba(23,42,38,0.75);">All sessions for Main Jalsa Gah and Ladies Jalsa Gah at Rabwah Farm, Kyantamba.</p>
        </div>
        <a href="${esc(EDITION.programmePdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Download Programme Booklet (PDF)</a>
      </div>

      <div class="card stack-md">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;">
          <div class="segmented-group">
            ${[
              { k: 'all', label: 'All Days (40)' },
              { k: '1', label: 'Day 1 · Friday' },
              { k: '2', label: 'Day 2 · Saturday' },
              { k: '3', label: 'Day 3 · Sunday' },
            ]
              .map(
                (d) =>
                  `<button type="button" class="segmented-btn ${state.programmeDay === d.k ? 'active' : ''}" data-prog-day="${d.k}">${d.label}</button>`
              )
              .join('')}
          </div>
          <input type="text" id="prog-search" class="input" style="max-width:300px;" value="${esc(state.programmeSearch)}" placeholder="Search sessions or speakers..." />
        </div>

        <div class="stack-sm">
          ${filtered
            .map(
              (s) => `
            <div class="card-ivory" style="padding:1rem 1.25rem;display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;align-items:center;">
              <div class="stack-sm" style="flex:1;min-width:240px;">
                <div style="font-size:0.75rem;color:var(--emerald-forest);font-weight:700;">
                  ${esc(s.dayLabel)} (${esc(s.sessionDate)}) &middot; ${esc(s.category)}
                </div>
                <h3 class="font-display" style="font-size:1.15rem;color:var(--emerald-deep);">${esc(s.title)}</h3>
                ${s.speakerName ? `<p style="font-size:0.84rem;color:rgba(23,42,38,0.78);">${esc(s.speakerName)}</p>` : ''}
              </div>
              <div style="text-align:right;">
                <div class="font-mono" style="font-size:0.85rem;font-weight:600;color:var(--emerald-deep);">${esc(s.startTime)} – ${esc(s.endTime)}</div>
                <div style="font-size:0.75rem;color:rgba(23,42,38,0.65);">${esc(s.venueHall)}</div>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderSpeakers() {
  return `
    <div class="container page-wrap stack-lg">
      <header style="max-width:700px;" class="stack-sm">
        <p class="section-kicker">Convention Addresses</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Speakers &amp; Distinguished Guests</h1>
        <p style="font-size:0.95rem;color:rgba(23,42,38,0.75);">Scholars, missionaries, and community elders addressing delegates during the 37th Jalsa Salana Uganda 2027.</p>
      </header>
      <div class="grid grid-2">
        ${SPEAKERS.map(
          (sp) => `
          <div class="card" style="display:flex;gap:1rem;align-items:flex-start;">
            <div style="width:4rem;height:4rem;border-radius:0.85rem;background:var(--emerald-deep);color:var(--gold-royal);display:flex;align-items:center;justify-content:center;font-family:var(--font-serif);font-size:1.25rem;font-weight:700;flex-shrink:0;">
              ${esc(sp.fullName.slice(0, 2).toUpperCase())}
            </div>
            <div class="stack-sm">
              <h2 class="font-display" style="font-size:1.25rem;color:var(--emerald-deep);">${esc(sp.fullName)}</h2>
              <p style="font-size:0.8rem;font-weight:600;color:var(--emerald-forest);">${esc(sp.officialTitle)}</p>
              <p style="font-size:0.875rem;color:rgba(23,42,38,0.8);">${esc(sp.sessionTopic)}</p>
            </div>
          </div>`
        ).join('')}
      </div>
    </div>
  `;
}

function renderVenue() {
  return `
    <div class="container page-wrap stack-lg">
      <header style="max-width:720px;" class="stack-sm">
        <p class="section-kicker">Convention Grounds &amp; Travel</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Venue &amp; Directions</h1>
        <p style="font-size:1rem;color:rgba(23,42,38,0.8);">${esc(VENUE.name)} &middot; Kiboga District, Uganda</p>
      </header>

      <div class="grid grid-3">
        <div class="card stack-sm">
          <p class="section-kicker">Location &amp; Route</p>
          <h2 class="font-display" style="font-size:1.3rem;color:var(--emerald-deep);">${esc(VENUE.address)}</h2>
          <p style="font-size:0.875rem;color:rgba(23,42,38,0.8);line-height:1.6;">${esc(VENUE.directionsSummary)}</p>
        </div>
        <div class="card stack-sm">
          <p class="section-kicker">Delegation Transport</p>
          <h2 class="font-display" style="font-size:1.3rem;color:var(--emerald-deep);">Regional Shuttles</h2>
          <p style="font-size:0.875rem;color:rgba(23,42,38,0.8);line-height:1.6;">${esc(VENUE.transportInfo)}</p>
        </div>
        <div class="card stack-sm">
          <p class="section-kicker">On-Site Parking</p>
          <h2 class="font-display" style="font-size:1.3rem;color:var(--emerald-deep);">Marshalled Grounds</h2>
          <p style="font-size:0.875rem;color:rgba(23,42,38,0.8);line-height:1.6;">${esc(VENUE.parkingInfo)}</p>
        </div>
      </div>

      <div class="card-sage stack-md">
        <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);">On-Site Facilities &amp; Pavilions</h2>
        <div class="grid grid-3">
          ${VENUE.facilities
            .map(
              (f, idx) => `
            <div class="card" style="padding:0.9rem 1.1rem;display:flex;gap:0.65rem;align-items:center;">
              <span class="font-mono text-gold" style="font-weight:700;font-size:0.8rem;">0${idx + 1}.</span>
              <span style="font-size:0.875rem;font-weight:600;color:var(--emerald-deep);">${esc(f)}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderLive() {
  return `
    <div class="container page-wrap stack-lg">
      <div class="section-header-flex" style="margin-bottom:0;">
        <div class="stack-sm">
          <p class="section-kicker">Broadcast Portal &middot; ${esc(YOUTUBE_CHANNEL.name)}</p>
          <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Live Streaming &amp; Recorded Programmes</h1>
          <p style="font-size:0.9rem;color:rgba(23,42,38,0.78);max-width:680px;">
            Watch live coverage and recorded programmes from ${esc(EDITION.title)} exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.
          </p>
        </div>
        <a href="${esc(YOUTUBE_CHANNEL.handleUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Open Hill TV YouTube</a>
      </div>

      <div class="card" style="padding:0;overflow:hidden;">
        <div style="padding:1rem 1.5rem;border-bottom:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;">
          <span class="section-kicker" style="margin:0;">${
            state.liveMode === 'live' ? 'Live Broadcast Channel · Scheduled 8–10 Jan 2027' : 'Recorded Programmes & Convention Archive'
          }</span>
          <div class="segmented-group">
            <button type="button" class="segmented-btn ${state.liveMode === 'live' ? 'active' : ''}" data-live-mode="live">Live Stream</button>
            <button type="button" class="segmented-btn ${state.liveMode === 'recorded' ? 'active' : ''}" data-live-mode="recorded">Recorded Programmes</button>
          </div>
        </div>
        ${
          state.liveMode === 'live'
            ? `<div style="aspect-ratio:16/9;background:linear-gradient(135deg,#063c30,#0b5944,#172a26);color:var(--ivory-warm);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem;text-align:center;gap:0.85rem;">
                <h2 class="font-display" style="font-size:1.75rem;">37th Jalsa Salana Uganda 2027 — Live on Hill TV</h2>
                <p style="max-width:560px;font-size:0.9rem;color:rgba(247,244,234,0.82);">Live convention proceedings begin 8th–10th January 2027, or you can watch recorded Jalsa Salana programmes immediately.</p>
                <div class="row-wrap" style="justify-content:center;margin-top:0.5rem;">
                  <button type="button" class="btn btn-gold" data-live-mode="recorded">Watch Recorded Programmes</button>
                  <a href="${esc(YOUTUBE_CHANNEL.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-light">Open Hill TV Live URL</a>
                </div>
              </div>`
            : `<div class="aspect-video" style="border-radius:0;">
                <iframe src="${esc(YOUTUBE_CHANNEL.playlistEmbedUrl)}" title="Hill TV Recorded Programmes" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
              </div>`
        }
      </div>
    </div>
  `;
}

function renderGallery() {
  const categories = ['All', ...new Set(MEDIA_ASSETS.map((m) => m.category))];
  const items =
    state.galleryCategory === 'All'
      ? MEDIA_ASSETS
      : MEDIA_ASSETS.filter((m) => m.category === state.galleryCategory);

  return `
    <div class="container page-wrap stack-lg">
      <header class="stack-sm">
        <p class="section-kicker">Visual Archive</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Media Gallery</h1>
        <p style="font-size:0.95rem;color:rgba(23,42,38,0.75);">Official photography from convention halls, exhibitions, awards, and fellowship moments.</p>
      </header>
      <div class="segmented-group">
        ${categories
          .map(
            (cat) =>
              `<button type="button" class="segmented-btn ${state.galleryCategory === cat ? 'active' : ''}" data-gallery-cat="${esc(cat)}">${esc(
                cat
              )}</button>`
          )
          .join('')}
      </div>
      <div class="grid grid-3">
        ${items
          .map(
            (m) => `
          <button type="button" class="card card-interactive" style="padding:0;overflow:hidden;" data-enlarge-img="${esc(m.url)}" data-enlarge-title="${esc(m.title)}" data-enlarge-caption="${esc(m.caption)}">
            <div class="aspect-4-3"><img src="${esc(m.url)}" alt="${esc(m.title)}" /></div>
            <div style="padding:1rem;">
              <p style="font-size:0.75rem;color:var(--emerald-forest);">${esc(m.category)} &middot; <span class="font-mono">${m.eventYear}</span></p>
              <h3 class="font-display" style="font-size:1.1rem;color:var(--emerald-deep);margin-top:0.25rem;">${esc(m.title)}</h3>
              <p style="font-size:0.8rem;color:rgba(23,42,38,0.7);margin-top:0.25rem;">${esc(m.caption)}</p>
            </div>
          </button>`
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderNews() {
  return `
    <div class="container page-wrap stack-lg">
      <header class="stack-sm">
        <p class="section-kicker">Official Press &amp; Secretariat</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">News &amp; Official Announcements</h1>
      </header>
      <div class="grid grid-2">
        ${NEWS_ARTICLES.map(
          (a) => `
          <article class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
            <div class="aspect-16-9"><img src="${esc(a.coverImageUrl)}" alt="${esc(a.title)}" /></div>
            <div style="padding:1.5rem;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;">
              <div>
                <p style="font-size:0.75rem;color:var(--emerald-forest);font-weight:700;">${esc(a.category)} &middot; ${esc(
                  new Date(a.publishedAt).toLocaleDateString('en-UG', { dateStyle: 'medium' })
                )}</p>
                <h2 class="font-display" style="font-size:1.3rem;color:var(--emerald-deep);margin-top:0.4rem;">${esc(a.title)}</h2>
                <p style="font-size:0.875rem;color:rgba(23,42,38,0.78);margin-top:0.45rem;line-height:1.6;">${esc(a.summary)}</p>
              </div>
              <button type="button" class="btn btn-outline btn-sm" style="align-self:flex-start;" data-read-article="${a.id}">Read Full Notice &rarr;</button>
            </div>
          </article>`
        ).join('')}
      </div>
    </div>
  `;
}

function renderVolunteer() {
  return `
    <div class="container page-wrap stack-lg">
      <header style="max-width:720px;" class="stack-sm">
        <p class="section-kicker">Khidmat-e-Khalq &amp; Guest Service</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Volunteer Registration</h1>
        <p style="font-size:0.95rem;color:rgba(23,42,38,0.78);">Join the dedicated service teams caring for the guests of ${esc(EDITION.title)}.</p>
      </header>

      <div class="grid grid-4">
        ${VOLUNTEER_DEPARTMENTS.map(
          (d) => `
          <div class="card stack-sm" style="padding:1rem;">
            <h3 class="font-display" style="font-size:1rem;color:var(--emerald-deep);">${esc(d.name)}</h3>
            <p style="font-size:0.78rem;color:rgba(23,42,38,0.75);">${esc(d.description)}</p>
          </div>`
        ).join('')}
      </div>

      <form id="volunteer-form" class="card stack-md">
        <div class="form-grid form-grid-2">
          <div>
            <label class="field-label" for="vol-dept">Preferred Department <span class="field-req">*</span></label>
            <select id="vol-dept" name="department" class="select" required>
              <option value="">Select department...</option>
              ${VOLUNTEER_DEPARTMENTS.map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="vol-avail">Availability <span class="field-req">*</span></label>
            <select id="vol-avail" name="availability" class="select">
              <option value="All Three Days">All Three Days</option>
              <option value="Pre-Jalsa Setup & All Days">Pre-Jalsa Setup &amp; All Days</option>
              <option value="Day 1 Only">Day 1 Only</option>
              <option value="Day 2 Only">Day 2 Only</option>
              <option value="Day 3 & Wind-up">Day 3 &amp; Wind-up</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="vol-name">Full Name <span class="field-req">*</span></label>
            <input id="vol-name" name="fullName" class="input" required />
          </div>
          <div>
            <label class="field-label" for="vol-email">Email Address <span class="field-req">*</span></label>
            <input id="vol-email" name="email" type="email" class="input" required />
          </div>
          <div>
            <label class="field-label" for="vol-phone">Telephone / WhatsApp <span class="field-req">*</span></label>
            <input id="vol-phone" name="phone" type="tel" class="input" required />
          </div>
          <div>
            <label class="field-label" for="vol-city">City / Jamaat</label>
            <input id="vol-city" name="city" class="input" placeholder="e.g. Kampala, Kiboga..." />
          </div>
        </div>
        <div>
          <label class="field-label" for="vol-notes">Skills or Experience</label>
          <textarea id="vol-notes" name="notes" rows="2" class="textarea" placeholder="First aid, audio/video, languages spoken..."></textarea>
        </div>
        <div id="volunteer-result"></div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">Prepare Volunteer Application</button>
        </div>
      </form>
    </div>
  `;
}

function renderContact() {
  return `
    <div class="container page-wrap stack-lg">
      <header style="max-width:720px;" class="stack-sm">
        <p class="section-kicker">Organising Secretariat</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Contact Us</h1>
        <p style="font-size:0.95rem;color:rgba(23,42,38,0.78);">Reach the Jalsa Salana Uganda Organising Committee regarding registrations, hospitality, or international delegations.</p>
      </header>
      <div class="split-12">
        <div class="col-span-5">
          <div class="section-emerald" style="border-radius:1rem;padding:2rem;" class="stack-md">
            <h2 class="font-display text-gold" style="font-size:1.5rem;margin-bottom:1.25rem;">Official Contact Information</h2>
            <div class="footer-contact-list" style="gap:1rem;">
              <div><span class="footer-meta-label">Official Email</span><a href="mailto:info@jalsasalana.org">info@jalsasalana.org</a></div>
              <div><span class="footer-meta-label">Telephone</span><a href="tel:+256776131529">+256 776 131529</a></div>
              <div><span class="footer-meta-label">Official Website</span><p>jalsasalana.org</p></div>
              <div><span class="footer-meta-label">Convention Venue</span><p>Rabwah Farm, Kyantamba, Kiboga District, Uganda</p></div>
              <div><span class="footer-meta-label">Live Broadcast</span><p>${esc(YOUTUBE_CHANNEL.name)}</p></div>
            </div>
          </div>
        </div>
        <div class="col-span-7 card">
          <form id="contact-form" class="stack-md">
            <div class="form-grid form-grid-2">
              <div><label class="field-label" for="c-name">Full Name <span class="field-req">*</span></label><input id="c-name" name="fullName" class="input" required /></div>
              <div><label class="field-label" for="c-email">Email Address <span class="field-req">*</span></label><input id="c-email" name="email" type="email" class="input" required /></div>
            </div>
            <div><label class="field-label" for="c-subj">Subject <span class="field-req">*</span></label><input id="c-subj" name="subject" class="input" required /></div>
            <div><label class="field-label" for="c-msg">Message <span class="field-req">*</span></label><textarea id="c-msg" name="message" rows="5" class="textarea" required minlength="10"></textarea></div>
            <div id="contact-result"></div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">Prepare Enquiry</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderPassCard(pass) {
  return `
    <div class="qr-pass-card">
      <div class="qr-pass-header">
        <div>
          <p class="section-kicker text-gold" style="margin:0;">Digital Registration Pass</p>
          <h2 class="font-display" style="font-size:1.5rem;color:var(--ivory-warm);margin-top:0.2rem;">${esc(EDITION.title)}</h2>
          <p style="font-size:0.78rem;color:rgba(247,244,234,0.8);margin-top:0.2rem;">8–10 January 2027 &middot; ${esc(EDITION.venueSummary)}</p>
        </div>
        <div style="text-align:right;">
          <p style="font-size:0.72rem;color:rgba(247,244,234,0.65);">Reference Code</p>
          <p class="font-mono text-gold" style="font-size:1.15rem;font-weight:700;">${esc(pass.referenceCode)}</p>
        </div>
      </div>
      <div class="qr-pass-body">
        <div class="stack-md">
          <div>
            <p class="section-kicker" style="margin-bottom:0.15rem;">Participant</p>
            <p class="font-display" style="font-size:1.5rem;font-weight:700;color:var(--emerald-deep);">${esc(pass.fullName)}</p>
            <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);">${esc(pass.email)} &middot; ${esc(pass.phone)}</p>
          </div>
          <div class="form-grid form-grid-2" style="padding-top:0.75rem;border-top:1px solid var(--border-subtle);font-size:0.85rem;">
            <div><span style="display:block;font-size:0.72rem;color:rgba(23,42,38,0.6);">Scope</span><strong>${
              pass.participantScope === 'international' ? 'International Delegate' : 'Local Participant'
            }</strong></div>
            <div><span style="display:block;font-size:0.72rem;color:rgba(23,42,38,0.6);">Type / Attendees</span><strong>${esc(
              pass.registrationType
            )} (${pass.totalAttendees || 1})</strong></div>
            <div><span style="display:block;font-size:0.72rem;color:rgba(23,42,38,0.6);">Origin</span><strong>${
              pass.cityRegion ? `${esc(pass.cityRegion)}, ` : ''
            }${esc(pass.country)}</strong></div>
            <div><span style="display:block;font-size:0.72rem;color:rgba(23,42,38,0.6);">Status</span><strong style="color:var(--emerald-forest);text-transform:capitalize;">${esc(
              pass.status
            )}</strong></div>
          </div>
        </div>
        <div class="qr-box">
          <canvas id="pass-qr-canvas"></canvas>
          <p class="font-mono" style="font-size:0.7rem;color:rgba(23,42,38,0.65);margin-top:0.45rem;word-break:break-all;">${esc(pass.qrToken)}</p>
        </div>
      </div>
      <div class="no-print" style="background:var(--ivory-warm);padding:1rem 1.75rem;border-top:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;">
        <span style="font-size:0.8rem;color:var(--emerald-forest);font-weight:600;">&#10003; Saved directly to the hosted registration database.</span>
        <div class="row-wrap">
          <button type="button" class="btn btn-primary btn-sm" id="print-pass-btn">Print / Save Pass PDF</button>
          <button type="button" class="btn btn-outline btn-sm" id="new-reg-btn">Register Another</button>
        </div>
      </div>
    </div>
  `;
}

function renderOrganizerPanel() {
  if (!state.organizerUser) {
    return `
      <div class="card" style="padding:1.75rem;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1.25rem;">
        <div class="stack-sm" style="max-width:560px;">
          <p class="section-kicker">Organiser Database Access</p>
          <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);">Sign In to Manage Registrations</h2>
          <p style="font-size:0.875rem;color:rgba(23,42,38,0.75);">
            Verified organisers (<strong>${esc(PRIMARY_ORGANIZER_EMAIL)}</strong>) can sign in to view live hosted registrations, update check-in status, or export CSV.
          </p>
        </div>
        <button type="button" class="gsi-btn" id="org-signin-btn">
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
          <span>Sign in with Google</span>
        </button>
      </div>
    `;
  }

  if (!state.isOrganizer) {
    return `
      <div class="card" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
        <div>
          <p style="font-size:0.875rem;color:var(--emerald-deep);font-weight:600;">Signed in as ${esc(state.organizerUser.email)}</p>
          <p style="font-size:0.8rem;color:rgba(23,42,38,0.7);">Database administration is restricted to authorised organisers (${esc(PRIMARY_ORGANIZER_EMAIL)}).</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="org-signout-btn">Sign Out</button>
      </div>
    `;
  }

  const q = state.organizerSearch.trim().toLowerCase();
  const filtered = state.organizerRecords.filter((r) => {
    const scopeOk = state.organizerScope === 'all' || r.participantScope === state.organizerScope;
    const textOk =
      !q ||
      r.fullName.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.referenceCode.toLowerCase().includes(q) ||
      r.country.toLowerCase().includes(q);
    return scopeOk && textOk;
  });

  return `
    <div class="card stack-md">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border-subtle);">
        <div>
          <p class="section-kicker">Hosted Registration Database</p>
          <h2 class="font-display" style="font-size:1.5rem;color:var(--emerald-deep);">Registered Participants (${state.organizerRecords.length})</h2>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-primary btn-sm" id="export-csv-btn">Export CSV</button>
          <button type="button" class="btn btn-outline btn-sm" id="org-signout-btn">Sign Out</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:0.75rem;justify-content:space-between;">
        <input type="text" id="org-search" class="input" style="max-width:340px;" value="${esc(state.organizerSearch)}" placeholder="Search by name, email, country, or reference..." />
        <div class="segmented-group">
          ${['all', 'local', 'international']
            .map(
              (s) =>
                `<button type="button" class="segmented-btn ${state.organizerScope === s ? 'active' : ''}" data-org-scope="${s}">${
                  s === 'all' ? 'All' : s === 'local' ? 'Local' : 'International'
                }</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Participant</th>
              <th>Origin</th>
              <th>Attendees</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered.length === 0
                ? `<tr><td colspan="6" style="text-align:center;padding:2rem;color:rgba(23,42,38,0.6);">No registration records match your filter.</td></tr>`
                : filtered
                    .map(
                      (r) => `
                <tr>
                  <td class="font-mono" style="font-size:0.78rem;color:var(--emerald-deep);font-weight:600;">${esc(r.referenceCode)}</td>
                  <td>
                    <div style="font-weight:600;color:var(--emerald-deep);">${esc(r.fullName)}</div>
                    <div style="font-size:0.75rem;color:rgba(23,42,38,0.68);">${esc(r.email)} &middot; ${esc(r.phone)}</div>
                  </td>
                  <td>${r.cityRegion ? `${esc(r.cityRegion)}, ` : ''}${esc(r.country)}</td>
                  <td>${r.totalAttendees || 1} (${esc(r.registrationType)})</td>
                  <td>
                    <button type="button" class="btn btn-sm ${r.status === 'checked_in' ? 'btn-primary' : 'btn-sage'}" data-toggle-status="${esc(
                        r.id
                      )}" data-current-status="${esc(r.status)}">
                      ${r.status === 'checked_in' ? 'Checked In' : 'Confirmed'}
                    </button>
                  </td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-outline btn-sm" style="color:#b91c1c;" data-delete-reg="${esc(r.id)}" data-delete-name="${esc(
                        r.fullName
                      )}">Delete</button>
                  </td>
                </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderRegistration() {
  if (state.activePass) {
    return `
      <div class="container page-wrap stack-lg">
        ${renderPassCard(state.activePass)}
        <div class="no-print">${renderOrganizerPanel()}</div>
      </div>
    `;
  }

  return `
    <div class="container page-wrap stack-lg">
      <header style="max-width:740px;" class="stack-sm">
        <p class="section-kicker">${esc(EDITION.title)}</p>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,2.75rem);color:var(--emerald-deep);">Participant Registration</h1>
        <p style="font-size:0.95rem;color:rgba(23,42,38,0.78);line-height:1.6;">
          Complete your participant details below to receive an instant reference code and digital QR check-in pass. Registrations sync directly with the <strong>Official Registration Form</strong> managed by <strong>Jalsa Salana Digital Team</strong>.
        </p>
      </header>

      <form id="registration-form" class="card stack-lg">
        <div class="grid grid-2" style="padding-bottom:1.25rem;border-bottom:1px solid var(--border-subtle);">
          <div>
            <p class="field-label">Registration Type</p>
            <div class="segmented-group" id="reg-type-group">
              <button type="button" class="segmented-btn active" data-reg-type="individual">Individual</button>
              <button type="button" class="segmented-btn" data-reg-type="family">Family / Household</button>
            </div>
            <input type="hidden" name="registrationType" id="reg-type-input" value="individual" />
          </div>
          <div>
            <p class="field-label">Delegate Scope</p>
            <div class="segmented-group" id="reg-scope-group">
              <button type="button" class="segmented-btn active" data-reg-scope="local">Local (Uganda)</button>
              <button type="button" class="segmented-btn" data-reg-scope="international">International Guest</button>
            </div>
            <input type="hidden" name="participantScope" id="reg-scope-input" value="local" />
          </div>
        </div>

        <div class="form-grid form-grid-2">
          <div>
            <label class="field-label" for="r-name">Full Name <span class="field-req">*</span></label>
            <input id="r-name" name="fullName" class="input" required maxlength="${FIELD_LIMITS.fullName}" placeholder="Enter your full name" />
          </div>
          <div>
            <label class="field-label" for="r-email">Email Address <span class="field-req">*</span></label>
            <input id="r-email" name="email" type="email" class="input" required maxlength="${FIELD_LIMITS.email}" placeholder="name@example.com" />
          </div>
          <div>
            <label class="field-label" for="r-phone">Phone / WhatsApp <span class="field-req">*</span></label>
            <input id="r-phone" name="phone" type="tel" class="input" required maxlength="${FIELD_LIMITS.phone}" placeholder="+256 7XX XXX XXX" />
          </div>
          <div>
            <label class="field-label" for="r-cat">Participant Category</label>
            <select id="r-cat" name="categoryName" class="select">
              <option value="">Select category...</option>
              ${REGISTRATION_CATEGORIES.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="r-country">Country <span class="field-req">*</span></label>
            <select id="r-country" name="country" class="select" required>
              ${COUNTRIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="r-city">Region / Jamaat / City</label>
            <input id="r-city" name="cityRegion" class="input" maxlength="${FIELD_LIMITS.cityRegion}" placeholder="e.g. Kampala Central, Kiboga" />
          </div>
          <div>
            <label class="field-label" for="r-gender">Gender</label>
            <select id="r-gender" name="gender" class="select">
              <option value="">Prefer to select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="r-age">Age Group</label>
            <select id="r-age" name="ageGroup" class="select">
              <option value="">Select age group...</option>
              <option value="Under 15">Under 15</option>
              <option value="15–25">15–25 (Youth)</option>
              <option value="26–40">26–40</option>
              <option value="41–60">41–60</option>
              <option value="60+">60+</option>
            </select>
          </div>
        </div>

        <div id="family-section" class="hidden stack-sm" style="padding:1rem;background:var(--ivory-warm);border-radius:0.75rem;border:1px solid var(--border-subtle);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:0.875rem;color:var(--emerald-deep);">Additional Family Members</strong>
            <button type="button" class="btn btn-sage btn-sm" id="add-family-btn">+ Add Member</button>
          </div>
          <div id="family-rows" class="stack-sm"></div>
        </div>

        <div class="stack-sm" style="padding-top:0.5rem;border-top:1px solid var(--border-subtle);">
          <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.875rem;cursor:pointer;">
            <input type="checkbox" name="accommodationRequired" id="r-accom" />
            <span>I require on-site convention accommodation</span>
          </label>
          <div id="accom-pref-wrap" class="hidden">
            <input name="accommodationPreference" class="input" maxlength="${FIELD_LIMITS.accommodationPreference}" placeholder="Accommodation preference (e.g. Family tent, General brothers/sisters hall)" />
          </div>
          <div class="form-grid form-grid-2">
            <div>
              <label class="field-label" for="r-access">Accessibility Needs</label>
              <input id="r-access" name="accessibilityNeeds" class="input" maxlength="${FIELD_LIMITS.accessibilityNeeds}" placeholder="Wheelchair access, elderly support..." />
            </div>
            <div>
              <label class="field-label" for="r-notes">Dietary or Special Notes</label>
              <input id="r-notes" name="dietaryOrSpecialNotes" class="input" maxlength="${FIELD_LIMITS.dietaryOrSpecialNotes}" placeholder="Medical dietary requirements..." />
            </div>
          </div>
        </div>

        <div class="stack-sm" style="font-size:0.82rem;color:rgba(23,42,38,0.85);">
          <label style="display:flex;align-items:flex-start;gap:0.5rem;cursor:pointer;">
            <input type="checkbox" name="consentPrivacy" required style="margin-top:0.2rem;" />
            <span>I consent to the collection of my registration details for Jalsa Salana Uganda coordination and safety.</span>
          </label>
          <label style="display:flex;align-items:flex-start;gap:0.5rem;cursor:pointer;">
            <input type="checkbox" name="consentTerms" required style="margin-top:0.2rem;" />
            <span>I agree to abide by the official convention guidelines and security instructions.</span>
          </label>
        </div>

        <div id="reg-error"></div>

        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary btn-lg" id="reg-submit-btn">Complete Registration &amp; Generate QR Pass</button>
        </div>
      </form>

      ${
        state.savedPasses.length > 0
          ? `<div class="card stack-sm">
              <h3 class="font-display" style="font-size:1.25rem;color:var(--emerald-deep);">Recent Passes on This Device</h3>
              <div class="row-wrap">
                ${state.savedPasses
                  .map(
                    (p) =>
                      `<button type="button" class="btn btn-sage btn-sm" data-open-pass="${esc(p.referenceCode)}">${esc(p.fullName)} (${esc(
                        p.referenceCode
                      )})</button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${renderOrganizerPanel()}
    </div>
  `;
}

/* ---------------- Main Render & Event Wiring ---------------- */
function render() {
  updateActiveNav();
  const main = document.getElementById('app-main');
  if (!main) return;

  switch (state.route) {
    case '/about':
      main.innerHTML = renderAbout();
      break;
    case '/programme':
      main.innerHTML = renderProgramme();
      break;
    case '/speakers':
      main.innerHTML = renderSpeakers();
      break;
    case '/registration':
      main.innerHTML = renderRegistration();
      wireRegistrationEvents();
      break;
    case '/venue':
      main.innerHTML = renderVenue();
      break;
    case '/live':
      main.innerHTML = renderLive();
      break;
    case '/gallery':
      main.innerHTML = renderGallery();
      break;
    case '/news':
      main.innerHTML = renderNews();
      break;
    case '/volunteer':
      main.innerHTML = renderVolunteer();
      wireVolunteerForm();
      break;
    case '/contact':
      main.innerHTML = renderContact();
      wireContactForm();
      break;
    default:
      main.innerHTML = renderHome();
      break;
  }

  wirePageSpecificInputs();
}

function wirePageSpecificInputs() {
  const progSearch = document.getElementById('prog-search');
  if (progSearch) {
    progSearch.addEventListener('input', (e) => {
      state.programmeSearch = e.target.value;
      render();
      const ref = document.getElementById('prog-search');
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
  }

  const orgSearch = document.getElementById('org-search');
  if (orgSearch) {
    orgSearch.addEventListener('input', (e) => {
      state.organizerSearch = e.target.value;
      render();
      const ref = document.getElementById('org-search');
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
  }
}

function wireVolunteerForm() {
  const form = document.getElementById('volunteer-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const ref = `VOL-2027-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const body = [
      `Volunteer Reference: ${ref}`,
      `Name: ${fd.get('fullName')}`,
      `Department: ${fd.get('department')}`,
      `Availability: ${fd.get('availability')}`,
      `Phone: ${fd.get('phone')}`,
      `Email: ${fd.get('email')}`,
      `City / Jamaat: ${fd.get('city')}`,
      `Notes: ${fd.get('notes')}`,
    ].join('\n');
    const mailto = `mailto:info@jalsasalana.org?subject=${encodeURIComponent(
      `Volunteer Application (${fd.get('department')}) - ${fd.get('fullName')}`
    )}&body=${encodeURIComponent(body)}`;
    const out = document.getElementById('volunteer-result');
    if (out) {
      out.innerHTML = `
        <div class="alert-success stack-sm">
          <strong>Application Prepared (Ref: ${esc(ref)})</strong>
          <span>Click below to send your details to info@jalsasalana.org or WhatsApp +256 776 131529.</span>
          <div><a href="${esc(mailto)}" class="btn btn-primary btn-sm">Email Volunteer Desk</a></div>
        </div>
      `;
    }
  });
}

function wireContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const mailto = `mailto:info@jalsasalana.org?subject=${encodeURIComponent(
      `[Jalsa 2027 Enquiry] ${fd.get('subject')}`
    )}&body=${encodeURIComponent(`From: ${fd.get('fullName')} (${fd.get('email')})\n\n${fd.get('message')}`)}`;
    const out = document.getElementById('contact-result');
    if (out) {
      out.innerHTML = `
        <div class="alert-success stack-sm">
          <strong>Enquiry Ready</strong>
          <div><a href="${esc(mailto)}" class="btn btn-primary btn-sm">Open Email Draft</a></div>
        </div>
      `;
    }
  });
}

function renderFamilyRows() {
  const container = document.getElementById('family-rows');
  if (!container) return;
  container.innerHTML = state.familyMembers
    .map(
      (m, i) => `
    <div style="display:grid;grid-template-columns:1.3fr 1fr 0.8fr auto;gap:0.5rem;align-items:center;">
      <input class="input" placeholder="Full Name" value="${esc(m.name)}" data-fam-idx="${i}" data-fam-field="name" maxlength="${FIELD_LIMITS.familyMemberName}" />
      <input class="input" placeholder="Relation" value="${esc(m.relation)}" data-fam-idx="${i}" data-fam-field="relation" maxlength="${FIELD_LIMITS.familyMemberRelation}" />
      <input class="input" placeholder="Age Group" value="${esc(m.ageGroup)}" data-fam-idx="${i}" data-fam-field="ageGroup" maxlength="${FIELD_LIMITS.familyMemberAge}" />
      <button type="button" class="btn btn-outline btn-sm" data-fam-remove="${i}">&times;</button>
    </div>`
    )
    .join('');
}

function wireRegistrationEvents() {
  const qrCanvas = document.getElementById('pass-qr-canvas');
  if (qrCanvas && state.activePass) {
    const payload = JSON.stringify({
      event: EDITION.title,
      ref: state.activePass.referenceCode,
      name: state.activePass.fullName,
      token: state.activePass.qrToken,
    });
    QRCode.toCanvas(qrCanvas, payload, { width: 180, margin: 1 }).catch(() => {});
  }

  const accomCheck = document.getElementById('r-accom');
  const accomWrap = document.getElementById('accom-pref-wrap');
  if (accomCheck && accomWrap) {
    accomCheck.addEventListener('change', () => {
      accomWrap.classList.toggle('hidden', !accomCheck.checked);
    });
  }

  const form = document.getElementById('registration-form');
  if (form) {
    renderFamilyRows();
    form.addEventListener('input', (e) => {
      const idx = e.target.getAttribute('data-fam-idx');
      const field = e.target.getAttribute('data-fam-field');
      if (idx !== null && field) {
        state.familyMembers[Number(idx)][field] = e.target.value;
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('reg-error');
      const submitBtn = document.getElementById('reg-submit-btn');
      if (errBox) errBox.innerHTML = '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving to Registration Database...';
      }
      try {
        const fd = new FormData(form);
        const pass = await submitRegistration({
          registrationType: fd.get('registrationType'),
          participantScope: fd.get('participantScope'),
          categoryName: fd.get('categoryName'),
          fullName: fd.get('fullName'),
          email: fd.get('email'),
          phone: fd.get('phone'),
          country: fd.get('country'),
          cityRegion: fd.get('cityRegion'),
          gender: fd.get('gender'),
          ageGroup: fd.get('ageGroup'),
          familyMembers: state.familyMembers,
          accommodationRequired: Boolean(fd.get('accommodationRequired')),
          accommodationPreference: fd.get('accommodationPreference'),
          accessibilityNeeds: fd.get('accessibilityNeeds'),
          dietaryOrSpecialNotes: fd.get('dietaryOrSpecialNotes'),
        });
        saveLocalPass(pass);
        state.activePass = pass;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        if (errBox) {
          errBox.innerHTML = `<div class="alert-error">Unable to save registration: ${esc(
            err && err.message ? err.message : 'Please check your connection and try again.'
          )}</div>`;
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Complete Registration & Generate QR Pass';
        }
      }
    });
  }
}

/* ---------------- Global Event Delegation ---------------- */
document.addEventListener('click', async (e) => {
  const navEl = e.target.closest('[data-nav]');
  if (navEl) {
    e.preventDefault();
    navigate(navEl.getAttribute('data-nav'));
    return;
  }

  const langBtn = e.target.closest('[data-lang]');
  if (langBtn) {
    applyLanguage(langBtn.getAttribute('data-lang'));
    closeMobileDrawer();
    return;
  }

  if (e.target.closest('[data-close-modal]') || e.target.id === 'modal-root') {
    closeModal();
    return;
  }

  const imgBtn = e.target.closest('[data-enlarge-img]');
  if (imgBtn) {
    showImageModal(
      imgBtn.getAttribute('data-enlarge-img'),
      imgBtn.getAttribute('data-enlarge-title'),
      imgBtn.getAttribute('data-enlarge-caption') || ''
    );
    return;
  }

  const artBtn = e.target.closest('[data-read-article]');
  if (artBtn) {
    showArticleModal(artBtn.getAttribute('data-read-article'));
    return;
  }

  const purpBtn = e.target.closest('[data-purpose-lang]');
  if (purpBtn) {
    state.aboutPurposeLang = purpBtn.getAttribute('data-purpose-lang');
    render();
    return;
  }

  const faqBtn = e.target.closest('[data-faq]');
  if (faqBtn) {
    const idx = Number(faqBtn.getAttribute('data-faq'));
    state.aboutOpenFaq = state.aboutOpenFaq === idx ? null : idx;
    render();
    return;
  }

  const progDayBtn = e.target.closest('[data-prog-day]');
  if (progDayBtn) {
    state.programmeDay = progDayBtn.getAttribute('data-prog-day');
    render();
    return;
  }

  const liveModeBtn = e.target.closest('[data-live-mode]');
  if (liveModeBtn) {
    state.liveMode = liveModeBtn.getAttribute('data-live-mode');
    render();
    return;
  }

  const galCatBtn = e.target.closest('[data-gallery-cat]');
  if (galCatBtn) {
    state.galleryCategory = galCatBtn.getAttribute('data-gallery-cat');
    render();
    return;
  }

  const regTypeBtn = e.target.closest('[data-reg-type]');
  if (regTypeBtn) {
    const val = regTypeBtn.getAttribute('data-reg-type');
    document.querySelectorAll('[data-reg-type]').forEach((b) => b.classList.toggle('active', b === regTypeBtn));
    const hidden = document.getElementById('reg-type-input');
    if (hidden) hidden.value = val;
    const famSec = document.getElementById('family-section');
    if (famSec) famSec.classList.toggle('hidden', val !== 'family');
    return;
  }

  const regScopeBtn = e.target.closest('[data-reg-scope]');
  if (regScopeBtn) {
    const val = regScopeBtn.getAttribute('data-reg-scope');
    document.querySelectorAll('[data-reg-scope]').forEach((b) => b.classList.toggle('active', b === regScopeBtn));
    const hidden = document.getElementById('reg-scope-input');
    if (hidden) hidden.value = val;
    return;
  }

  if (e.target.id === 'add-family-btn') {
    if (state.familyMembers.length < FIELD_LIMITS.familyMembersMax) {
      state.familyMembers.push({ name: '', relation: '', ageGroup: '' });
      renderFamilyRows();
    }
    return;
  }

  const famRemove = e.target.closest('[data-fam-remove]');
  if (famRemove) {
    state.familyMembers.splice(Number(famRemove.getAttribute('data-fam-remove')), 1);
    renderFamilyRows();
    return;
  }

  if (e.target.id === 'print-pass-btn') {
    window.print();
    return;
  }

  if (e.target.id === 'new-reg-btn') {
    state.activePass = null;
    render();
    return;
  }

  const openPass = e.target.closest('[data-open-pass]');
  if (openPass) {
    const code = openPass.getAttribute('data-open-pass');
    const found = state.savedPasses.find((p) => p.referenceCode === code);
    if (found) {
      state.activePass = found;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  if (e.target.closest('#org-signin-btn')) {
    signInOrganizer().catch(() => {});
    return;
  }

  if (e.target.id === 'org-signout-btn') {
    signOutOrganizer().catch(() => {});
    return;
  }

  const orgScope = e.target.closest('[data-org-scope]');
  if (orgScope) {
    state.organizerScope = orgScope.getAttribute('data-org-scope');
    render();
    return;
  }

  if (e.target.id === 'export-csv-btn') {
    const csv = buildCsv(state.organizerRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalsa-salana-uganda-2027-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const toggleStatus = e.target.closest('[data-toggle-status]');
  if (toggleStatus) {
    const id = toggleStatus.getAttribute('data-toggle-status');
    const next = toggleStatus.getAttribute('data-current-status') === 'checked_in' ? 'confirmed' : 'checked_in';
    await setRegistrationStatus(id, next).catch(() => {});
    return;
  }

  const delBtn = e.target.closest('[data-delete-reg]');
  if (delBtn) {
    const id = delBtn.getAttribute('data-delete-reg');
    const name = delBtn.getAttribute('data-delete-name');
    openModal(`
      <h3 class="font-display" style="font-size:1.35rem;color:var(--emerald-deep);margin-bottom:0.5rem;">Remove Registration?</h3>
      <p style="font-size:0.9rem;color:rgba(23,42,38,0.8);margin-bottom:1.25rem;">Permanently delete the registration record for <strong>${esc(
        name
      )}</strong> (${esc(id)}) from the database?</p>
      <div class="row-wrap" style="justify-content:flex-end;">
        <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
        <button type="button" class="btn btn-danger btn-sm" data-confirm-del="${esc(id)}">Delete Record</button>
      </div>
    `);
    return;
  }

  const confirmDel = e.target.closest('[data-confirm-del]');
  if (confirmDel) {
    const id = confirmDel.getAttribute('data-confirm-del');
    closeModal();
    await removeRegistration(id).catch(() => {});
    return;
  }
});

/* ---------------- Initialization ---------------- */
document.getElementById('copyright-year').textContent = String(new Date().getFullYear());

document.getElementById('dismiss-announcement')?.addEventListener('click', () => {
  document.getElementById('announcement-bar')?.classList.add('hidden');
});

document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
  const drawer = document.getElementById('mobile-drawer');
  const toggle = document.getElementById('mobile-menu-toggle');
  if (!drawer || !toggle) return;
  const open = drawer.classList.toggle('hidden');
  toggle.setAttribute('aria-expanded', String(!open));
});

document.getElementById('footer-language')?.addEventListener('change', (e) => {
  applyLanguage(e.target.value);
});

document.getElementById('open-privacy')?.addEventListener('click', () => showLegalModal('privacy'));
document.getElementById('open-terms')?.addEventListener('click', () => showLegalModal('terms'));

window.addEventListener('hashchange', () => {
  state.route = parseHashRoute();
  render();
});

subscribeOrganizerAuth(({ user, isOrganizer }) => {
  state.organizerUser = user;
  state.isOrganizer = isOrganizer;
  if (state.organizerUnsub) {
    state.organizerUnsub();
    state.organizerUnsub = null;
  }
  if (isOrganizer) {
    state.organizerUnsub = subscribeRegistrationsList(
      (rows) => {
        state.organizerRecords = rows;
        if (state.route === '/registration') render();
      },
      () => {}
    );
  } else {
    state.organizerRecords = [];
  }
  if (state.route === '/registration') render();
});

state.route = parseHashRoute();
render();
state.countdownInterval = setInterval(tickCountdown, 1000);
