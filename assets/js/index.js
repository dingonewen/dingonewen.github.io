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
