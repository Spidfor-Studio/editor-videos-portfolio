const nav = document.getElementById('nav');
const sitePanel = document.getElementById('sitio');

function placeDockMark() {
  if (!nav) return;
  const mark = nav.querySelector('.dock-mark');
  const active = nav.querySelector('a.active');
  if (!mark || !active) return;
  mark.style.width = active.offsetWidth + 'px';
  mark.style.transform = 'translateX(' + active.offsetLeft + 'px)';
}

let dockPlaced = false;
function setDock(id) {
  if (!nav) return;
  nav.querySelectorAll('a').forEach((link) => {
    const on = link.getAttribute('href') === '#' + id;
    link.classList.toggle('active', on);
    if (on) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const mark = nav.querySelector('.dock-mark');
  if (mark && !dockPlaced) mark.style.transition = 'none';
  placeDockMark();
  if (mark && !dockPlaced) {
    mark.getBoundingClientRect();
    mark.style.transition = '';
    dockPlaced = true;
  }
  requestAnimationFrame(placeDockMark);
  const tone = id === 'inicio' || id === 'proyectos' || id === 'sobre' || id === 'contacto' ? id : 'proyectos';
  document.documentElement.dataset.tone = tone;
  if (tone !== 'proyectos') {
    document.querySelectorAll('.project-slide.details-open').forEach((el) => el.classList.remove('details-open'));
  }
}

function sectionInView() {
  if (!sitePanel || !document.documentElement.classList.contains('entered')) return 'inicio';
  const mark = sitePanel.scrollTop + sitePanel.clientHeight * 0.38;
  let current = 'proyectos';
  ['proyectos', 'sobre', 'contacto'].forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.offsetTop <= mark) current = id;
  });
  return current;
}

if (nav) {
  const root = document.documentElement;
  const hash = (location.hash || '').replace(/^#/, '');
  if (root.classList.contains('entered')) setDock(sectionInView());
  else if (hash && hash !== 'inicio') setDock(hash);
  else setDock('inicio');
  requestAnimationFrame(placeDockMark);
  window.addEventListener('resize', placeDockMark);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeDockMark);
  if (window.ResizeObserver) {
    const dockResize = new ResizeObserver(() => placeDockMark());
    nav.querySelectorAll('a').forEach((link) => dockResize.observe(link));
  }
  window.addEventListener('section-change', (e) => setDock(e.detail || 'inicio'));
}
if (sitePanel) {
  sitePanel.addEventListener('scroll', () => {
    if (document.documentElement.classList.contains('entered')) setDock(sectionInView());
  }, { passive: true });
}

function observeVideoVisibility(video, rootEl) {
  if (!video || !rootEl) return;
  video.dataset.autoPlay = '1';
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        video.dataset.shouldPlay = '1';
        video.play().catch(() => {});
      } else {
        video.dataset.shouldPlay = '0';
        video.pause();
      }
    },
    { threshold: 0.2, rootMargin: '40px' }
  );
  io.observe(rootEl);
}

async function urlExists(src) {
  try {
    const r = await fetch(src, { method: 'HEAD' });
    if (r.ok) return true;
  } catch (_) {}
  try {
    const r = await fetch(src, { method: 'GET', headers: { Range: 'bytes=0-1' } });
    return r.ok || r.status === 206;
  } catch (_) {
    return false;
  }
}

function videoCandidates(label) {
  return [
    'videos/' + encodeURIComponent('video ' + label + '.mp4'),
    'videos/video ' + label + '.mp4',
    'videos/video-' + label + '.mp4',
    'videos/video' + label + '.mp4'
  ];
}

async function findVideo(label) {
  const candidates = videoCandidates(label);
  for (let i = 0; i < candidates.length; i++) {
    if (await urlExists(candidates[i])) return candidates[i];
  }
  return null;
}

function thumbCandidates(num) {
  const label = String(num).padStart(2, '0');
  const bases = [
    'imagenes/' + encodeURIComponent('imagen ' + label),
    'imagenes/imagen ' + label,
    'imagenes/imagen-' + label,
    'imagenes/imagen' + label
  ];
  const exts = ['.jpg', '.jpeg', '.png', '.webp'];
  const list = [];
  bases.forEach((b) => exts.forEach((e) => list.push(b + e)));
  return list;
}

