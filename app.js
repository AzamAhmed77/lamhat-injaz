const WHATSAPP_BASE = 'https://wa.me/966535085660';
const SAFE_PATH_RE = /^assets\/(images|videos)\/(posters\/)?[a-zA-Z0-9._-]+$/;
const BATCH_SIZE = 12;

const CATEGORY_LABELS = {
  tv: 'شاشات وتلفاز',
  decor: 'مداخل ومرايا',
  rooms: 'غرف وصالات',
  execution: 'أثناء التنفيذ'
};

const galleryGrid = document.getElementById('galleryGrid');
const galleryStatus = document.getElementById('galleryStatus');
const galleryMoreWrap = document.getElementById('galleryMoreWrap');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const filterBar = document.querySelector('.filter-bar');
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
const menuToggle = document.getElementById('menuToggle');
const mobileNav = document.getElementById('mobileNav');
const scrollTopBtn = document.getElementById('scrollTopBtn');
const heroShowcaseBtn = document.getElementById('heroShowcaseBtn');
const heroVideosBtn = document.getElementById('heroVideosBtn');
const copyPhoneBtn = document.getElementById('copyPhoneBtn');
const copyStatus = document.getElementById('copyStatus');

const lightbox = document.getElementById('mediaLightbox');
const lightboxTitle = document.getElementById('lightboxTitle');
const lightboxCounter = document.getElementById('lightboxCounter');
const lightboxStage = document.getElementById('lightboxStage');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');
const lightboxQuoteBtn = document.getElementById('lightboxQuoteBtn');

const quoteForm = document.getElementById('quoteForm');
const qService = document.getElementById('qService');
const qMode = document.getElementById('qMode');
const qProperty = document.getElementById('qProperty');
const qLocation = document.getElementById('qLocation');
const qScope = document.getElementById('qScope');
const quoteWhatsappBtn = document.getElementById('quoteWhatsappBtn');
const copyQuoteBtn = document.getElementById('copyQuoteBtn');
const quoteCopyStatus = document.getElementById('quoteCopyStatus');
const yearEl = document.getElementById('year');

let allItems = [];
let filteredItems = [];
let lightboxItems = [];
let visibleLimit = BATCH_SIZE;
let currentFilter = 'all';
let activeIndex = 0;
let touchStartX = 0;

if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

// Clipboard helper with graceful fallback
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  if (!ok) throw new Error('Copy failed');
  return true;
}

if (copyPhoneBtn) {
  copyPhoneBtn.addEventListener('click', async () => {
    const phone = copyPhoneBtn.dataset.phone || '0535085660';
    try {
      await copyText(phone);
      const original = 'نسخ الرقم';
      copyPhoneBtn.textContent = 'تم نسخ الرقم ✓';
      if (copyStatus) copyStatus.textContent = `تم نسخ الرقم ${phone}`;
      setTimeout(() => {
        copyPhoneBtn.textContent = original;
      }, 2200);
    } catch {
      if (copyStatus) copyStatus.textContent = `الرقم هو ${phone}`;
    }
  });
}

// Mobile drawer
function setMobileNav(open) {
  if (!menuToggle || !mobileNav) return;
  if (open) {
    mobileNav.removeAttribute('hidden');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'إغلاق القائمة');
  } else {
    mobileNav.setAttribute('hidden', '');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'فتح القائمة');
  }
}

if (menuToggle && mobileNav) {
  menuToggle.addEventListener('click', () => {
    setMobileNav(mobileNav.hasAttribute('hidden'));
  });

  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMobileNav(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !mobileNav.hasAttribute('hidden')) {
      setMobileNav(false);
      menuToggle.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!mobileNav.hasAttribute('hidden') && !mobileNav.contains(event.target) && !menuToggle.contains(event.target)) {
      setMobileNav(false);
    }
  });
}

// Scroll-to-top button + Scroll-spy
const navLinks = Array.from(document.querySelectorAll('.desktop-nav a'));
const sections = Array.from(document.querySelectorAll('main section[id]'));

