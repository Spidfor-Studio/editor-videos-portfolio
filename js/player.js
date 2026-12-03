(function () {
  var style = document.createElement('style');
  style.textContent = [
    '#proyectos .slide-media{cursor:pointer}',
    '.video-lightbox{position:fixed;inset:0;z-index:400;background:transparent}',
    '.video-lightbox[hidden]{display:none}',
    '.video-vignette{position:fixed;z-index:0;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle,rgba(0,0,0,.94) 0%,rgba(0,0,0,.9) 12%,rgba(0,0,0,.7) 22%,rgba(0,0,0,.4) 34%,rgba(0,0,0,.14) 46%,transparent 60%)}',
    '.video-lightbox-frame{position:fixed;z-index:1;margin:0;border-radius:16px;overflow:visible;background:transparent;box-shadow:0 24px 70px rgba(0,0,0,.28)}',
    '.lb-stack{position:absolute;inset:0}',
    '.lb-card{position:absolute;inset:0;border-radius:16px;overflow:hidden;background:#000;box-shadow:0 16px 40px rgba(0,0,0,.4);transition:transform .5s cubic-bezier(.22,1,.36,1)}',
    '.lb-card video{width:100%;height:100%;object-fit:cover;background:#000;display:block}',
    '.lb-card:not(.is-front)::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.16);pointer-events:none}',
    '.video-lightbox-frame.blank{background:#000}',
    '.video-lightbox-frame.blank .video-lightbox-player{display:none}',
    '.video-lightbox-player{width:100%;height:100%;object-fit:cover;background:transparent;display:block}',
    '.video-lightbox-frame::after{content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;padding:1px;background:linear-gradient(155deg,rgba(255,255,255,.75),rgba(255,255,255,.1) 36%,rgba(255,255,255,.04) 64%,rgba(255,255,255,.4));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;pointer-events:none}',
    '.video-lightbox-close{position:absolute;z-index:2;top:1rem;right:1rem;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:1.7rem;line-height:1;cursor:pointer}',
    '.video-lightbox-close:hover{background:rgba(255,255,255,.22)}',
    'html.lightbox-open,html.lightbox-open body{overflow:hidden}'
  ].join('');
  document.head.appendChild(style);

  var overlay = document.createElement('div');
  overlay.className = 'video-lightbox';
  overlay.hidden = true;
  overlay.innerHTML = '<div class="video-vignette" aria-hidden="true"></div><button type="button" class="video-lightbox-close" aria-label="Cerrar">\u00d7</button><div class="video-lightbox-frame"><div class="lb-stack"><div class="lb-card is-front"><video class="video-lightbox-player" controls playsinline autoplay loop></video></div></div></div>';
  document.body.appendChild(overlay);

  var player = overlay.querySelector('video');
  var frame = overlay.querySelector('.video-lightbox-frame');
  var stack = overlay.querySelector('.lb-stack');
  var vignette = overlay.querySelector('.video-vignette');
  var closeBtn = overlay.querySelector('button');
  var sourceVid = null;
  var origin = null;
  var closing = false;
  var openToken = 0;
  var activeCard = 0;
  var move = '.55s cubic-bezier(.22,1,.36,1)';

  function finalBox() {
    var h = Math.min(window.innerHeight * 0.92, window.innerWidth * 0.92 * 16 / 9);
    var w = h * 9 / 16;
    return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h };
  }

  function setBox(box, animate, expanded) {
    frame.style.transition = animate ? 'left ' + move + ', top ' + move + ', width ' + move + ', height ' + move : 'none';
    frame.style.left = box.left + 'px';
    frame.style.top = box.top + 'px';
    frame.style.width = box.width + 'px';
    frame.style.height = box.height + 'px';
    vignette.style.transition = animate ? 'left ' + move + ', top ' + move + ', width ' + move + ', height ' + move + ', transform ' + move + ', opacity ' + move : 'none';
    var reach = Math.max(window.innerWidth, window.innerHeight) * 2.4;
    vignette.style.width = reach + 'px';
    vignette.style.height = reach + 'px';
    vignette.style.left = (box.left + box.width / 2) + 'px';
    vignette.style.top = (box.top + box.height / 2) + 'px';
    vignette.style.transform = 'translate(-50%, -50%) scale(' + (expanded ? '1' : '.18') + ')';
    vignette.style.opacity = expanded ? '1' : '0';
  }

  function playNow(video, withSound) {
    if (!video) return;
    video.muted = !withSound;
    if (withSound) video.volume = 1;
    var pending = video.play();
    if (pending && pending.catch) pending.catch(function () {
      if (!withSound) return;
      video.muted = true;
      var retry = video.play();
      if (retry && retry.then) {
        retry.then(function () { video.muted = false; }).catch(function () {});
      }
    });
  }

  function cards() {
    return [].slice.call(stack.querySelectorAll('.lb-card'));
  }

  function layoutCards() {
    cards().forEach(function (card, i) {
      var d = i - activeCard;
      var vid = card.querySelector('video');
      var front = d === 0;
      card.classList.toggle('is-front', front);
      if (vid) vid.controls = front;
      if (front) {
        card.style.zIndex = '30';
        card.style.transform = 'translateY(0) scale(1)';
        card.style.opacity = '1';
        card.style.pointerEvents = 'auto';
      } else if (d > 0 && d <= 3) {
        var peek = 42 + (d - 1) * 20;
        card.style.zIndex = String(20 - d);
        card.style.transform = 'translateY(' + (-peek) + 'px) scale(' + (1 - 0.035 * d) + ')';
        card.style.opacity = '1';
        card.style.pointerEvents = 'auto';
      } else if (d === -1) {
        card.style.zIndex = '19';
        card.style.transform = 'translateY(36px) scale(.965)';
        card.style.opacity = '1';
        card.style.pointerEvents = 'auto';
      } else {
        card.style.zIndex = '0';
        card.style.opacity = '0';
        card.style.pointerEvents = 'none';
        card.style.transform = 'translateY(' + (d > 0 ? '-70px' : '70px') + ') scale(.9)';
      }
    });
  }

  function focusCard(index) {
    var list = cards();
    if (!list.length) return;
    activeCard = Math.max(0, Math.min(index, list.length - 1));
    list.forEach(function (card, i) {
      var vid = card.querySelector('video');
      if (!vid) return;
      if (i === activeCard) {
        vid.muted = false;
        vid.volume = 1;
        playNow(vid, true);
      } else {
        vid.pause();
      }
    });
    layoutCards();
  }

  function clearExtraCards() {
    var list = cards();
    for (var i = list.length - 1; i > 0; i--) {
      var vid = list[i].querySelector('video');
      if (vid) {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      }
      if (list[i].parentNode) list[i].parentNode.removeChild(list[i]);
    }
    activeCard = 0;
    layoutCards();
  }

  function loadExtras(id, token) {
    var finder = window.findProjectVideo;
    if (!finder || !id) return;
    var n = 1;
    function next() {
      if (token !== openToken || overlay.hidden) return;
      if (n > 8) return;
      finder(id + '.' + n).then(function (src) {
        if (token !== openToken || overlay.hidden) return;
        if (!src) return;
        var card = document.createElement('div');
        card.className = 'lb-card';
        var vid = document.createElement('video');
        vid.playsInline = true;
        vid.loop = true;
        vid.muted = true;
        vid.preload = 'metadata';
        vid.src = src;
        card.appendChild(vid);
        stack.appendChild(card);
        layoutCards();
        n += 1;
        next();
      }).catch(function () {});
    }
    next();
  }

  function finishClose(fromPop) {
    var back = sourceVid;
    var media = origin && origin.media;
    sourceVid = null;
    origin = null;
    openToken += 1;
    cards().forEach(function (card) {
      var vid = card.querySelector('video');
      if (vid) vid.pause();
    });
    clearExtraCards();
    player.pause();
    player.removeAttribute('src');
    player.load();
    frame.classList.remove('blank');
    overlay.hidden = true;
    document.documentElement.classList.remove('lightbox-open');
    if (media) media.style.visibility = '';
    if (back && back.getAttribute('src') && !(back.closest && back.closest('.video-off'))) {
      back.muted = true;
      playNow(back, false);
    }
    if (!fromPop && history.state && history.state.lightbox) {
      var panel = document.getElementById('sitio');
      var saved = panel ? panel.scrollTop : 0;
      history.back();
      var restore = function () { if (panel) panel.scrollTop = saved; };
      restore();
      requestAnimationFrame(restore);
      setTimeout(restore, 40);
    }
    closing = false;
  }

  function closeLightbox(fromPop) {
    if (overlay.hidden || closing) return;
    closing = true;
    cards().forEach(function (card) {
      var vid = card.querySelector('video');
      if (vid) vid.pause();
    });
    if (!origin) {
      finishClose(fromPop);
      return;
    }
    setBox(origin, true, false);
    setTimeout(function () { finishClose(fromPop); }, 540);
  }

  function openLightbox(src, fromVid, blankMedia) {
    var media = blankMedia || (fromVid && fromVid.closest ? fromVid.closest('.slide-media') : null);
    var blank = !!blankMedia;
    openToken += 1;
    var token = openToken;
    clearExtraCards();
    sourceVid = blank ? null : (fromVid || null);
    var rect = media ? media.getBoundingClientRect() : null;
    origin = rect
      ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height, media: media }
      : null;
    if (sourceVid) sourceVid.pause();
    if (media) media.style.visibility = 'hidden';
    frame.classList.toggle('blank', blank);
    if (blank) {
      player.pause();
      player.removeAttribute('src');
    } else {
      player.loop = true;
      player.muted = false;
      player.volume = 1;
      if (player.getAttribute('src') !== src) player.src = src;
      try { player.currentTime = 0; } catch (err) {}
    }
    overlay.hidden = false;
    document.documentElement.classList.add('lightbox-open');
    setBox(origin || finalBox(), false, false);
    void frame.offsetWidth;
    requestAnimationFrame(function () { setBox(finalBox(), true, true); });
    var prev = history.state || { screen: 'site', section: 'proyectos', i: 0 };
    if (!prev.lightbox) {
      history.pushState({
        screen: prev.screen || 'site',
        section: prev.section || 'proyectos',
        i: (prev.i || 0) + 1,
        lightbox: true
      }, '', location.href);
    }
    if (blank) return;
    playNow(player, true);
    player.addEventListener('canplay', function once() {
      if (!overlay.hidden && !frame.classList.contains('blank')) playNow(player, true);
    }, { once: true });
    var slide = media && media.closest ? media.closest('.project-slide') : null;
    var id = slide && slide.dataset.video;
    if (id) loadExtras(id, token);
  }

  stack.addEventListener('click', function (e) {
    var card = e.target.closest ? e.target.closest('.lb-card') : null;
    if (!card || card.classList.contains('is-front')) return;
    e.preventDefault();
    e.stopPropagation();
    var index = cards().indexOf(card);
    if (index >= 0) focusCard(index);
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.video-lightbox-close')) return;
    var media = e.target.closest ? e.target.closest('#proyectos .slide-media') : null;
    if (!media) return;
    var vid = media.querySelector('video');
    if (media.classList.contains('video-off')) {
      e.preventDefault();
      e.stopPropagation();
      openLightbox(null, null, media);
      return;
    }
    var src = vid && (vid.currentSrc || vid.getAttribute('src'));
    if (!src) return;
    e.preventDefault();
    e.stopPropagation();
    openLightbox(src, vid);
  });

  document.addEventListener('play', function (e) {
    var node = e.target;
    if (!document.documentElement.classList.contains('lightbox-open')) return;
    if (node && node.classList && node.classList.contains('slide-vid')) node.pause();
  }, true);

  closeBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    closeLightbox(false);
  });

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeLightbox(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.hidden) closeLightbox(false);
  });

  window.addEventListener('popstate', function () {
    if (!overlay.hidden) closeLightbox(true);
  });
})();
