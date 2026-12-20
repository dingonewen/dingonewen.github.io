// Keep the section ruler in sync with the heading nearest the top of the page.
(function () {
  var links = Array.from(document.querySelectorAll('.section-nav__link'));
  var sections = links.map(function (link) {
    return document.getElementById(decodeURIComponent(link.hash.slice(1)));
  });
  var scheduled = false;

  function update() {
    var current = 0;
    sections.forEach(function (section, index) {
      if (section && section.getBoundingClientRect().top <= window.innerHeight * 0.3) current = index;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = links.length - 1;
    }
    links.forEach(function (link, index) {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }

  window.addEventListener('scroll', function () {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
}());

// Springy headings: Shift-drag retains text selection; touch scrolling stays native.
(function () {
  var headings = Array.from(document.querySelectorAll('.physics-heading'));
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!headings.length) return;
  var states = headings.map(function (el) {
    return { el: el, x: 0, y: 0, rotation: 0, vx: 0, vy: 0, angularVelocity: 0, drag: false, scroll: el.classList.contains('physics-heading--scroll') };
  });
  var frameId = 0, previousTime = 0, lastScroll = window.scrollY, lastScrollTime = performance.now(), scrollOffset = 0;
  function enabled() { return !motion.matches && finePointer.matches; }
  function schedule() { if (!frameId && enabled()) frameId = requestAnimationFrame(tick); }
  function tick(time) {
    frameId = 0;
    if (!enabled()) { reset(); return; }
    var dt = previousTime ? Math.min((time - previousTime) / 1000, .032) : .016;
    previousTime = time;
    scrollOffset *= Math.exp(-9 * dt);
    var moving = Math.abs(scrollOffset) > .02;
    states.forEach(function (s) {
      if (!s.drag) {
        s.vx += (-150 * s.x - 8 * s.vx) / 1.2 * dt;
        s.vy += (-150 * s.y - 8 * s.vy) / 1.2 * dt;
        s.angularVelocity += (-150 * s.rotation - 8 * s.angularVelocity) / 1.2 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rotation += s.angularVelocity * dt;
        if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.rotation) + Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.angularVelocity) < .05) s.x = s.y = s.rotation = s.vx = s.vy = s.angularVelocity = 0;
      }
      s.el.style.transform = 'translate3d(' + s.x.toFixed(2) + 'px,' + (s.y + (s.scroll ? scrollOffset : 0)).toFixed(2) + 'px,0) rotate(' + s.rotation.toFixed(2) + 'deg)';
      if (s.drag || s.x || s.y || s.rotation || s.vx || s.vy || s.angularVelocity) moving = true;
    });
    if (moving) schedule(); else previousTime = 0;
  }
  function reset() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = previousTime = scrollOffset = 0;
    states.forEach(function (s) { s.x = s.y = s.rotation = s.vx = s.vy = s.angularVelocity = 0; s.drag = false; s.el.style.transform = ''; s.el.classList.remove('is-dragging'); });
  }
  states.forEach(function (s) {
    s.el.addEventListener('pointerdown', function (event) {
      if (!enabled() || event.shiftKey || event.button !== 0 || event.pointerType !== 'mouse') return;
      event.preventDefault();
      s.drag = true; s.vx = s.vy = s.angularVelocity = 0; s.startX = event.clientX; s.startY = event.clientY;
      s.originX = s.x; s.originY = s.y; s.lastX = s.x; s.lastY = s.y; s.lastRotation = s.rotation; s.lastTime = performance.now();
      s.el.setPointerCapture(event.pointerId); s.el.classList.add('is-dragging'); schedule();
    });
    function track(event) {
      var now = performance.now(), dt = Math.max((now - s.lastTime) / 1000, .001);
      var x = s.originX + 45 * Math.tanh((event.clientX - s.startX) / 45);
      var y = s.originY + 30 * Math.tanh((event.clientY - s.startY) / 30);
      var rotation = Math.max(-15, Math.min(15, x * .12));
      s.vx = (x - s.lastX) / dt;
      s.vy = (y - s.lastY) / dt;
      s.angularVelocity = (rotation - s.lastRotation) / dt;
      s.x = s.lastX = x; s.y = s.lastY = y; s.rotation = s.lastRotation = rotation; s.lastTime = now;
      s.lastPointerX = event.clientX; s.lastPointerY = event.clientY;
    }
    s.el.addEventListener('pointermove', function (event) { if (s.drag) track(event); });
    function release(event) {
      if (!s.drag) return;
      if (event.type === 'pointerup' && (event.clientX !== s.lastPointerX || event.clientY !== s.lastPointerY)) track(event);
      if (event.type === 'pointercancel' || performance.now() - s.lastTime > 100) s.vx = s.vy = s.angularVelocity = 0;
      s.drag = false; s.el.classList.remove('is-dragging'); schedule();
    }
    s.el.addEventListener('pointerup', release);
    s.el.addEventListener('pointercancel', release);
    s.el.addEventListener('lostpointercapture', release);
  });
  window.addEventListener('scroll', function () {
    var now = performance.now(), delta = window.scrollY - lastScroll, dt = Math.max(now - lastScrollTime, 16);
    lastScroll = window.scrollY; lastScrollTime = now;
    if (!enabled()) return;
    scrollOffset = Math.max(-5, Math.min(5, -delta / dt * 2)); schedule();
  }, { passive: true });
  motion.addEventListener('change', reset);
  finePointer.addEventListener('change', reset);
}());