function findThumbnail(num) {
  return new Promise((resolve) => {
    const candidates = thumbCandidates(num);
    let i = 0;
    const next = () => {
      if (i >= candidates.length) {
        resolve(null);
        return;
      }
      const src = candidates[i++];
      const img = new Image();
      img.onload = () => resolve(src);
      img.onerror = next;
      img.src = src;
    };
    next();
  });
}

function loadBeforeAfter() {
  const beforeEl = document.getElementById('beforeImg');
  const afterEl = document.getElementById('afterImg');
  const slider = document.getElementById('baSlider');
  if (!beforeEl || !afterEl) return;
  const beforeNames = [
    'videos/antes.jpg', 'videos/antes.png', 'videos/antes.webp',
    'videos/before.jpg', 'videos/before.png', 'videos/before.webp',
    'videos/antes.mp4', 'videos/before.mp4'
  ];
  const afterNames = [
    'videos/despues.jpg', 'videos/despues.png', 'videos/despues.webp',
    'videos/after.jpg', 'videos/after.png', 'videos/after.webp',
    'videos/despues.mp4', 'videos/after.mp4'
  ];
  const tryLoad = (names, targetImg) => {
    let i = 0;
    const next = () => {
      if (i >= names.length) return;
      const src = names[i++];
      const isVideo = src.endsWith('.mp4') || src.endsWith('.webm');
      if (isVideo) {
        const v = document.createElement('video');
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.preload = 'metadata';
        v.onloadeddata = () => {
          targetImg.replaceWith(v);
          if (slider) observeVideoVisibility(v, slider);
        };
        v.onerror = next;
        v.src = src;
      } else {
        const img = new Image();
        img.onload = () => { targetImg.src = src; };
        img.onerror = next;
        img.src = src;
      }
    };
    next();
  };
  tryLoad(beforeNames, beforeEl);
  tryLoad(afterNames, afterEl);
}

const baSection = document.getElementById('antes-despues');
if (!baSection || getComputedStyle(baSection).display !== 'none') loadBeforeAfter();

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

const FALLBACK_PROJECTS = [
  { id: '01', categoria: 'Shorts / Reels', titulo: 'Reel Dinamico Marca X', descripcion: 'Edicion rapida, ritmo y texto impactante.' },
  { id: '02', categoria: 'Promocionales', titulo: 'Spot Comercial', descripcion: 'Color grading y narrativa persuasiva.' },
  { id: '03', categoria: 'Shorts', titulo: 'Pieza Narrativa', descripcion: 'Edición en formato corto sobre material ya grabado.' },
  { id: '04', categoria: 'Shorts / Reels', titulo: 'Serie de Reels', descripcion: 'Consistencia visual y engagement.' }
];