if (scrollTopBtn) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 480) {
      scrollTopBtn.removeAttribute('hidden');
    } else {
      scrollTopBtn.setAttribute('hidden', '');
    }
  }, { passive: true });

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

if ('IntersectionObserver' in window && navLinks.length && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.getAttribute('id');
      navLinks.forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  sections.forEach((sec) => spy.observe(sec));
}

// Lightbox
function stopActiveVideo() {
  if (!lightboxStage) return;
  const activeVideo = lightboxStage.querySelector('video');
  if (activeVideo) {
    activeVideo.pause();
    activeVideo.removeAttribute('src');
    activeVideo.load();
  }
  lightboxStage.replaceChildren();
}

function renderLightboxItem() {
  if (!lightboxStage || !lightboxItems.length) return;
  const item = lightboxItems[activeIndex];
  if (!item || !SAFE_PATH_RE.test(item.file)) return;

  stopActiveVideo();
  if (lightboxTitle) lightboxTitle.textContent = item.title;
  if (lightboxCounter) lightboxCounter.textContent = `${activeIndex + 1} / ${lightboxItems.length}`;

  if (lightboxQuoteBtn) {
    const msg = `السلام عليكم، أعجبني هذا العمل من معرضكم: ${item.title} — أرغب بمعرفة التكلفة التقريبية وموعد المعاينة.`;
    lightboxQuoteBtn.href = `${WHATSAPP_BASE}?text=${encodeURIComponent(msg)}`;
  }

  if (item.type === 'video') {
    const video = document.createElement('video');
    video.src = item.file;
    if (item.poster && SAFE_PATH_RE.test(item.poster)) {
      video.poster = item.poster;
    }
    video.controls = true;
    video.muted = true;
    video.playsInline = true;
    video.width = item.w || 720;
    video.height = item.h || 1280;
    lightboxStage.appendChild(video);
  } else {
    const img = document.createElement('img');
    img.src = item.file;
    img.alt = item.title;
    img.width = item.w || 720;
    img.height = item.h || 800;
    lightboxStage.appendChild(img);
  }

  if (lightboxPrev && lightboxNext) {
    const single = lightboxItems.length <= 1;
    lightboxPrev.hidden = single;
    lightboxNext.hidden = single;
  }
}

function openLightboxWith(items, index) {
  if (!lightbox || !items.length) return;
  lightboxItems = items;
  activeIndex = (index + lightboxItems.length) % lightboxItems.length;
  renderLightboxItem();
  lightbox.showModal();
}

function stepLightbox(delta) {
  if (!lightboxItems.length) return;
  activeIndex = (activeIndex + delta + lightboxItems.length) % lightboxItems.length;
  renderLightboxItem();
}

if (lightbox) {
  lightbox.addEventListener('close', () => {
    stopActiveVideo();
  });

  if (lightboxClose) lightboxClose.addEventListener('click', () => lightbox.close());
  if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));

  document.addEventListener('keydown', (event) => {
    if (!lightbox.open) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepLightbox(1); // RTL next
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepLightbox(-1); // RTL prev
    }
  });

  if (lightboxStage) {
    lightboxStage.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    lightboxStage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        stepLightbox(dx > 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // Fallback for browsers without <dialog closedby="any"> (pointerdown + pointerup outside)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    lightbox.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, lightbox);
    });
    lightbox.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, lightbox)) {
        lightbox.close();
      }
    });
  }
}

// Hero showcase click opens work-05 without mutating filteredItems
if (heroShowcaseBtn) {
  heroShowcaseBtn.addEventListener('click', () => {
    const idx = filteredItems.findIndex((item) => item.file === 'assets/images/work-05.jpg');
    if (idx !== -1) {
      openLightboxWith(filteredItems, idx);
    } else {
      openLightboxWith(
        [{ file: 'assets/images/work-05.jpg', type: 'photo', title: 'بديل الخشب لجدار التلفاز مع إضاءة دافئة', w: 720, h: 933 }],
        0
      );
    }
  });
}