// Floating project links bounce inside the viewport and pause for interaction.
(function () {
  var balls = Array.from(document.querySelectorAll('.project-ball'));
  if (!balls.length) return;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  balls.forEach(function (ball) {
    ball.addEventListener('click', function () { ball.classList.add('project-ball--dismissed'); });
    ball.addEventListener('pointerleave', function () { ball.classList.remove('project-ball--dismissed'); });
    ball.addEventListener('focus', function () { ball.classList.remove('project-ball--dismissed'); });
  });
  var states = balls.map(function (ball, index) {
    return { el: ball, x: 24 + index * 52, y: 100 + index * 48,
      vx: (index % 2 ? -1 : 1) * (20 + index * 3), vy: (index % 2 ? 1 : -1) * (16 + index * 2) };
  });
  var previous;

  function frame(time) {
    var delta = previous === undefined ? 0 : Math.min((time - previous) / 1000, 0.05);
    previous = time;
    states.forEach(function (state) {
      var maxX = Math.max(0, window.innerWidth - state.el.offsetWidth);
      var maxY = Math.max(0, window.innerHeight - state.el.offsetHeight);
      if (!reducedMotion.matches && !state.el.matches(':hover, :focus-visible')) {
        state.x += state.vx * delta;
        state.y += state.vy * delta;
      }
      var bounced = false;
      if (state.x < 0 || state.x > maxX) { state.vx *= -1; state.x = Math.max(0, Math.min(maxX, state.x)); bounced = true; }
      if (state.y < 0 || state.y > maxY) { state.vy *= -1; state.y = Math.max(0, Math.min(maxY, state.y)); bounced = true; }
      if (bounced && !reducedMotion.matches) {
        var icon = state.el.querySelector('i');
        if (icon) { icon.classList.remove('project-ball-icon--bounce'); void icon.offsetWidth; icon.classList.add('project-ball-icon--bounce'); }
      }
      state.el.style.transform = 'translate(' + state.x + 'px, ' + state.y + 'px)';
    });
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}());

// Resume menu — works with pointer, keyboard, and assistive technology.
(function () {
  var menu = document.querySelector('.resume-menu');
  if (!menu) return;

  var trigger = menu.querySelector('.resume-trigger');
  var options = menu.querySelector('.resume-options');
  var anchor = document.querySelector('.resume-printer-anchor');

  function updateDock() {
    if (anchor) menu.classList.toggle('resume-menu--docked', anchor.getBoundingClientRect().bottom < 0);
  }
  window.addEventListener('scroll', updateDock, { passive: true });
  window.addEventListener('resize', updateDock);
  updateDock();

  function closeMenu() {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'Print résumé options');
    options.setAttribute('aria-hidden', 'true');
    options.setAttribute('inert', '');
    menu.classList.remove('is-printing');
    menu.classList.remove('is-open');
  }

  function openMenu() {
    if (typeof window.trackEvent === 'function') window.trackEvent('resume_open', 'printer');
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-label', 'Retract résumé options');
    options.removeAttribute('aria-hidden');
    options.removeAttribute('inert');
    menu.classList.add('is-open');
    menu.classList.remove('is-printing');
    void menu.offsetWidth;
    menu.classList.add('is-printing');
  }

  trigger.addEventListener('click', function () {
    if (trigger.getAttribute('aria-expanded') === 'true') closeMenu();
    else openMenu();
  });

  menu.addEventListener('focusout', function (event) {
    if (!menu.contains(event.relatedTarget) && !menu.matches(':hover')) closeMenu();
  });

  document.addEventListener('click', function (event) {
    if (!menu.contains(event.target)) closeMenu();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      trigger.focus();
    }
  });
}());

