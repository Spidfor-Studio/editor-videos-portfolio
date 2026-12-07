(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.hero-ctas .btn-primary');
  var hero = document.getElementById('inicio');
  var sitio = document.getElementById('sitio');
  if (!btn || !hero || !sitio) return;

  root.classList.add('locked');
  if (history.scrollRestoration) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  sitio.scrollTop = 0;

  function blockScroll(e) {
    if (root.classList.contains('locked')) e.preventDefault();
  }
  window.addEventListener('wheel', blockScroll, { passive: false });
  window.addEventListener('touchmove', blockScroll, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (!root.classList.contains('locked')) return;
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].indexOf(e.key) !== -1) e.preventDefault();
  });

  function copyEls() {
    return hero.querySelectorAll('.hero-copy');
  }

  function resetCopy() {
    copyEls().forEach(function (el) {
      el.style.transition = 'none';
      el.style.transform = '';
      el.style.animation = '';
    });
    hero.style.zIndex = '';
    hero.classList.remove('bridge-lift');
    requestAnimationFrame(function () {
      copyEls().forEach(function (el) { el.style.transition = ''; });
    });
  }

  var heroBg = document.querySelector('.hero-bg');
  function playBg() {
    if (!heroBg) return;
    heroBg.muted = true;
    heroBg.defaultMuted = true;
    heroBg.setAttribute('muted', '');
    heroBg.playsInline = true;
    heroBg.preload = 'auto';
    if (heroBg.readyState < 2) return;
    var attempt = heroBg.play();
    if (attempt && attempt.catch) attempt.catch(function () {});
  }
  if (heroBg && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heroBg.removeAttribute('autoplay');
    heroBg.pause();
  } else {
    playBg();
    if (heroBg) {
      heroBg.addEventListener('loadeddata', playBg);
      heroBg.addEventListener('canplay', playBg);
    }
  }

  function cleanUrl() {
    return location.pathname + location.search;
  }

  function pushSite(id) {
    id = id || 'proyectos';
    var s = history.state || { i: 0 };
    if (s.screen === 'site' && s.section === id && !s.lightbox) return;
    history.pushState({ screen: 'site', section: id, i: (s.i || 0) + 1 }, '', cleanUrl() + '#' + id);
  }

  function tellDock(id) {
    window.dispatchEvent(new CustomEvent('section-change', { detail: id || 'inicio' }));
  }

  var bridgeToken = 0;
  var bridgeTimers = [];

  function clearBridgeTimers() {
    bridgeTimers.forEach(function (id) { clearTimeout(id); });
    bridgeTimers = [];
  }

  function cancelBridge() {
    bridgeToken += 1;
    clearBridgeTimers();
    var ghosts = document.querySelectorAll('.bridge-ghost');
    for (var i = 0; i < ghosts.length; i++) {
      if (ghosts[i].parentNode) ghosts[i].parentNode.removeChild(ghosts[i]);
    }
    document.body.classList.remove('bridging');
    root.classList.remove('opening', 'move-in');
    resetCopy();
    if (btn) btn.style.visibility = '';
    if (hero) hero.style.zIndex = '';
    var liveTitle = sitio.querySelector('.projects-head h2');
    var liveHint = sitio.querySelector('.projects-hint');
    if (liveTitle) {
      liveTitle.classList.remove('assembling', 'assemble');
      liveTitle.style.transition = '';
      liveTitle.style.opacity = '';
    }
    if (liveHint) liveHint.classList.remove('assembling', 'assemble');
  }

  function showHero() {
    if (!root.classList.contains('entered') && !root.classList.contains('opening') && !document.body.classList.contains('bridging')) return;
    cancelBridge();
    resetCopy();
    document.body.classList.remove('bridging');
    root.classList.remove('entered', 'opening', 'move-in');
    root.classList.add('locked');
    sitio.scrollTop = 0;
    window.scrollTo(0, 0);
    tellDock('inicio');
    var video = document.querySelector('.hero-bg');
    if (video && video.getAttribute('src')) video.play().catch(function () {});
  }

  function openProjects(thenId, fromPop) {
    thenId = thenId || 'proyectos';
    var animating = document.body.classList.contains('bridging') || root.classList.contains('opening');
    if (animating && thenId === 'proyectos' && !fromPop) {
      tellDock('proyectos');
      return;
    }
    if (animating) cancelBridge();
    tellDock(thenId);
    if (!fromPop) pushSite(thenId);

    if (root.classList.contains('entered')) {
      if (thenId) {
        var el = document.getElementById(thenId);
        if (el) {
          var top = el.offsetTop;
          var next = el.nextElementSibling;
          var bottom = next ? next.offsetTop : sitio.scrollHeight;
          var y = sitio.scrollTop;
          var inside = y >= top - 4 && y < bottom - 4;
          if (!(fromPop && inside)) sitio.scrollTo({ top: top, behavior: fromPop ? 'auto' : 'smooth' });
        }
      }
      return;
    }

    if (thenId !== 'proyectos') {
      resetCopy();
      document.body.classList.remove('bridging');
      root.classList.remove('locked', 'opening', 'move-in');
      root.classList.add('entered');
      hero.style.zIndex = '';
      btn.style.visibility = '';
      var destNow = document.getElementById(thenId);
      if (destNow) sitio.scrollTop = destNow.offsetTop;
      window.dispatchEvent(new Event('projects-enter'));
      tellDock(thenId);
      return;
    }

    var title = sitio.querySelector('.projects-head h2');
    var hint = sitio.querySelector('.projects-hint');
    var from = btn.getBoundingClientRect();

    document.body.classList.add('bridging');
    root.classList.add('opening');
    hero.style.zIndex = '120';
    sitio.scrollTop = 0;

    copyEls().forEach(function (el) {
      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.transform = 'translateY(0px)';
    });
    void hero.offsetWidth;

    if (hint) hint.classList.add('assembling');
    if (title) {
      title.classList.add('assembling');
      title.style.transition = 'none';
      title.style.opacity = '0';
    }

    var to = title.getBoundingClientRect();
    var ghost = btn.cloneNode(true);
    ghost.className = 'btn btn-primary bridge-ghost';
    ghost.style.transition = 'none';
    ghost.style.left = from.left + 'px';
    ghost.style.top = from.top + 'px';
    ghost.style.width = from.width + 'px';
    ghost.style.height = from.height + 'px';
    ghost.style.opacity = '1';
    document.body.appendChild(ghost);
    btn.style.visibility = 'hidden';
    void ghost.offsetWidth;

    var move = '1.7s cubic-bezier(.77,0,.18,1)';
    var token = bridgeToken;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
      if (token !== bridgeToken) return;
      root.classList.add('move-in');
      copyEls().forEach(function (el) {
        el.style.transition = 'transform ' + move;
        el.style.transform = 'translateY(-120vh)';
      });
      ghost.style.transition = 'left ' + move + ', top ' + move + ', width ' + move + ', height ' + move + ', border-radius ' + move + ', background ' + move + ', color ' + move + ', font-size ' + move + ', padding ' + move + ', box-shadow ' + move + ', letter-spacing ' + move;
      ghost.style.left = to.left + 'px';
      ghost.style.top = to.top + 'px';
      ghost.style.width = Math.max(to.width, 160) + 'px';
      ghost.style.height = to.height + 'px';
      ghost.style.borderRadius = '0px';
      ghost.style.background = 'transparent';
      ghost.style.color = '#f3f1ec';
      ghost.style.boxShadow = 'none';
      ghost.style.padding = '0px';
      var titleStyle = getComputedStyle(title);
      ghost.style.fontSize = titleStyle.fontSize;
      ghost.style.fontFamily = titleStyle.fontFamily;
      ghost.style.fontWeight = titleStyle.fontWeight;
      ghost.style.letterSpacing = titleStyle.letterSpacing;
      ghost.style.justifyContent = 'flex-start';
      ghost.style.textAlign = 'left';
      });
    });

    bridgeTimers.push(setTimeout(function () {
      if (token !== bridgeToken) return;
      if (title) {
        title.classList.remove('assembling', 'assemble');
        title.style.transition = 'none';
        title.style.opacity = '1';
      }
      if (hint) {
        hint.classList.remove('assembling');
        hint.classList.add('assemble');
      }
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
      root.classList.add('entered');
      root.classList.remove('locked');
      window.dispatchEvent(new Event('projects-enter'));
      if (thenId && thenId !== 'proyectos') {
        var dest = document.getElementById(thenId);
        if (dest) sitio.scrollTop = dest.offsetTop;
      }
      tellDock(thenId);
    }, 1700));

    bridgeTimers.push(setTimeout(function () {
      if (token !== bridgeToken) return;
      document.body.classList.remove('bridging');
      root.classList.remove('move-in');
      resetCopy();
      btn.style.visibility = '';
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
      if (hint) hint.classList.remove('assembling', 'assemble');
      if (title) title.classList.remove('assembling', 'assemble');
    }, 2300));
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href === '#inicio') {
      e.preventDefault();
      if (root.classList.contains('entered') || root.classList.contains('opening') || document.body.classList.contains('bridging')) showHero();
      else tellDock('inicio');
      if (!history.state || history.state.screen !== 'hero') {
        history.pushState({ screen: 'hero', i: ((history.state && history.state.i) || 0) + 1 }, '', cleanUrl());
      }
      return;
    }
    if (href.charAt(0) !== '#') return;
    e.preventDefault();
    openProjects(href.slice(1));
  });

  window.addEventListener('popstate', function (e) {
    var s = e.state || { screen: 'hero' };
    if (s.lightbox) return;
    if (s.screen === 'site') openProjects(s.section || 'proyectos', true);
    else showHero();
  });

  var start = (location.hash || '').replace(/^#/, '');
  if (start && start !== 'inicio') {
    history.replaceState({ screen: 'site', section: start, i: 0 }, '', cleanUrl() + '#' + start);
    openProjects(start, true);
  } else {
    history.replaceState({ screen: 'hero', i: 0 }, '', cleanUrl());
  }
})();
