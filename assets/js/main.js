/* ==========================================================================
   Anna’nya — portfolio interactions
   - Menu overlay
   - GSAP ScrollTrigger desktop journey (Option A): one vertical scroll drives
     hero -> themes (pan right) -> bio (down) -> collaboration -> contact
   - Theme card modal with printed-card hover + FLIP-style slide animation
   - Flow fallback for mobile, reduced motion and no-JS
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pinQuery = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ------------------------------------------------------------------------
     Elements
     ------------------------------------------------------------------------ */
  var header = document.getElementById('siteHeader');
  var menuToggle = document.getElementById('menuToggle');
  var menuClose = document.getElementById('menuClose');
  var menuOverlay = document.getElementById('menuOverlay');
  var contactPanel = document.getElementById('contact');

  var journey = document.getElementById('journey');
  var stage = document.getElementById('stage');
  var camera = document.getElementById('camera');
  var rowTwo = document.getElementById('rowTwo');
  var themesPanel = document.getElementById('themes');

  var themeEls = Array.prototype.slice.call(document.querySelectorAll('.theme'));
  var themes = themeEls.map(function (el) {
    var frontImg = el.querySelector('.card-front img');
    var backImg = el.querySelector('.card-back img');
    return {
      el: el,
      btn: el.querySelector('.card-stack'),
      theme: el.dataset.theme,
      title: el.dataset.title,
      front: frontImg.getAttribute('src'),
      back: backImg.getAttribute('src'),
      alt: frontImg.getAttribute('alt') || el.dataset.title,
      frontRatio: parseFloat(el.dataset.frontRatio),
      backRatio: parseFloat(el.dataset.backRatio),
      offsetX: parseFloat(el.dataset.offsetX),
      offsetY: parseFloat(el.dataset.offsetY),
      backScale: parseFloat(el.dataset.backScale)
    };
  });

  var modal = document.getElementById('cardModal');
  var modalBackdrop = modal.querySelector('.modal-backdrop');
  var modalStack = document.getElementById('modalStack');
  var modalFrontImg = document.getElementById('modalFrontImg');
  var modalBackImg = document.getElementById('modalBackImg');
  var modalTitle = document.getElementById('modalTitle');
  var modalClose = document.getElementById('modalClose');
  var modalPrev = document.getElementById('modalPrev');
  var modalNext = document.getElementById('modalNext');

  var NAV_NAMES = ['home', 'themes', 'about', 'collaboration', 'contact'];

  /* ------------------------------------------------------------------------
     Header theme (light wordmark on dark sections, dark wordmark on contact)
     ------------------------------------------------------------------------ */
  var menuOpen = false;
  var modalOpen = false;

  function updateHeaderTheme() {
    if (!header || !contactPanel) return;
    if (menuOpen) {
      header.classList.remove('is-dark');
      return;
    }
    var rect = contactPanel.getBoundingClientRect();
    var hx = window.innerWidth < 600 ? 52 : 88;
    var hy = 34;
    var overContact =
      rect.left <= hx && rect.right >= hx && rect.top <= hy && rect.bottom >= hy;
    header.classList.toggle('is-dark', overContact);
  }

  function headerLoop() {
    updateHeaderTheme();
    if (pin.active && pin.st) {
      docEl.classList.toggle('journey-started', pin.st.progress > 0.012);
    } else if (docEl.classList.contains('journey-started')) {
      docEl.classList.remove('journey-started');
    }
    window.requestAnimationFrame(headerLoop);
  }
  window.requestAnimationFrame(headerLoop);

  /* ------------------------------------------------------------------------
     Menu
     ------------------------------------------------------------------------ */
  var lastMenuFocus = null;

  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;
    lastMenuFocus = document.activeElement;
    docEl.classList.add('menu-open', 'no-scroll');
    menuOverlay.inert = false;
    menuOverlay.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close menu');
    updateHeaderTheme();
    window.setTimeout(function () {
      var first = menuOverlay.querySelector('a, button');
      if (first && menuOpen) first.focus({ preventScroll: true });
    }, 70);
  }

  function closeMenu(restoreFocus) {
    if (!menuOpen) return;
    menuOpen = false;
    docEl.classList.remove('menu-open');
    if (!modalOpen) docEl.classList.remove('no-scroll');
    menuOverlay.inert = true;
    menuOverlay.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
    if (restoreFocus !== false && lastMenuFocus && lastMenuFocus.focus) {
      lastMenuFocus.focus({ preventScroll: true });
    }
  }

  if (menuOverlay) menuOverlay.inert = true;

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      if (menuOpen) closeMenu();
      else openMenu();
    });
  }
  if (menuClose) {
    menuClose.addEventListener('click', function () {
      closeMenu();
    });
  }
  if (menuOverlay) {
    menuOverlay.addEventListener('click', function (e) {
      if (e.target === menuOverlay) closeMenu();
    });
  }

  /* ------------------------------------------------------------------------
     Focus trap helper
     ------------------------------------------------------------------------ */
  function trapFocus(e, container) {
    var focusables = Array.prototype.slice
      .call(
        container.querySelectorAll(
          'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (el) {
        return el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length;
      });
    if (!focusables.length) {
      e.preventDefault();
      return;
    }
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    var active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !container.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || !container.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ------------------------------------------------------------------------
     Pin state / scroll navigation
     ------------------------------------------------------------------------ */
  var pin = {
    active: false,
    st: null,
    tl: null,
    targets: {},
    total: 1,
    X1: 0,
    heroHold: 0,
    vw: 0,
    vh: 0
  };
  var scrollTween = null;

  function killScrollTween() {
    if (scrollTween) {
      scrollTween.kill();
      scrollTween = null;
    }
  }

  function tweenScroll(from, to, duration) {
    killScrollTween();
    if (!hasGsap || reduceQuery.matches) {
      window.scrollTo(0, to);
      return;
    }
    var proxy = { y: from };
    scrollTween = gsap.to(proxy, {
      y: to,
      duration: duration,
      ease: 'power2.inOut',
      onUpdate: function () {
        window.scrollTo(0, proxy.y);
      },
      onComplete: function () {
        scrollTween = null;
      }
    });
  }

  function goTo(name, instant) {
    if (NAV_NAMES.indexOf(name) === -1) return;
    if (menuOpen) closeMenu(false);
    var instantMode = !!instant || reduceQuery.matches;

    if (!pin.active) {
      if (name === 'home') {
        if (instantMode || !hasGsap) window.scrollTo(0, 0);
        else tweenScroll(window.scrollY, 0, 1.1);
        return;
      }
      var el = document.getElementById(name);
      if (!el) return;
      var top = el.getBoundingClientRect().top + window.pageYOffset;
      if (instantMode || !hasGsap) window.scrollTo(0, top);
      else tweenScroll(window.scrollY, top, 1.1);
      return;
    }

    var time = pin.targets[name];
    if (time == null) return;
    var max = pin.st.end - pin.st.start;
    var targetY = pin.st.start + (time / pin.total) * max;
    if (instantMode) {
      window.scrollTo(0, targetY);
    } else {
      tweenScroll(window.scrollY, targetY, name === 'home' ? 1.1 : 1.35);
    }
  }

  function handleNavClick(e) {
    e.preventDefault();
    var name = e.currentTarget.dataset.nav;
    var wasMenuOpen = menuOpen;
    if (wasMenuOpen) closeMenu(false);
    try {
      history.replaceState(null, '', '#' + name);
    } catch (err) {
      /* ignore (file:// etc.) */
    }
    if (wasMenuOpen) {
      window.setTimeout(function () {
        goTo(name);
      }, 260);
    } else {
      goTo(name);
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
    a.addEventListener('click', handleNavClick);
  });

  /* ------------------------------------------------------------------------
     Modal
     ------------------------------------------------------------------------ */
  var modalIndex = 0;
  var modalAnimating = false;
  var modalTrigger = null;
  var lastModalFocus = null;
  var modalUI = null;
  if (modalClose && modalPrev && modalNext && modalTitle) {
    modalUI = [modalClose, modalPrev, modalNext, modalTitle];
  }

  function modalDurations() {
    var reduced = reduceQuery.matches;
    return {
      open: reduced ? 0.01 : 0.68,
      close: reduced ? 0.01 : 0.56,
      switch: reduced ? 0.01 : 0.36,
      ui: reduced ? 0.01 : 0.35
    };
  }

  function setModalTheme(index) {
    var t = themes[index];
    modalIndex = index;
    modalStack.dataset.theme = t.theme;
    modalFrontImg.src = t.front;
    modalFrontImg.alt = t.alt;
    modalBackImg.src = t.back;
    modalBackImg.alt = '';
    modalTitle.textContent = t.title;

    var vw = window.innerWidth;
    var vh = window.innerHeight;

    function dimsFor(W) {
      var H = W / t.frontRatio;
      var backW = W * t.backScale;
      var backH = backW / t.backRatio;
      var topOver = H * t.offsetY;
      var bottomExtent = Math.max(H, backH - topOver);
      var visH = topOver + bottomExtent;
      var visW = Math.max(W, t.offsetX * W + backW);
      return { W: W, H: H, topOver: topOver, visW: visW, visH: visH };
    }

    var maxW = vw * (vw < 640 ? 0.72 : 0.84);
    var maxH = vh * (vh < 600 ? 0.62 : 0.72);
    var trial = dimsFor(1000);
    var factor = Math.min(1, maxW / trial.visW, maxH / trial.visH);
    var W = Math.max(120, 1000 * factor);
    var d = dimsFor(W);
    var left = (vw - d.visW) / 2;
    var top = (vh * 0.86 - d.visH) / 2 + d.topOver;
    if (top < 12) top = 12;

    modalStack.style.width = d.W + 'px';
    modalStack.style.height = d.H + 'px';
    modalStack.style.left = left + 'px';
    modalStack.style.top = top + 'px';
    modalStack._target = { left: left, top: top, width: d.W, height: d.H };
  }

  function measureCardFront(btn) {
    var frontEl = btn.querySelector('.card-front');
    var rect = frontEl.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var w = frontEl.offsetWidth || rect.width;
    var h = frontEl.offsetHeight || rect.height;
    return { left: cx - w / 2, top: cy - h / 2, width: w, height: h };
  }

  function openModal(index, trigger) {
    if (modalOpen) return;
    modalOpen = true;
    modalTrigger = trigger || themes[index].btn;
    lastModalFocus = document.activeElement;

    setModalTheme(index);
    modal.hidden = false;
    docEl.classList.add('no-scroll');

    var d = modalDurations();
    var target = modalStack._target;
    var src = measureCardFront(modalTrigger);
    var scale = src.width / target.width;
    var dx = src.left - target.left;
    var dy = src.top - target.top;

    gsap.set(modalStack, {
      x: dx,
      y: dy,
      scale: scale,
      transformOrigin: '0 0',
      force3D: true
    });
    gsap.set(modalUI, { opacity: 0 });
    gsap.set(modalBackdrop, { opacity: 0 });

    modalAnimating = true;
    gsap.to(modalStack, {
      x: 0,
      y: 0,
      scale: 1,
      duration: d.open,
      ease: 'power3.inOut',
      onComplete: function () {
        modalAnimating = false;
      }
    });
    gsap.to(modalBackdrop, { opacity: 1, duration: Math.max(0.01, d.open * 0.7), ease: 'power1.out' });
    gsap.to(modalUI, {
      opacity: 1,
      duration: d.ui,
      delay: Math.max(0, d.open * 0.5),
      ease: 'power1.out'
    });

    window.setTimeout(
      function () {
        if (modalOpen && modalClose) modalClose.focus({ preventScroll: true });
      },
      reduceQuery.matches ? 0 : 160
    );
  }

  function finishClose() {
    modalAnimating = false;
    modalOpen = false;
    modal.hidden = true;
    modalTrigger = null;
    gsap.set(modalStack, { clearProps: 'transform,opacity' });
    gsap.set(modalUI, { clearProps: 'opacity,transform' });
    gsap.set(modalBackdrop, { clearProps: 'opacity' });
    if (!menuOpen) docEl.classList.remove('no-scroll');
    if (lastModalFocus && lastModalFocus.focus) {
      lastModalFocus.focus({ preventScroll: true });
    }
  }

  function closeModal() {
    if (!modalOpen) return;
    if (hasGsap) {
      gsap.killTweensOf([modalStack, modalUI, modalBackdrop]);
    }
    var d = modalDurations();
    var target = modalStack._target;
    var src = measureCardFront(modalTrigger || themes[modalIndex].btn);
    var offscreen =
      src.left > window.innerWidth ||
      src.top > window.innerHeight ||
      src.left + src.width < 0 ||
      src.top + src.height < 0;

    modalAnimating = true;
    var tlClose = gsap.timeline({ onComplete: finishClose });
    tlClose.to(modalUI, { opacity: 0, duration: Math.max(0.01, d.close * 0.3) }, 0);
    tlClose.to(modalBackdrop, { opacity: 0, duration: Math.max(0.01, d.close * 0.8) }, 0);
    if (!offscreen) {
      tlClose.to(
        modalStack,
        {
          x: src.left - target.left,
          y: src.top - target.top,
          scale: src.width / target.width,
          duration: d.close,
          ease: 'power3.inOut'
        },
        0
      );
    } else {
      tlClose.to(modalStack, { scale: 0.92, opacity: 0, duration: d.close, ease: 'power2.in' }, 0);
    }
  }

  function switchModal(dir) {
    if (!modalOpen) return;
    if (hasGsap) {
      gsap.killTweensOf([modalStack, modalUI, modalTitle]);
    }
    var idx = (modalIndex + dir + themes.length) % themes.length;
    modalTrigger = themes[idx].btn;
    setModalTheme(idx);

    var d = modalDurations();
    modalAnimating = true;
    gsap.fromTo(
      modalStack,
      { scale: 0.94, opacity: 0, transformOrigin: '0 0' },
      {
        scale: 1,
        opacity: 1,
        transformOrigin: '0 0',
        duration: d.switch,
        ease: 'power2.out',
        onComplete: function () {
          modalAnimating = false;
        }
      }
    );
    gsap.fromTo(modalTitle, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: d.switch, ease: 'power2.out' });
  }

  themes.forEach(function (t, i) {
    t.btn.addEventListener('click', function () {
      openModal(i, t.btn);
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }
  if (modalPrev) {
    modalPrev.addEventListener('click', function () {
      switchModal(-1);
    });
  }
  if (modalNext) {
    modalNext.addEventListener('click', function () {
      switchModal(1);
    });
  }
  Array.prototype.forEach.call(modal.querySelectorAll('[data-modal-close]'), function (el) {
    el.addEventListener('click', closeModal);
  });
  modal.addEventListener('wheel', function (e) {
    e.preventDefault();
  }, { passive: false });
  modal.addEventListener('touchmove', function (e) {
    e.preventDefault();
  }, { passive: false });

  /* ------------------------------------------------------------------------
     Keyboard handling
     ------------------------------------------------------------------------ */
  document.addEventListener('keydown', function (e) {
    if (modalOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (!e.repeat) switchModal(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) switchModal(1);
      } else if (e.key === 'Tab') {
        trapFocus(e, modal);
      } else if (
        e.key === ' ' ||
        e.key === 'PageDown' ||
        e.key === 'PageUp' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'Home' ||
        e.key === 'End'
      ) {
        e.preventDefault();
      }
      return;
    }
    if (menuOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
      } else if (e.key === 'Tab') {
        trapFocus(e, menuOverlay);
      }
    }
  });

  /* ------------------------------------------------------------------------
     Pinned desktop journey
     ------------------------------------------------------------------------ */
  function teardownPin() {
    killScrollTween();
    if (pin.st) {
      pin.st.kill(true);
      pin.st = null;
    }
    if (pin.tl) {
      pin.tl.kill();
      pin.tl = null;
    }
    if (hasGsap) {
      gsap.set(camera, { clearProps: 'transform' });
      gsap.set(modalStack, { clearProps: 'transform,opacity' });
    }
    rowTwo.style.left = '';
    docEl.classList.remove('has-pin');
    pin.active = false;
    pin.targets = {};
  }

  function setupPin() {
    if (!hasGsap) return;
    docEl.classList.add('has-pin');
    gsap.set(camera, { x: 0, y: 0 });
    rowTwo.style.left = '0px';

    // Force layout so measurements are fresh.
    void themesPanel.offsetWidth;

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var X1 = themesPanel.offsetWidth;
    rowTwo.style.left = X1 + 'px';

    // Camera position that centres the first theme block.
    var firstRect = themeEls[0].getBoundingClientRect();
    var firstCentre = firstRect.left + firstRect.width / 2;
    var themesCamX = Math.min(Math.max(firstCentre - vw / 2, 0), X1);

    var heroHold = vh * 0.45;
    var downDur = vh * 1.06;
    var pan2Dur = vw;
    var pan3Dur = vw;
    var total = heroHold + X1 + downDur + pan2Dur + pan3Dur;
    var scrollLen = total * 0.88;

    var tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.to({}, { duration: heroHold });
    tl.to(camera, { x: -X1, y: 0, duration: X1, ease: 'none' }, 'pan1');
    tl.to(camera, { x: -X1, y: -vh, duration: downDur, ease: 'power1.inOut' }, 'down');
    tl.to(camera, { x: -X1 - vw, y: -vh, duration: pan2Dur, ease: 'none' }, 'pan2');
    tl.to(camera, { x: -X1 - 2 * vw, y: -vh, duration: pan3Dur, ease: 'none' }, 'pan3');

    var st = ScrollTrigger.create({
      trigger: journey,
      start: 'top top',
      end: '+=' + Math.round(scrollLen),
      pin: stage,
      pinSpacing: true,
      scrub: 0.6,
      animation: tl,
      anticipatePin: 1,
      invalidateOnRefresh: false,
      onRefresh: function (self) {
        if (pin.st === self) {
          pin.total = total;
        }
      }
    });

    pin.active = true;
    pin.st = st;
    pin.tl = tl;
    pin.X1 = X1;
    pin.heroHold = heroHold;
    pin.vw = vw;
    pin.vh = vh;
    pin.total = total;
    pin.targets = {
      home: 0,
      themes: heroHold + themesCamX,
      about: heroHold + X1 + downDur,
      collaboration: heroHold + X1 + downDur + pan2Dur,
      contact: total
    };
    st.refresh();
  }

  function rebuildPin(preserveProgress) {
    if (!hasGsap) return;
    var prevProgress = pin.active && pin.st ? pin.st.progress : 0;
    teardownPin();
    setupPin();
    if (preserveProgress && pin.st) {
      var max = pin.st.end - pin.st.start;
      window.scrollTo(0, pin.st.start + prevProgress * max);
    } else if (pin.st) {
      var hash = (location.hash || '').replace('#', '');
      if (NAV_NAMES.indexOf(hash) !== -1) goTo(hash, true);
      else window.scrollTo(0, 0);
    }
    ScrollTrigger.refresh();
  }

  function applyMode(preserveProgress) {
    var wantPin = pinQuery.matches && hasGsap;
    if (wantPin) {
      rebuildPin(!!preserveProgress);
    } else if (pin.active) {
      teardownPin();
      var hash = (location.hash || '').replace('#', '');
      if (NAV_NAMES.indexOf(hash) !== -1) {
        window.requestAnimationFrame(function () {
          goTo(hash, true);
        });
      }
    }
  }

  /* Horizontal wheel / trackpad swipe advances the journey like vertical scroll. */
  function onWheel(e) {
    if (scrollTween) killScrollTween();
    if (!pin.active) return;
    if (docEl.classList.contains('no-scroll')) return;
    if (e.ctrlKey) return;
    var ax = Math.abs(e.deltaX);
    var ay = Math.abs(e.deltaY);
    if (ax > ay && ax > 1) {
      e.preventDefault();
      window.scrollBy(0, e.deltaX * 0.88);
    }
  }
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', function () {
    if (scrollTween) killScrollTween();
  }, { passive: true });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function onPinQueryChange() {
    applyMode(pin.active);
  }
  if (pinQuery.addEventListener) pinQuery.addEventListener('change', onPinQueryChange);
  else if (pinQuery.addListener) pinQuery.addListener(onPinQueryChange);

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (!pin.active) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (pinQuery.matches && hasGsap) rebuildPin(true);
      else applyMode(false);
    }, 180);
  });

  // Initial mode.
  applyMode(false);

  // Restore deep link hash.
  var initialHash = (location.hash || '').replace('#', '');
  if (NAV_NAMES.indexOf(initialHash) !== -1) {
    window.requestAnimationFrame(function () {
      goTo(initialHash, true);
    });
  }

  // Fonts can slightly change the strip width; rebuild once they are ready.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (pin.active) rebuildPin(true);
    });
  }
  window.addEventListener('load', function () {
    if (pin.active) rebuildPin(true);
  });
})();