if (heroVideosBtn) {
  heroVideosBtn.addEventListener('click', () => {
    applyFilter('videos');
    const galleryEl = document.getElementById('gallery');
    if (galleryEl) galleryEl.scrollIntoView({ behavior: 'smooth' });
  });
}

// Gallery rendering + pagination
function updateFilterCounts() {
  const counts = {
    all: allItems.length,
    videos: allItems.filter((i) => i.type === 'video').length,
    tv: allItems.filter((i) => i.category === 'tv').length,
    decor: allItems.filter((i) => i.category === 'decor').length,
    rooms: allItems.filter((i) => i.category === 'rooms').length,
    execution: allItems.filter((i) => i.category === 'execution').length
  };
  const labels = {
    all: 'الكل',
    videos: 'الفيديوهات',
    tv: 'شاشات وتلفاز',
    decor: 'مداخل ومرايا وديكورات',
    rooms: 'غرف نوم وصالات',
    execution: 'أثناء التنفيذ'
  };
  filterButtons.forEach((btn) => {
    const key = btn.dataset.filter;
    if (key in counts) {
      btn.textContent = `${labels[key]} (${counts[key]})`;
    }
  });
}

function renderGallery() {
  if (!galleryGrid) return;
  galleryGrid.replaceChildren();

  const slice = filteredItems.slice(0, visibleLimit);
  const fragment = document.createDocumentFragment();

  slice.forEach((item, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'media-card';

    const thumb = document.createElement('div');
    thumb.className = 'media-thumb';

    const img = document.createElement('img');
    const src = item.type === 'video' ? item.poster : item.file;
    if (src && SAFE_PATH_RE.test(src)) {
      img.src = src;
    }
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = item.w || 600;
    img.height = item.h || 750;
    thumb.appendChild(img);

    if (item.type === 'video') {
      const badge = document.createElement('span');
      badge.className = 'media-badge';
      badge.textContent = item.duration ? `▶ ${item.duration}` : '▶ فيديو';
      thumb.appendChild(badge);
    }

    if (item.category && CATEGORY_LABELS[item.category]) {
      const catBadge = document.createElement('span');
      catBadge.className = 'media-cat-badge';
      catBadge.textContent = CATEGORY_LABELS[item.category];
      thumb.appendChild(catBadge);
    }

    const caption = document.createElement('div');
    caption.className = 'media-caption';
    caption.textContent = item.title;

    card.appendChild(thumb);
    card.appendChild(caption);
    card.addEventListener('click', () => openLightboxWith(filteredItems, idx));
    fragment.appendChild(card);
  });

  galleryGrid.appendChild(fragment);

  if (galleryStatus) {
    galleryStatus.textContent = `تم عرض ${slice.length} من أصل ${filteredItems.length} عمل.`;
  }

  if (galleryMoreWrap && loadMoreBtn) {
    const remaining = filteredItems.length - slice.length;
    if (remaining > 0) {
      galleryMoreWrap.removeAttribute('hidden');
      loadMoreBtn.textContent = `عرض المزيد من الأعمال (متبقي ${remaining})`;
    } else {
      galleryMoreWrap.setAttribute('hidden', '');
    }
  }
}

function applyFilter(filterKey) {
  currentFilter = filterKey;
  visibleLimit = filterKey === 'all' ? BATCH_SIZE : (allItems.length || BATCH_SIZE);
  filteredItems = allItems.filter((item) => {
    if (filterKey === 'all') return true;
    if (filterKey === 'videos') return item.type === 'video';
    return item.category === filterKey;
  });

  filterButtons.forEach((btn) => {
    const active = btn.dataset.filter === filterKey;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    btn.setAttribute('tabindex', active ? '0' : '-1');
    if (active && galleryGrid) {
      galleryGrid.setAttribute('aria-labelledby', btn.id);
    }
  });

  renderGallery();
}