function bindProjectScroller(stage, track) {
  const items = [...track.querySelectorAll('.project-slide')];
  const slides = () => items;
  const nodes = items.map((slide) => {
    const media = slide.querySelector('.slide-media');
    const vid = slide.querySelector('video');
    return {
      slide,
      videoWrap: slide.querySelector('.slide-video'),
      media,
      copy: slide.querySelector('.slide-copy'),
      vid,
      off: !!(media && media.classList.contains('video-off')),
      blur: ''
    };
  });
  const pin = stage.querySelector('.projects-sticky');
  const scroller = document.getElementById('sitio') || window;
  const panel = scroller === window ? null : scroller;
  let locking = false;
  let snapTimer = 0;

  const scrollPos = () => (panel ? panel.scrollTop : window.scrollY);

  const metrics = () => {
    const n = slides().length;
    const pinH = pin ? pin.offsetHeight : (panel ? panel.clientHeight : window.innerHeight);
    const total = Math.max(stage.offsetHeight - pinH, 1);
    const stageTop = panel ? stage.offsetTop : stage.getBoundingClientRect().top + window.scrollY;
    const scrolled = Math.min(Math.max(scrollPos() - stageTop, 0), total);
    const pos = n <= 1 ? 0 : (scrolled / total) * (n - 1);
    return { n, total, stageTop, pos };
  };

  const update = () => {
    const { n, pos } = metrics();
    if (!n) return;
    const shift = window.innerWidth < 768 ? 54 : 46;
    const mobile = window.innerWidth < 768;
    const open = document.documentElement.classList.contains('entered');

    nodes.forEach((node, i) => {
      const slide = node.slide;
      const delta = i - pos;
      const ad = Math.abs(delta);
      let veil = 0;
      let scale = 0.62;
      let blur = 0;
      if (ad < 1.25) {
        const t = Math.max(0, 1 - ad);
        veil = 0.45 * (1 - t);
        scale = 0.68 + 0.38 * t;
        blur = (1 - t) * 3;
      }
      const motion = 'translate3d(' + (delta * shift) + '%, 0, 0) scale(' + scale + ')';
      slide.style.opacity = ad > 1.25 ? '0' : '1';
      slide.style.filter = 'none';
      slide.style.zIndex = String(20 - Math.round(ad * 8));
      slide.style.visibility = ad > 1.25 ? 'hidden' : 'visible';
      slide.style.pointerEvents = 'none';
      if (mobile) {
        slide.style.transform = 'none';
        if (node.videoWrap) {
          node.videoWrap.style.transform = motion;
          node.videoWrap.style.transformOrigin = 'center center';
        }
        const current = ad < 0.45;
        slide.classList.toggle('is-current', current);
        if (!current) slide.classList.remove('details-open');
      } else {
        slide.style.transform = motion;
        if (node.videoWrap) node.videoWrap.style.transform = '';
        slide.classList.remove('is-current', 'details-open');
      }
      if (node.media) {
        node.media.style.pointerEvents = 'auto';
        node.media.style.setProperty('--peek', veil.toFixed(3));
      }
      if (node.copy) node.copy.style.pointerEvents = ad < 0.45 ? 'auto' : 'none';
      const vid = node.vid;
      if (vid) {
        const nextBlur = blur > 0.3 ? 'blur(' + blur.toFixed(2) + 'px)' : 'none';
        if (node.blur !== nextBlur) {
          node.blur = nextBlur;
          vid.style.filter = nextBlur;
        }
      }
      if (vid && vid.getAttribute('src') && !node.off) {
        const should = open && ad < 0.45;
        if (should) {
          if (vid.paused) vid.play().catch(() => {});
        } else if (!vid.paused) {
          vid.pause();
        }
      }
    });
  };

  let snapAnim = 0;
  const snapTo = (index) => {
    const { n, total, stageTop } = metrics();
    if (n < 2) return;
    const clamped = Math.min(n - 1, Math.max(0, index));
    const step = total / (n - 1);
    const target = stageTop + clamped * step;
    const read = () => (panel ? panel.scrollTop : window.scrollY);
    const start = read();
    const dist = target - start;
    if (Math.abs(dist) < 2) return;
    locking = true;
    cancelAnimationFrame(snapAnim);
    const t0 = performance.now();
    const dur = 820;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const y = start + dist * eased;
      if (panel) panel.scrollTop = y;
      else window.scrollTo(0, y);
      update();
      if (p < 1) snapAnim = requestAnimationFrame(tick);
      else {
        locking = false;
        update();
      }
    };
    snapAnim = requestAnimationFrame(tick);
  };

  const snapToNearest = () => {
    if (locking) return;
    const rect = stage.getBoundingClientRect();
    const pinH = pin ? pin.offsetHeight : window.innerHeight;
    if (rect.top > 24 || rect.bottom < pinH - 24) return;
    const { n, pos } = metrics();
    if (n < 2) return;
    const nearest = Math.round(pos);
    if (Math.abs(pos - nearest) < 0.04) return;
    snapTo(nearest);
  };

  let ticking = false;
  const request = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  };

  const onScroll = () => {
    request();
    if (locking) return;
    clearTimeout(snapTimer);
    snapTimer = setTimeout(snapToNearest, 140);
  };

  (panel || window).addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', request);

  const pointIn = (el, x, y) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const mediaAt = (x, y) => {
    const ordered = nodes
      .map((node, i) => ({ node, i, z: Number(node.slide.style.zIndex) || 0 }))
      .sort((a, b) => b.z - a.z);
    for (let n = 0; n < ordered.length; n++) {
      const item = ordered[n];
      const el = item.node.media;
      if (!el || item.node.slide.style.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return item;
    }
    return null;
  };

  let startX = 0;
  let startY = 0;
  let startTarget = null;
  stage.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startTarget = e.target;
    clearTimeout(snapTimer);
    cancelAnimationFrame(snapAnim);
    locking = false;
  }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (window.innerWidth >= 768) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    const onBox = startTarget && startTarget.closest && startTarget.closest('.proj-desc-box');
    const open = onBox && onBox.closest('.details-open');
    if (open && Math.abs(dy) > Math.abs(dx)) return;
    if (!onBox) return;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  stage.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    const { pos } = metrics();
    const index = Math.round(pos);
    const current = slides()[index];
    const x = e.changedTouches[0].clientX;
    const y = e.changedTouches[0].clientY;
    const box = current && current.querySelector('.proj-desc-box');
    const onBox = (startTarget && startTarget.closest && startTarget.closest('.proj-desc-box')) || pointIn(box, x, y);
    if (window.innerWidth < 768 && Math.abs(dx) < 22 && Math.abs(dy) < 22 && !onBox) {
      const hit = mediaAt(x, y);
      if (hit) {
        if (e.cancelable) e.preventDefault();
        if (hit.i !== index) {
          slides().forEach((item) => item.classList.remove('details-open'));
          snapTo(hit.i);
          return;
        }
        if (hit.node.media) {
          hit.node.media.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
        }
        return;
      }
    }
    if (window.innerWidth < 768 && current && onBox) {
      if (current.classList.contains('details-open') && dy > 56 && Math.abs(dy) > Math.abs(dx)) {
        current.classList.remove('details-open');
        return;
      }
      if (!current.classList.contains('details-open') && dy < -56 && Math.abs(dy) > Math.abs(dx)) {
        current.classList.add('details-open');
        return;
      }
    }
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy)) return;
    slides().forEach((slide) => slide.classList.remove('details-open'));
    snapTo(index + (dx < 0 ? 1 : -1));
  }, { passive: false });

  stage.addEventListener('wheel', () => {
    cancelAnimationFrame(snapAnim);
    locking = false;
  }, { passive: true });

  track.addEventListener('click', (e) => {
    if (window.innerWidth < 768 && e.target.closest && e.target.closest('.proj-desc-box')) {
      if (e.target.closest('a')) return;
      const slide = e.target.closest('.project-slide');
      if (slide && slide.classList.contains('is-current')) slide.classList.toggle('details-open');
      return;
    }
    const media = e.target.closest ? e.target.closest('.slide-media') : null;
    if (!media) return;
    const slide = media.closest('.project-slide');
    const index = slides().indexOf(slide);
    if (index < 0) return;
    if (index === Math.round(metrics().pos)) return;
    e.preventDefault();
    e.stopPropagation();
    snapTo(index);
  });

  window.addEventListener('projects-enter', () => {
    update();
    const first = slides()[0];
    const vid = first && first.querySelector('video');
    if (!vid) return;
    vid.muted = true;
    const start = () => {
      if (!vid.getAttribute('src')) return;
      try { vid.currentTime = 0; } catch (_) {}
      vid.play().catch(() => {});
    };
    start();
    vid.addEventListener('canplay', start, { once: true });
  });

  update();
}