// ── Developer console easter egg ──────────────────────────────────────────────
(function () {
  var nameStyle  = 'background:#282c34; color:#e06c75; font-weight:700; '
                 + 'padding:2px 6px; border-radius:3px; font-family:Consolas,monospace; font-size:13px;';
  var dimStyle   = 'color:#3e4451; font-family:Consolas,monospace;';
  var codeStyle  = 'color:#abb2bf; font-family:Consolas,monospace; font-size:12px; line-height:2;';
  var labelStyle = 'color:#61afef; font-family:Consolas,monospace; font-size:12px; line-height:2;';

  console.log('%c Yiwen Ding %c ─────────────────────────────────────────', nameStyle, dimStyle);
  console.log(
    '%c// You opened DevTools. That\'s a good sign.\n'  +
    '//\n'                                               +
    '// Former Go player — ranked top in province at 10.\n' +
    '// Now I debug distributed systems instead of endgames.\n' +
    '//\n'                                               +
    '// Seeking: %c2026 Summer SDE / TPM Internship%c\n' +
    '//\n'                                               +
    '// → dingywn@seas.upenn.edu\n'                      +
    '// → github.com/dingonewen',
    codeStyle,
    'color:#98c379; font-family:Consolas,monospace; font-size:12px; line-height:2; font-weight:700;',
    codeStyle
  );
  console.log('%c ─────────────────────────────────────────────────────', dimStyle);
}());

// Scroll-triggered reveal using IntersectionObserver
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var cards = Array.from(document.querySelectorAll('.layout, .text-container'));

  // Assign stagger delay based on sibling index within each section container
  var seen = new Set();
  cards.forEach(function (el) {
    var parent = el.parentNode;
    if (seen.has(parent)) return;
    seen.add(parent);
    Array.from(parent.children)
      .filter(function (c) { return c.classList.contains('layout'); })
      .forEach(function (sib, i) {
        sib.dataset.revealDelay = Math.min(i * 0.04, 0.12).toFixed(2);
      });
  });

  // Mark all cards as hidden reveal targets
  cards.forEach(function (el) { el.classList.add('scroll-reveal'); });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      el.style.transitionDelay = (el.dataset.revealDelay || '0') + 's';
      el.classList.add('is-visible');
      observer.unobserve(el);
    });
  }, { threshold: 0, rootMargin: '0px 0px 100px 0px' });

  cards.forEach(function (el) { observer.observe(el); });
}());

// Cursor spotlight — tracks mouse and updates CSS custom props on each card
(function () {
  document.querySelectorAll('.layout').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', (e.clientX - r.left) + 'px');
      card.style.setProperty('--mouse-y', (e.clientY - r.top)  + 'px');
    });
  });
}());

// Magnetic hover — social icons and profile image follow cursor then spring back
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.button--sacnite').forEach(function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var r = btn.getBoundingClientRect();
      var x = (e.clientX - r.left  - r.width  / 2) * 0.28;
      var y = (e.clientY - r.top   - r.height / 2) * 0.28;
      btn.style.transform  = 'translate(' + x + 'px, ' + y + 'px)';
      btn.style.transition = 'transform 0.1s linear';
    });
    btn.addEventListener('mouseleave', function () {
      btn.style.transform  = '';
      btn.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
    });
  });

  var profile = document.querySelector('.profile-character');
  if (profile) {
    profile.addEventListener('mousemove', function (e) {
      var r = profile.getBoundingClientRect();
      var x = (e.clientX - r.left  - r.width  / 2) * 0.18;
      var y = (e.clientY - r.top   - r.height / 2) * 0.18;
      profile.style.transform  = 'translate(' + x + 'px, ' + y + 'px) scale(1.1)';
      profile.style.transition = 'transform 0.1s linear';
    });
    profile.addEventListener('mouseleave', function () {
      profile.style.transform  = '';
      profile.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
    });
  }
}());
