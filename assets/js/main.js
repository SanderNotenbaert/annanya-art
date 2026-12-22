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
  /* Pinned journey runs on desktop and on phone/tablet screens that are tall
     enough; very short screens (e.g. landscape phones) keep the vertical flow. */
  var pinQuery = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 600px)');

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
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
    var btn = el.querySelector('.card-stack');
    var frontRatio = parseFloat(el.dataset.frontRatio) || 1.4;
    var backRatio = parseFloat(el.dataset.backRatio) || frontRatio;
    /* Deck order starts as [front, back, ...extras]. Front and back are the
       designed pair; optional .card-extra layers (hidden in the strip) let a
       theme hold any number of extra illustrations for the modal deck. */
    var layers = [];
    var frontLayer = btn.querySelector('.card-front');
    var backLayer = btn.querySelector('.card-back');
    if (frontLayer) layers.push(frontLayer);
    if (backLayer) layers.push(backLayer);
    Array.prototype.forEach.call(btn.querySelectorAll('.card-extra'), function (layer) {
      layers.push(layer);
    });
    var illustrations = layers.map(function (layer, idx) {
      var img = layer.querySelector('img');
      var w = parseFloat(img.getAttribute('width'));
      var h = parseFloat(img.getAttribute('height'));
      var ratio = parseFloat(layer.dataset.ratio);
      if (!ratio) {
        if (idx === 0) ratio = frontRatio;
        else if (idx === 1) ratio = backRatio;
        else if (w && h) ratio = w / h;
        else ratio = frontRatio;
      }
      return {
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt') || (el.dataset.title + ' illustration'),
        ratio: ratio
      };
    });
    return {
      el: el,
      btn: btn,
      theme: el.dataset.theme,
      title: el.dataset.title,
      illustrations: illustrations,
      order: illustrations.map(function (_, idx) { return idx; }),
      offsetX: parseFloat(el.dataset.offsetX),
      offsetY: parseFloat(el.dataset.offsetY),
      backScale: parseFloat(el.dataset.backScale),
      swapping: false
    };
  });

  var modal = document.getElementById('cardModal');
  var modalBackdrop = modal.querySelector('.modal-backdrop');
  var modalStack = document.getElementById('modalStack');
  var modalFrontImg = document.getElementById('modalFrontImg');
  var modalBackImg = document.getElementById('modalBackImg');
  var modalTitle = document.getElementById('modalTitle');
  var modalDots = document.getElementById('modalDots');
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
      var first = menuOverlay.querySelector('.menu-nav a');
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
  var journeyProgress = 0;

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
      }, 140);
    } else {
      goTo(name);
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
    a.addEventListener('click', handleNavClick);
  });

  /* ------------------------------------------------------------------------
     Card deck helpers — any number of illustrations per theme
     ------------------------------------------------------------------------ */
  function bringToFront(t, illo) {
    var pos = t.order.indexOf(illo);
    if (pos <= 0) return;
    t.order.splice(pos, 1);
    t.order.unshift(illo);
  }

  /* Keep the strip's two visible layers in sync with the deck order:
     front = top card, back = card peeking out behind it. */
  function applyThemeOrder(index, illoIndex) {
    var t = themes[index];
    var n = t.illustrations.length;
    if (!n) return;
    var target = ((illoIndex % n) + n) % n;
    bringToFront(t, target);
    var front = t.illustrations[t.order[0]];
    var behind = t.illustrations[t.order.length > 1 ? t.order[1] : t.order[0]];
    var frontImg = t.btn.querySelector('.card-front img');
    var backImg = t.btn.querySelector('.card-back img');
    frontImg.src = front.src;
    frontImg.alt = front.alt;
    backImg.src = behind.src;
    backImg.alt = behind.alt;
  }

  /* FLIP-style swap with a generous arc, like physically swapping two cards:
     the clicked/back card is pulled up-right and rotates clockwise, while the
     front card is pushed down-left and rotates counter-clockwise (the hover
     direction, exaggerated), then they cross over into each other's places.
     `incomingEl` already holds the new front illustration at its new layout and
     `outgoingEl` the old front at the back layout. */
  function runFlipSwap(incomingEl, outgoingEl, oldIncomingRect, oldOutgoingRect, opts) {
    opts = opts || {};
    var newFront = incomingEl.getBoundingClientRect();
    var newBack = outgoingEl.getBoundingClientRect();
    if (!newFront.width || !newBack.width) {
      if (opts.onComplete) opts.onComplete();
      return null;
    }
    var ix = oldIncomingRect.left - newFront.left;
    var iy = oldIncomingRect.top - newFront.top;
    var isx = oldIncomingRect.width / newFront.width;
    var isy = oldIncomingRect.height / newFront.height;
    var ox = oldOutgoingRect.left - newBack.left;
    var oy = oldOutgoingRect.top - newBack.top;
    var osx = oldOutgoingRect.width / newBack.width;
    var osy = oldOutgoingRect.height / newBack.height;
    var dur = reduceQuery.matches ? 0.01 : (opts.duration || 0.55);
    var rot = opts.rotation != null ? opts.rotation : 7.5;
    var pushX = newFront.width * (opts.pushX != null ? opts.pushX : 0.065);
    var pushY = newFront.height * (opts.pushY != null ? opts.pushY : 0.075);
    var half = dur * 0.44;
    var rest = dur - half;

    var tl = gsap.timeline({
      onComplete: function () {
        gsap.set([incomingEl, outgoingEl], { clearProps: 'transform,transformOrigin,zIndex' });
        if (opts.onComplete) opts.onComplete();
      }
    });
    /* t = 0 matches the old state exactly: outgoing (old front) on top in the
       front slot, incoming (clicked back card) behind in the back slot. */
    tl.set(outgoingEl, { x: ox, y: oy, scaleX: osx, scaleY: osy, rotation: 0, transformOrigin: '50% 50%', zIndex: 4 });
    tl.set(incomingEl, { x: ix, y: iy, scaleX: isx, scaleY: isy, rotation: 0, transformOrigin: '50% 50%', zIndex: 3 });

    /* Phase 1 — exaggerate the hover fan-out: clicked card lifts up-right and
       tilts clockwise; front card slides down-left and tilts counter-clockwise. */
    tl.to(incomingEl, {
      x: ix + pushX,
      y: iy - pushY,
      rotation: rot,
      scaleX: isx + (1 - isx) * 0.5 + 0.035,
      scaleY: isy + (1 - isy) * 0.5 + 0.035,
      duration: half,
      ease: 'power2.out'
    }, 0);
    tl.to(outgoingEl, {
      x: ox - pushX * 0.92,
      y: oy + pushY * 0.92,
      rotation: -rot,
      scaleX: osx + (1 - osx) * 0.5 - 0.02,
      scaleY: osy + (1 - osy) * 0.5 - 0.02,
      duration: half,
      ease: 'power2.out'
    }, 0);

    /* Now they are separated diagonally: the pulled-out card crosses over to
       the front slot while the other one settles into the back slot. */
    tl.set(incomingEl, { zIndex: 6 });
    tl.set(outgoingEl, { zIndex: 2 });
    tl.to(incomingEl, {
      x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1,
      duration: rest,
      ease: 'power3.inOut'
    }, half);
    tl.to(outgoingEl, {
      x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1,
      duration: rest,
      ease: 'power3.inOut'
    }, half);
    return tl;
  }

  function flipStripTo(index, targetIllo, done) {
    var t = themes[index];
    if (t.swapping) return;
    if (targetIllo === t.order[0]) {
      if (done) done();
      return;
    }
    if (reduceQuery.matches || !hasGsap) {
      applyThemeOrder(index, targetIllo);
      if (done) done();
      return;
    }
    t.swapping = true;
    var btn = t.btn;
    var frontLayer = btn.querySelector('.card-front');
    var backLayer = btn.querySelector('.card-back');
    btn.classList.add('is-swapping');
    void frontLayer.offsetWidth;
    var oldFrontRect = frontLayer.getBoundingClientRect();
    var oldBackRect = backLayer.getBoundingClientRect();
    applyThemeOrder(index, targetIllo);
    runFlipSwap(frontLayer, backLayer, oldBackRect, oldFrontRect, {
      duration: 0.48,
      rotation: 7.5,
      pushX: 0.065,
      pushY: 0.075,
      onComplete: function () {
        btn.classList.remove('is-swapping');
        t.swapping = false;
        if (done) done();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Modal — shows the clicked theme and browses its illustrations
     ------------------------------------------------------------------------ */
  var modalIndex = 0;
  var modalIllo = 0;
  var modalTrigger = null;
  var lastModalFocus = null;
  var modalSwitching = false;
  var modalPending = 0;
  var modalFrontCard = modalStack.querySelector('.modal-front');
  var modalBackCard = modalStack.querySelector('.modal-back');
  var modalUI = null;
  if (modalClose && modalPrev && modalNext && modalTitle) {
    modalUI = [modalClose, modalPrev, modalNext, modalTitle];
  }

  function modalDurations() {
    var reduced = reduceQuery.matches;
    return {
      open: reduced ? 0.01 : 0.68,
      close: reduced ? 0.01 : 0.56,
      ui: reduced ? 0.01 : 0.35
    };
  }

  function measureCardFront(btn) {
    var el = btn.querySelector('.card-front');
    var rect = el.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var w = el.offsetWidth || rect.width;
    var h = el.offsetHeight || rect.height;
    return { left: cx - w / 2, top: cy - h / 2, width: w, height: h };
  }

  function renderDots(total) {
    if (!modalDots) return;
    modalDots.innerHTML = '';
    for (var i = 0; i < total; i++) {
      var dot = document.createElement('span');
      dot.className = 'modal-dot' + (i === modalIllo ? ' is-active' : '');
      modalDots.appendChild(dot);
    }
    var single = total < 2;
    if (modalPrev) modalPrev.hidden = single;
    if (modalNext) modalNext.hidden = single;
  }

  function setModalTheme(index, illoIndex) {
    var t = themes[index];
    var total = t.illustrations.length;
    modalIndex = index;
    /* Move the chosen illustration to the top of the deck and keep the strip
       in sync, so the order stays put when the modal closes. */
    applyThemeOrder(index, illoIndex);
    modalIllo = t.order[0];
    modalStack.dataset.theme = t.theme;

    var active = t.illustrations[t.order[0]];
    var behind = t.illustrations[t.order.length > 1 ? t.order[1] : t.order[0]];
    modalFrontImg.src = active.src;
    modalFrontImg.alt = active.alt;
    modalBackImg.src = behind.src;
    modalBackImg.alt = '';
    modalTitle.textContent = t.title;

    modalStack.style.setProperty('--back-ratio', behind.ratio);
    modalStack.style.setProperty('--offset-x', t.offsetX * 100);
    modalStack.style.setProperty('--offset-y', t.offsetY * 100);
    modalStack.style.setProperty('--back-scale', t.backScale);

    renderDots(total);

    var vw = window.innerWidth;
    var vh = window.innerHeight;

    function dimsFor(W) {
      var H = W / active.ratio;
      var backW = W * t.backScale;
      var backH = backW / behind.ratio;
      var topOver = H * t.offsetY;
      var bottomExtent = Math.max(H, backH - topOver);
      return { W: W, H: H, topOver: topOver, visW: Math.max(W, t.offsetX * W + backW), visH: topOver + bottomExtent };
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

  function openModal(index, illoIndex, trigger) {
    if (modalOpen) return;
    modalOpen = true;
    modalPending = 0;
    modalTrigger = trigger || themes[index].btn;
    lastModalFocus = document.activeElement;

    if (hasGsap) {
      gsap.killTweensOf([modalFrontCard, modalBackCard]);
      gsap.set([modalFrontCard, modalBackCard], { clearProps: 'transform,transformOrigin,zIndex' });
    }
    setModalTheme(index, illoIndex);
    modal.hidden = false;
    docEl.classList.add('no-scroll');

    var d = modalDurations();
    var target = modalStack._target;
    var src = measureCardFront(modalTrigger);
    var scale = src.width / target.width;
    var dx = src.left - target.left;
    var dy = src.top - target.top;

    gsap.set(modalStack, { x: dx, y: dy, scale: scale, transformOrigin: '0 0', force3D: true });
    gsap.set(modalUI, { opacity: 0 });
    gsap.set(modalDots, { opacity: 0 });
    gsap.set(modalBackdrop, { opacity: 0 });

    gsap.to(modalStack, { x: 0, y: 0, scale: 1, duration: d.open, ease: 'power3.inOut' });
    gsap.to(modalBackdrop, { opacity: 1, duration: Math.max(0.01, d.open * 0.7), ease: 'power1.out' });
    gsap.to(modalUI, {
      opacity: 1,
      duration: d.ui,
      delay: Math.max(0, d.open * 0.5),
      ease: 'power1.out'
    });
    gsap.to(modalDots, {
      opacity: 1,
      duration: d.ui,
      delay: Math.max(0, d.open * 0.55),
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
    modalSwitching = false;
    modalPending = 0;
    modalOpen = false;
    modal.hidden = true;
    modalTrigger = null;
    modalStack.classList.remove('is-swapping');
    gsap.set(modalStack, { clearProps: 'transform,opacity' });
    gsap.set([modalFrontCard, modalBackCard], { clearProps: 'transform,transformOrigin,zIndex' });
    gsap.set(modalUI, { clearProps: 'opacity,transform' });
    gsap.set(modalDots, { clearProps: 'opacity' });
    gsap.set(modalBackdrop, { clearProps: 'opacity' });
    if (!menuOpen) docEl.classList.remove('no-scroll');
    if (lastModalFocus && lastModalFocus.focus) {
      lastModalFocus.focus({ preventScroll: true });
    }
  }

  function closeModal() {
    if (!modalOpen) return;
    if (hasGsap) {
      gsap.killTweensOf([modalStack, modalUI, modalBackdrop, modalDots, modalFrontCard, modalBackCard]);
      gsap.set([modalFrontCard, modalBackCard], { clearProps: 'transform,transformOrigin,zIndex' });
    }
    modalSwitching = false;
    modalPending = 0;
    modalStack.classList.remove('is-swapping');
    var d = modalDurations();
    var target = modalStack._target;
    var src = measureCardFront(modalTrigger || themes[modalIndex].btn);
    var offscreen =
      src.left > window.innerWidth ||
      src.top > window.innerHeight ||
      src.left + src.width < 0 ||
      src.top + src.height < 0;

    var tlClose = gsap.timeline({ onComplete: finishClose });
    tlClose.to(modalUI, { opacity: 0, duration: Math.max(0.01, d.close * 0.3) }, 0);
    tlClose.to(modalDots, { opacity: 0, duration: Math.max(0.01, d.close * 0.3) }, 0);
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

  function flipModalTo(illoIndex) {
    if (!modalOpen || modalSwitching) return;
    var t = themes[modalIndex];
    var total = t.illustrations.length;
    if (total < 2) return;
    var target = ((illoIndex % total) + total) % total;
    if (target === t.order[0]) return;
    if (hasGsap) {
      gsap.killTweensOf([modalStack, modalUI, modalBackdrop, modalDots, modalFrontCard, modalBackCard]);
      gsap.set(modalStack, { x: 0, y: 0, scale: 1, opacity: 1 });
      gsap.set(modalUI, { opacity: 1 });
      gsap.set(modalBackdrop, { opacity: 1 });
      gsap.set(modalDots, { opacity: 1 });
      gsap.set([modalFrontCard, modalBackCard], { clearProps: 'transform,transformOrigin,zIndex' });
    }
    if (reduceQuery.matches || !hasGsap) {
      setModalTheme(modalIndex, target);
      return;
    }
    modalStack.classList.add('is-swapping');
    var oldFrontRect = modalFrontCard.getBoundingClientRect();
    var oldBackRect = modalBackCard.getBoundingClientRect();
    modalSwitching = true;
    setModalTheme(modalIndex, target);
    runFlipSwap(modalFrontCard, modalBackCard, oldBackRect, oldFrontRect, {
      duration: 0.58,
      rotation: 7.5,
      pushX: 0.065,
      pushY: 0.075,
      onComplete: function () {
        modalStack.classList.remove('is-swapping');
        modalSwitching = false;
        if (modalPending) {
          var step = modalPending > 0 ? 1 : -1;
          modalPending -= step;
          switchIllustration(step);
        }
      }
    });
  }

  function switchIllustration(dir) {
    if (!modalOpen) return;
    if (modalSwitching) {
      modalPending += dir;
      return;
    }
    var t = themes[modalIndex];
    var total = t.illustrations.length;
    if (total < 2) return;
    flipModalTo((t.order[0] + dir + total) % total);
  }

  themes.forEach(function (t, i) {
    t.btn.addEventListener('click', function (e) {
      if (t.swapping || modalOpen) return;
      var n = t.illustrations.length;
      var onBack = e.target && e.target.closest ? !!e.target.closest('.card-back') : false;
      if (!onBack || n < 2) {
        openModal(i, t.order[0], t.btn);
        return;
      }
      var target = t.order[1];
      /* Bring the clicked back card to the front first, then open it. */
      flipStripTo(i, target, function () {
        openModal(i, target, t.btn);
      });
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }
  if (modalPrev) {
    modalPrev.addEventListener('click', function () {
      switchIllustration(-1);
    });
  }
  if (modalNext) {
    modalNext.addEventListener('click', function () {
      switchIllustration(1);
    });
  }
  if (modalBackCard) {
    modalBackCard.addEventListener('click', function () {
      if (!modalOpen || modalSwitching) return;
      var t = themes[modalIndex];
      if (t.illustrations.length < 2) return;
      flipModalTo(t.order[1]);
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
        if (!e.repeat) switchIllustration(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) switchIllustration(1);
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
    var vh = stage.clientHeight || window.innerHeight;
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
      onUpdate: function (self) {
        journeyProgress = self.progress;
      },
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

  function rebuildPin(preserveProgress, progressOverride) {
    if (!hasGsap) return;
    var progressSource = progressOverride != null ? progressOverride : journeyProgress;
    var prevProgress = preserveProgress ? Math.min(1, Math.max(0, progressSource)) : 0;
    teardownPin();
    setupPin();
    if (preserveProgress && pin.st) {
      var max = pin.st.end - pin.st.start;
      window.scrollTo(0, pin.st.start + prevProgress * max);
      journeyProgress = prevProgress;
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
     Hero & themes ambience — sparse, short hand-drawn wave strokes drifting
     left across the full journey (hero + theme strip). The hair sway is CSS.
     ------------------------------------------------------------------------ */
  function initHeroWaves() {
    var heroSvg = document.getElementById('heroWaves');
    var themesSvg = document.getElementById('themesWaves');
    var heroPanel = document.getElementById('home');
    var themesPanelEl = document.getElementById('themes');
    if (!heroSvg || !heroPanel) return;
    var NS = 'http://www.w3.org/2000/svg';

    var heroStrokes = [
      { x0: 40,  y: 128, span: 320, waves: 1.45, amp: 10, speed: 0.26, phase: 1.2, tilt: -0.012, stroke: '#cfcde0', opacity: 0.055, width: 1.15 },
      { x0: 680, y: 150, span: 300, waves: 1.40, amp: 10, speed: 0.24, phase: 3.1, tilt: 0.018,  stroke: '#ffffff', opacity: 0.048, width: 1.05 },
      { x0: 30,  y: 505, span: 360, waves: 1.60, amp: 11, speed: 0.29, phase: 0.4, tilt: -0.015, stroke: '#cfcde0', opacity: 0.062, width: 1.25 },
      { x0: 430, y: 612, span: 310, waves: 1.45, amp: 10, speed: 0.25, phase: 2.2, tilt: 0.020,  stroke: '#ffffff', opacity: 0.048, width: 1.05 },
      { x0: 30,  y: 725, span: 340, waves: 1.60, amp: 12, speed: 0.28, phase: 4.0, tilt: 0.015,  stroke: '#f0d98c', opacity: 0.052, width: 1.10 }
    ];

    function makePath(svg, stroke, isEcho) {
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('stroke', stroke.stroke);
      path.setAttribute('stroke-width', isEcho ? (stroke.width * 0.8).toFixed(2) : stroke.width);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      path.setAttribute('opacity', isEcho ? (stroke.opacity * 0.5).toFixed(3) : stroke.opacity);
      svg.appendChild(path);
      return path;
    }

    function mountScene(svg, strokes) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      return strokes.map(function (stroke) {
        return { stroke: stroke, main: makePath(svg, stroke, false), echo: makePath(svg, stroke, true) };
      });
    }

    function buildStrokePath(stroke, t, isEcho) {
      var phase = stroke.phase + (isEcho ? 0.32 : 0) + t * stroke.speed;
      var amp = stroke.amp * (isEcho ? 0.9 : 1);
      var baseY = stroke.y + (isEcho ? 3.4 : 0);
      var wavelength = stroke.span / stroke.waves;
      var steps = Math.max(8, Math.round(stroke.span / 28));
      var pts = [];
      for (var i = 0; i <= steps; i++) {
        var x = stroke.x0 + (stroke.span * i) / steps;
        var ang = ((x - stroke.x0) / wavelength) * Math.PI * 2 + phase;
        var y = baseY + (x - stroke.x0 - stroke.span / 2) * stroke.tilt +
          Math.sin(ang) * amp + Math.sin(ang * 2.1 + stroke.phase) * amp * 0.18;
        pts.push([x, y]);
      }
      var d = 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var j = 1; j < pts.length - 1; j++) {
        var mx = (pts[j][0] + pts[j + 1][0]) / 2;
        var my = (pts[j][1] + pts[j + 1][1]) / 2;
        d += ' Q ' + pts[j][0].toFixed(1) + ' ' + pts[j][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
      }
      var last = pts[pts.length - 1];
      d += ' L ' + last[0].toFixed(1) + ' ' + last[1].toFixed(1);
      return d;
    }

    var heroItems = mountScene(heroSvg, heroStrokes);
    var themeItems = [];
    var themeViewWidth = 1000;

    /* Short strokes spread over the entire theme strip; the strip is wider than
       the viewport in pin mode, so its viewBox grows with the actual strip. */
    function buildThemeScene() {
      if (!themesSvg || !themesPanelEl) return;
      var vw = window.innerWidth || 1;
      themeViewWidth = Math.max(1000, 1000 * (themesPanelEl.clientWidth / vw));
      themesSvg.setAttribute('viewBox', '0 0 ' + Math.round(themeViewWidth) + ' 1000');
      var count = Math.max(2, Math.min(11, Math.round(themeViewWidth / 470)));
      var spacing = themeViewWidth / count;
      var palette = ['#cfcde0', '#ffffff', '#cfcde0', '#cfcde0', '#f0d98c', '#cfcde0', '#ffffff', '#cfcde0', '#cfcde0', '#f0d98c', '#cfcde0'];
      /* Alternate strokes between the free band below the cards and the free
         band above them, so the waves appear over the full height too. */
      var ys = [860, 130, 910, 145, 820, 115, 895, 155, 840, 125, 925];
      var spans = [330, 280, 360, 300, 340, 290, 380, 310, 270, 350, 295];
      var amps = [12, 10, 14, 11, 13, 10, 12, 11, 14, 11, 12];
      var opacities = [0.060, 0.050, 0.065, 0.046, 0.056, 0.068, 0.050, 0.060, 0.052, 0.064, 0.048];
      var widths = [1.2, 1.05, 1.3, 1.0, 1.1, 1.3, 1.05, 1.2, 1.1, 1.25, 1.05];
      var strokes = [];
      for (var i = 0; i < count; i++) {
        var span = Math.min(spans[i % spans.length], spacing - 66);
        if (span < 110) span = 110;
        var centre = (i + 0.5) * spacing + Math.sin(i * 2.3 + 0.8) * spacing * 0.08;
        var x0 = centre - span / 2;
        if (x0 < 20) x0 = 20;
        if (x0 + span > themeViewWidth - 20) x0 = themeViewWidth - 20 - span;
        strokes.push({
          x0: x0,
          y: ys[i % ys.length],
          span: span,
          waves: 1.25 + (i % 3) * 0.16,
          amp: amps[i % amps.length],
          speed: 0.24 + (i % 3) * 0.03,
          phase: 0.6 + i * 1.7,
          tilt: (i % 2 === 0 ? -1 : 1) * (0.012 + (i % 3) * 0.004),
          stroke: palette[i % palette.length],
          opacity: opacities[i % opacities.length],
          width: widths[i % widths.length]
        });
      }
      themeItems = mountScene(themesSvg, strokes);
    }

    buildThemeScene();

    function draw(t) {
      var i;
      for (i = 0; i < heroItems.length; i++) {
        heroItems[i].main.setAttribute('d', buildStrokePath(heroItems[i].stroke, t, false));
        heroItems[i].echo.setAttribute('d', buildStrokePath(heroItems[i].stroke, t, true));
      }
      for (i = 0; i < themeItems.length; i++) {
        themeItems[i].main.setAttribute('d', buildStrokePath(themeItems[i].stroke, t, false));
        themeItems[i].echo.setAttribute('d', buildStrokePath(themeItems[i].stroke, t, true));
      }
    }

    draw(0);

    var reduceNow = reduceQuery.matches;
    var heroVisible = true;
    var themesVisible = true;
    var running = false;
    var rafId = null;
    var startedAt = null;
    var elapsed = 0;

    function frame(now) {
      if (!running) return;
      if (startedAt == null) startedAt = now;
      draw(elapsed + (now - startedAt) / 1000);
      rafId = window.requestAnimationFrame(frame);
    }
    function shouldRun() {
      return !reduceNow && !document.hidden && (heroVisible || themesVisible);
    }
    function start() {
      if (running || !shouldRun()) return;
      running = true;
      startedAt = null;
      rafId = window.requestAnimationFrame(frame);
    }
    function stop() {
      if (!running) return;
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = null;
      if (startedAt != null) {
        elapsed += (window.performance.now() - startedAt) / 1000;
        startedAt = null;
      }
    }
    function refresh() {
      if (shouldRun()) start();
      else stop();
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.target === heroPanel) heroVisible = entry.isIntersecting;
          else if (entry.target === themesPanelEl) themesVisible = entry.isIntersecting;
        });
        refresh();
      }, { threshold: 0.01 });
      io.observe(heroPanel);
      if (themesPanelEl) io.observe(themesPanelEl);
    }

    document.addEventListener('visibilitychange', refresh);
    if (reduceQuery.addEventListener) {
      reduceQuery.addEventListener('change', function () {
        reduceNow = reduceQuery.matches;
        if (reduceNow) {
          stop();
          elapsed = 0;
          draw(0);
        } else {
          refresh();
        }
      });
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        buildThemeScene();
        draw(elapsed + (running && startedAt != null ? (window.performance.now() - startedAt) / 1000 : 0));
        refresh();
      }, 180);
    });

    start();
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function onPinQueryChange() {
    applyMode(pin.active);
  }
  if (pinQuery.addEventListener) pinQuery.addEventListener('change', onPinQueryChange);
  else if (pinQuery.addListener) pinQuery.addListener(onPinQueryChange);

  var resizeTimer = null;
  var resizeProgress = null;
  window.addEventListener('resize', function () {
    if (!pin.active && !pinQuery.matches) return;
    /* Snapshot progress synchronously: a viewport change can reset scrollY
       before the debounced rebuild runs. */
    if (pin.active && pin.st) {
      var span = pin.st.end - pin.st.start;
      if (span > 0) {
        resizeProgress = Math.min(1, Math.max(0, (window.scrollY - pin.st.start) / span));
      }
    }
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      var saved = resizeProgress;
      resizeProgress = null;
      if (pinQuery.matches && hasGsap) {
        var curVw = window.innerWidth;
        var curVh = stage.clientHeight || window.innerHeight;
        if (pin.active && pin.vw === curVw && pin.vh === curVh) return;
        rebuildPin(pin.active, saved);
      } else {
        applyMode(false);
      }
    }, 180);
  });

  // Initial mode.
  applyMode(false);
  initHeroWaves();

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