const TRAITS = {
  musica: ['Música', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.4V6.2l8.5-1.8v10.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.2" cy="17.4" r="2.1" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="15.7" cy="15" r="2.1" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'],
  texto: ['Texto', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M12 6v12M8.5 18h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
  subtitulos: ['Subtítulos', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 11.2h5.5M7 15h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'],
  animaciones: ['Animaciones', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="11" height="11" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 16v1.2A1.8 1.8 0 0 0 10.3 19h7.4a1.8 1.8 0 0 0 1.8-1.8V9.8A1.8 1.8 0 0 0 17.7 8H16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'],
  'efectos de sonido': ['Efectos de sonido', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.2v3.6h2.8L11 17.4V6.6L6.8 10.2H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 9.2a3.8 3.8 0 0 1 0 5.6M16.4 7a6.4 6.4 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>']
};

function traitsHtml(list) {
  if (!Array.isArray(list) || !list.length) return '';
  const alias = {
    audio: 'musica',
    animacion: 'animaciones',
    efectos: 'efectos de sonido',
    'efecto de sonido': 'efectos de sonido'
  };
  const seen = {};
  const items = [];
  list.forEach((name) => {
    const key = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const id = alias[key] || key;
    if (!TRAITS[id] || seen[id]) return;
    seen[id] = true;
    const pair = TRAITS[id];
    items.push('<span class="trait" title="' + pair[0] + '">' + pair[1] + '</span>');
  });
  if (!items.length) return '';
  return '<div class="proj-traits">' + items.join('') + '</div>';
}

function canalHtml(canal) {
  if (!canal || !canal.url) return '';
  const url = String(canal.url).trim();
  if (!url) return '';
  let name = String(canal.nombre || '').trim();
  if (!name) {
    const match = url.match(/@([^/?#]+)/);
    name = match ? '@' + decodeURIComponent(match[1]) : 'Ver canal';
  }
  const safeUrl = url.replace(/&/g, '&').replace(/"/g, '"').replace(/</g, '<');
  const safeName = name.replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>');
  return '<a class="canal-link" href="' + safeUrl + '" target="_blank" rel="noopener noreferrer">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6h4v4M10 14 18 6M8 7H6.5A1.5 1.5 0 0 0 5 8.5v9A1.5 1.5 0 0 0 6.5 19h9a1.5 1.5 0 0 0 1.5-1.5V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<span>' + safeName + '</span></a>';
}

async function initProjects() {
  const stage = document.getElementById('proyectos');
  const track = document.getElementById('projectsTrack');
  if (!stage || !track) return;

  let data = FALLBACK_PROJECTS;
  try {
    const r = await fetch('data/projects.json');
    if (r.ok) {
      const json = await r.json();
      const list = Array.isArray(json) ? json : (json && json.proyectos);
      if (Array.isArray(list) && list.length) data = list;
    }
  } catch (_) {}

  const steps = Math.max(data.length - 1, 1);
  stage.style.height = 'calc(' + (steps + 1) + ' * 100dvh)';

  track.innerHTML = data.map((p) => {
    const id = String(p.id).padStart(2, '0');
    const showVideo = p.mostrarVideo !== false;
    return (
      '<article class="project-slide" data-video="' + id + '">' +
        '<div class="slide-video"><div class="slide-media' + (showVideo ? '' : ' video-off') + '">' +
          '<span class="slot-number">' + id + '</span>' +
          '<video class="slide-vid" muted playsinline loop preload="auto"></video>' +
        '</div></div>' +
        '<div class="slide-copy">' +
          '<div class="slide-sheet">' +
          '<span class="proj-num">' + id + '</span>' +
          '<div class="proj-desc-box">' +
            '<span class="category">' + escapeHtml(p.categoria) + '</span>' +
            '<h3>' + escapeHtml(p.titulo) + '</h3>' +
            '<p>' + escapeHtml(p.descripcion) + '</p>' +
            canalHtml(p.canal) +
            traitsHtml(p.caracteristicas) +
          '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }).join('');

  track.querySelectorAll('.project-slide').forEach((slide) => {
    const id = slide.dataset.video;
    const media = slide.querySelector('.slide-media');
    const videoEl = slide.querySelector('video');
    const isFirst = slide === track.querySelector('.project-slide');
    const off = media.classList.contains('video-off');
    findVideo(id).then((src) => {
      if (!src || !videoEl) return;
      videoEl.src = src;
      videoEl.muted = true;
      const thumb = media.querySelector('.slot-thumb');
      if (thumb) thumb.remove();
      const num = media.querySelector('.slot-number');
      if (num) num.style.display = 'none';
      if (off) {
        videoEl.removeAttribute('src');
        videoEl.load();
        return;
      }
      if (isFirst && document.documentElement.classList.contains('entered')) {
        videoEl.play().catch(() => {});
      }
    });
    findThumbnail(id).then((thumb) => {
      if (off || !thumb || videoEl.getAttribute('src') || media.querySelector('.slot-thumb')) return;
      const img = document.createElement('img');
      img.className = 'slot-thumb';
      img.alt = '';
      img.src = thumb;
      media.appendChild(img);
      const num = media.querySelector('.slot-number');
      if (num) num.style.display = 'none';
    });
  });

  bindProjectScroller(stage, track);
}

initProjects();

const baSlider = document.getElementById('baSlider');
const baHandle = document.getElementById('baHandle');
const baAfter = document.querySelector('.ba-after');

if (baSlider && baHandle && baAfter) {
  let isDragging = false;
  const updateSlider = (clientX) => {
    const rect = baSlider.getBoundingClientRect();
    let x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = (x / rect.width) * 100;
    baHandle.style.left = percent + '%';
    baAfter.style.clipPath = 'inset(0 ' + (100 - percent) + '% 0 0)';
  };
  baHandle.addEventListener('mousedown', () => (isDragging = true));
  baHandle.addEventListener('touchstart', () => (isDragging = true), { passive: true });
  window.addEventListener('mouseup', () => (isDragging = false));
  window.addEventListener('touchend', () => (isDragging = false));
  window.addEventListener('mousemove', (e) => { if (isDragging) updateSlider(e.clientX); });
  window.addEventListener('touchmove', (e) => {
    if (isDragging && e.touches[0]) updateSlider(e.touches[0].clientX);
  }, { passive: true });
  baSlider.addEventListener('click', (e) => updateSlider(e.clientX));
}