if (loadMoreBtn) {
  loadMoreBtn.addEventListener('click', () => {
    visibleLimit += BATCH_SIZE;
    renderGallery();
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
});

// ARIA RTL keyboard navigation for tabs
if (filterBar) {
  filterBar.addEventListener('keydown', (event) => {
    const currentIdx = filterButtons.indexOf(document.activeElement);
    if (currentIdx === -1) return;
    let nextIdx = null;
    if (event.key === 'ArrowLeft') nextIdx = (currentIdx + 1) % filterButtons.length;
    else if (event.key === 'ArrowRight') nextIdx = (currentIdx - 1 + filterButtons.length) % filterButtons.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = filterButtons.length - 1;

    if (nextIdx !== null) {
      event.preventDefault();
      filterButtons[nextIdx].focus();
      applyFilter(filterButtons[nextIdx].dataset.filter);
    }
  });
}

// Service card "شاهد الأعمال" jumps to gallery + filters
document.querySelectorAll('.service-jump').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetFilter = btn.dataset.jump || 'all';
    applyFilter(targetFilter);
    const galleryEl = document.getElementById('gallery');
    if (galleryEl) galleryEl.scrollIntoView({ behavior: 'smooth' });
  });
});

// Quick Quote WhatsApp Message Builder
function buildQuoteMessage() {
  if (!qService || !qProperty) return '';
  const parts = [
    'السلام عليكم، أرغب في طلب تسعيرة / معاينة مجانية:',
    `• الخدمة: ${qService.value}`,
    qMode ? `• خيار التنفيذ: ${qMode.value}` : '',
    `• نوع العقار: ${qProperty.value}`
  ].filter(Boolean);
  if (qLocation && qLocation.value.trim()) {
    parts.push(`• الموقع: ${qLocation.value.trim()}`);
  }
  if (qScope && qScope.value.trim()) {
    parts.push(`• التفاصيل: ${qScope.value.trim()}`);
  }
  return parts.join('\n');
}

function updateQuoteLink() {
  if (!quoteWhatsappBtn) return;
  const msg = buildQuoteMessage();
  quoteWhatsappBtn.href = `${WHATSAPP_BASE}?text=${encodeURIComponent(msg)}`;
}

if (quoteForm) {
  quoteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    updateQuoteLink();
    if (quoteWhatsappBtn) quoteWhatsappBtn.click();
  });

  [qService, qMode, qProperty, qLocation, qScope].forEach((el) => {
    if (el) el.addEventListener('input', updateQuoteLink);
  });
  updateQuoteLink();
}

if (copyQuoteBtn) {
  copyQuoteBtn.addEventListener('click', async () => {
    const msg = buildQuoteMessage();
    try {
      await copyText(msg);
      copyQuoteBtn.textContent = 'تم نسخ الطلب ✓';
      if (quoteCopyStatus) quoteCopyStatus.textContent = 'تم نسخ تفاصيل الطلب بنجاح';
      setTimeout(() => {
        copyQuoteBtn.textContent = 'نسخ نص الطلب';
      }, 2200);
    } catch {
      if (quoteCopyStatus) quoteCopyStatus.textContent = 'تعذر النسخ التلقائي';
    }
  });
}

// Load curated media manifest with interleaving (featured photos + videos)
function loadMedia() {
  fetch('assets/media.json')
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      const photos = (data.photos || []).map((p) => ({ ...p, type: 'photo' }));
      const videos = (data.videos || []).map((v) => ({ ...v, type: 'video' }));
      const merged = [];
      let pi = 0;
      let vi = 0;
      while (pi < photos.length || vi < videos.length) {
        for (let k = 0; k < 3 && pi < photos.length; k++) merged.push(photos[pi++]);
        if (vi < videos.length) merged.push(videos[vi++]);
      }
      allItems = merged;
      updateFilterCounts();
      applyFilter(currentFilter);
    })
    .catch(() => {
      if (!galleryGrid) return;
      galleryGrid.replaceChildren();
      const box = document.createElement('div');
      box.className = 'gallery-error';
      const p = document.createElement('p');
      p.textContent = 'تعذر تحميل معرض الأعمال حالياً.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn-outline btn-sm';
      retry.textContent = 'إعادة المحاولة';
      retry.addEventListener('click', loadMedia);
      box.appendChild(p);
      box.appendChild(retry);
      galleryGrid.appendChild(box);
    });
}

loadMedia();
