/* VERT LAB motion system — GSAP 3.15 + ScrollTrigger + Lenis 1.3,
   React Bits ideas ported in own code (BlurText, MagicBento,
   ScrollStack, Counter, Stepper, StatusMark).
   Graceful fallback: every animation is gsap.from / WAAPI enhancement.
   If a CDN is blocked, content is fully visible and every form,
   quiz and checkout works exactly as before. Transform/opacity only. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';
  var hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- Interactive programme preview (homepage) ----------
     Truthful generic preview: week themes mirror the real build
     (deload week 4, peak/retest week 6). No invented results. */
  var WEEKS = [
    { title: 'Built around your limiter.', sessions: ['Power + landing', 'Jumps + strength', 'Game prep'], pct: 17 },
    { title: 'Build the engine.', sessions: ['Single-leg strength', 'Jump power', 'Landing quality'], pct: 33 },
    { title: 'Strength into bounce.', sessions: ['Fast contacts', 'Approach jumps', 'Game-speed work'], pct: 50 },
    { title: 'Deload on purpose.', sessions: ['Light technique', 'Mobility + landing', 'Easy jumps'], pct: 67 },
    { title: 'Sharpen everything.', sessions: ['Best jump work', 'Reactive power', 'Game prep'], pct: 83 },
    { title: 'Peak. Retest.', sessions: ['Primer session', 'Retest protocol', 'Same surface. Same method.'], pct: 100 }
  ];
  var LIMITER_FOCUS = {
    Strength: 'Force first',
    Power: 'Speed first',
    Mechanics: 'Technique first',
    Recovery: 'Pain first'
  };

  function initPreview() {
    var card = $('.tilt-card[data-preview]');
    if (!card) return;
    var kicker = $('.prog-kicker', card);
    var title = $('.prog-title', card);
    var chipLabel = $('.limiter-chip small', card);
    var chipValue = $('.limiter-chip strong', card);
    var sessionNames = $$('.session b', card);
    var sessionDays = $$('.session', card);
    var bar = $('.tilt-progress i', card);
    var ring = $('.preview-ring .ring-fill', card);
    var weekBtns = $$('.week-tab', card);
    var limiterBtns = $$('.limiter-tab', card);
    var week = 1;
    var limiter = null;

    function morph() {
      var data = WEEKS[week - 1];
      var apply = function () {
        if (kicker) kicker.textContent = 'Week ' + week + (week === 4 ? ' · Deload' : week === 6 ? ' · Peak' : '');
        if (title) title.textContent = data.title;
        sessionNames.forEach(function (el, i) { el.textContent = data.sessions[i] || ''; });
        sessionDays.forEach(function (el, i) { el.classList.toggle('done', i === 0); });
        if (chipLabel) chipLabel.textContent = limiter ? limiter + ' limiter' : 'Your limiter';
        if (chipValue) chipValue.textContent = limiter ? LIMITER_FOCUS[limiter] : 'Free test finds it';
        if (bar) {
          bar.style.width = '100%';
          bar.style.transformOrigin = 'left center';
          if (hasGsap && !reduced) gsap.to(bar, { scaleX: data.pct / 100, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
          else bar.style.transform = 'scaleX(' + data.pct / 100 + ')';
        }
        if (ring) {
          var c = 2 * Math.PI * 26;
          ring.style.strokeDasharray = c;
          if (hasGsap && !reduced) gsap.to(ring, { strokeDashoffset: c * (1 - data.pct / 100), duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
          else ring.style.strokeDashoffset = c * (1 - data.pct / 100);
        }
      };
      var targets = [title, chipValue].concat(sessionNames).filter(Boolean);
      if (hasGsap && !reduced) {
        gsap.to(targets, {
          opacity: 0, y: 8, duration: 0.18, ease: 'power2.in', stagger: 0.02, overwrite: 'auto',
          onComplete: function () {
            apply();
            gsap.fromTo(targets, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out', stagger: 0.04, overwrite: 'auto', clearProps: 'transform' });
          }
        });
      } else if (!reduced && card.animate) {
        apply();
        targets.forEach(function (el, i) {
          el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
            { duration: 320, delay: i * 40, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
        });
      } else {
        apply();
      }
    }

    weekBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        week = parseInt(btn.getAttribute('data-week'), 10) || 1;
        weekBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        morph();
      });
    });
    limiterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-limiter');
        limiter = limiter === name ? null : name;
        limiterBtns.forEach(function (b) {
          var on = b.getAttribute('data-limiter') === limiter;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        morph();
      });
    });
    // Initial state without animation.
    var data = WEEKS[0];
    if (bar) { bar.style.width = '100%'; bar.style.transformOrigin = 'left center'; bar.style.transform = 'scaleX(' + data.pct / 100 + ')'; }
    if (ring) {
      var c0 = 2 * Math.PI * 26;
      ring.style.strokeDasharray = c0;
      ring.style.strokeDashoffset = c0 * (1 - data.pct / 100);
    }
  }

  /* ---------- Success check draw (StatusMark port) ---------- */
  function initSuccess() {
    var tick = $('#successTick');
    if (!tick || reduced) return;
    var paths = $$('path, polyline, circle', tick);
    paths.forEach(function (p) {
      if (!p.getTotalLength) return;
      var len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      if (hasGsap) gsap.to(p, { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out', delay: 0.15 });
      else if (p.animate) p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 700, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'forwards' });
      else p.style.strokeDashoffset = 0;
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPreview();
    initSuccess();
    if (!hasGsap || reduced) return; // fallback: static, fully visible

    /* ---------- Lenis smooth scroll (desktop wheel only) ---------- */
    var lenis = null;
    var isQuiz = /\/test(\.html)?$/.test(location.pathname);
    if (typeof window.Lenis !== 'undefined' && finePointer && !isQuiz) {
      lenis = new Lenis({ syncTouch: false, lerp: 0.1, wheelMultiplier: 1 });
      if (hasST) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      // Stop while the mobile menu sheet is open.
      new MutationObserver(function () {
        if (document.body.classList.contains('menu-open')) lenis.stop();
        else lenis.start();
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      // Anchors land below the floating nav.
      $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href');
          if (id.length < 2) return;
          var target = document.getElementById(id.slice(1));
          if (!target) return;
          e.preventDefault();
          lenis.scrollTo(target, { offset: -96, duration: 1.1 });
          history.pushState(null, '', id);
        });
      });
    }

    /* ---------- Cinematic hero timeline ---------- */
    var hero = $('.hero');
    if (hero) {
      var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from('.hero .eyebrow', { opacity: 0, y: 18, duration: 0.7 }, 0.05)
        .from('.hero h1 .word', { opacity: 0, yPercent: 55, filter: 'blur(10px)', duration: 1, stagger: 0.09 }, 0.12)
        .from('.hero .lede', { opacity: 0, y: 24, duration: 0.8 }, 0.45)
        .from('.hero-actions, .hero-secondary', { opacity: 0, y: 20, duration: 0.7, stagger: 0.08 }, 0.58)
        .from('.hero-stats span', { opacity: 0, y: 14, scale: 0.94, duration: 0.55, stagger: 0.06 }, 0.72)
        .from('.tilt-card', { opacity: 0, y: 64, scale: 0.97, duration: 1.05 }, 0.62);
      // Jump arc draws itself across the court scene.
      $$('.court-arc path, .arc-svg path').forEach(function (p, i) {
        if (!p.getTotalLength) return;
        var len = p.getTotalLength();
        gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 1.5, ease: 'power3.inOut', delay: 0.55 + i * 0.15 });
      });
      gsap.from('.court-arc circle, .arc-svg circle', { scale: 0, transformOrigin: 'center', duration: 0.5, ease: 'back.out(2.2)', delay: 1.7, stagger: 0.1 });
      if (hasST) {
        // Parallax layers drift at different speeds (scrub).
        gsap.to('.court-floor', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.court-spotlight', { yPercent: -8, opacity: 0.55, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero-inner', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.aurora', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      }
    }

    if (!hasST) return;

    /* ---------- ScrollTrigger reveals (stagger, once) ----------
       Excludes .card/.price-box/.steps li — ui.js IO reveal owns those. */
    var revealGroups = [
      '.section-head', '.bento-card', '.addon-details', '.config-group',
      '.live-preview', '.test-panel', '.post-list .card', '.filter-bar'
    ];
    revealGroups.forEach(function (sel) {
      var els = $$(sel).filter(function (el) { return !el.classList.contains('reveal'); });
      if (!els.length) return;
      gsap.set(els, { willChange: 'transform,opacity' });
      ScrollTrigger.batch(els, {
        start: 'top 88%',
        once: true,
        onEnter: function (batch) {
          gsap.fromTo(batch, { opacity: 0, y: 36 }, {
            opacity: 1, y: 0, duration: 0.85, ease: 'expo.out', stagger: 0.07,
            overwrite: 'auto', clearProps: 'willChange'
          });
        }
      });
      // Safety: anything already in view on load shows immediately.
      els.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
          gsap.set(el, { opacity: 1, y: 0, clearProps: 'willChange' });
        }
      });
    });

    /* Article/guide body: headings + media rise, copy stays put. */
    var articleBits = $$('.article > h2, .article > h3, .article > .diagram, .article > .callout, .article > .toc');
    if (articleBits.length) {
      ScrollTrigger.batch(articleBits, {
        start: 'top 90%', once: true,
        onEnter: function (batch) {
          gsap.fromTo(batch, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05, overwrite: 'auto' });
        }
      });
    }

    /* ---------- Week stack scrub: cards settle + brighten ---------- */
    $$('.stack-card').forEach(function (card, i) {
      gsap.fromTo(card, { scale: 0.965, filter: 'brightness(0.82)' }, {
        scale: 1, filter: 'brightness(1)', ease: 'none',
        scrollTrigger: { trigger: card, start: 'top 92%', end: 'top 42%', scrub: true }
      });
      var num = $('.stack-num', card);
      if (num) gsap.fromTo(num, { x: 26, opacity: 0.35 }, {
        x: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: card, start: 'top 92%', end: 'top 45%', scrub: true }
      });
      void i;
    });

    /* ---------- Pricing presentation ---------- */
    var priceBox = $('.price-box');
    if (priceBox) {
      gsap.timeline({ scrollTrigger: { trigger: priceBox, start: 'top 82%', once: true } })
        .from('.price-box .star-border', { opacity: 0, scale: 0.85, duration: 0.5, ease: 'back.out(2)' })
        .from('.price-box .big', { opacity: 0, scale: 0.82, y: 18, duration: 0.8, ease: 'expo.out' }, '-=0.25')
        .from('.price-lines li', { opacity: 0, x: -16, duration: 0.5, stagger: 0.07, ease: 'power3.out' }, '-=0.45')
        .from('.price-box .btn', { opacity: 0, y: 14, duration: 0.55, ease: 'expo.out' }, '-=0.3');
    }

    /* ---------- Testimonials: slide emphasis ---------- */
    var carousel = $('.testimonial-carousel');
    if (carousel) {
      gsap.from(carousel, {
        opacity: 0, y: 40, duration: 0.9, ease: 'expo.out',
        scrollTrigger: { trigger: carousel, start: 'top 86%', once: true }
      });
      var status = $('.carousel-status', carousel);
      if (status) {
        new MutationObserver(function () {
          var centre = $('.carousel-slide.slide-centre', carousel);
          if (centre) gsap.fromTo(centre, { scale: 0.97 }, { scale: 1, duration: 0.55, ease: 'expo.out', overwrite: 'auto' });
        }).observe(status, { childList: true, characterData: true, subtree: true });
      }
    }

    /* ---------- Final CTA DarkVeil rise ---------- */
    $$('.test-panel').forEach(function (panel) {
      gsap.from(panel, {
        scale: 0.97, duration: 0.9, ease: 'expo.out',
        scrollTrigger: { trigger: panel, start: 'top 88%', once: true }
      });
    });

    /* ---------- /build preview morph on change ---------- */
    var preview = $('#livePreview');
    if (preview) {
      var previewList = $('#previewList');
      if (previewList) {
        new MutationObserver(function () {
          gsap.fromTo($$('li', previewList), { opacity: 0, x: -14 },
            { opacity: 1, x: 0, duration: 0.45, ease: 'expo.out', stagger: 0.05, overwrite: 'auto' });
        }).observe(previewList, { childList: true });
      }
      $$('.addon input').forEach(function (input) {
        input.addEventListener('change', function () {
          var tile = input.closest('.addon');
          if (tile) gsap.fromTo(tile, { scale: 0.985 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' });
          var total = $('#total');
          if (total) gsap.fromTo(total, { scale: 1.14 }, { scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
        });
      });
    }

    /* ---------- /test result reveal timeline + limiter ring ---------- */
    var result = $('#result');
    if (result) {
      new MutationObserver(function () {
        if (result.hidden) return;
        var badge = document.body.classList.contains('funnel-v3') ? null : $('.result-badge', result);
        if (badge && !$('.result-ring', result)) {
          var ringWrap = document.createElement('div');
          ringWrap.className = 'result-ring';
          ringWrap.setAttribute('aria-hidden', 'true');
          ringWrap.innerHTML = '<svg viewBox="0 0 72 72"><circle class="ring-track" cx="36" cy="36" r="31"/><circle class="ring-fill" cx="36" cy="36" r="31"/></svg>';
          badge.parentNode.insertBefore(ringWrap, badge.parentNode.firstChild);
          var fill = $('.ring-fill', ringWrap);
          var c = 2 * Math.PI * 31;
          fill.style.strokeDasharray = c;
          gsap.fromTo(fill, { strokeDashoffset: c },
            { strokeDashoffset: c * 0.18, duration: 1.1, ease: 'expo.out', delay: 0.2 });
          gsap.from(ringWrap, { scale: 0.8, opacity: 0, duration: 0.7, ease: 'back.out(1.8)' });
        }
        $$('[data-count]', result).forEach(function (el, i) {
          var target = parseFloat(el.getAttribute('data-count')) || 0;
          var obj = { v: 0 };
          gsap.to(obj, { v: target, duration: 1.15, delay: 0.35 + i * 0.14, ease: 'expo.out',
            onUpdate: function () { el.textContent = Math.round(obj.v * 10) / 10; },
            onComplete: function () { el.textContent = target; } });
        });
        $$('[data-rim-fill]', result).forEach(function (el) {
          gsap.fromTo(el, { scaleX: 0 }, { scaleX: (parseFloat(el.getAttribute('data-rim-fill')) || 0) / 100,
            duration: 1.25, delay: 0.45, ease: 'expo.out' });
        });
        gsap.from($$('h2, h3, p, li, .btn', result).slice(0, 10),
          { opacity: 0, y: 22, duration: 0.65, ease: 'expo.out', stagger: 0.06, overwrite: 'auto', clearProps: 'transform' });
      }).observe(result, { attributes: true, attributeFilter: ['hidden'] });
    }

    /* Quiz options: selected tile spring (logic untouched). */
    document.addEventListener('click', function (e) {
      var opt = e.target && e.target.closest ? e.target.closest('.opt') : null;
      if (opt) gsap.fromTo(opt, { scale: 0.975 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.6)', overwrite: 'auto' });
    });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  });
})();

/* ===== 10-library vanilla ports (21 Dec 2026) — own code only.
   UIArc glide tabs · Bencho drag/fling · beUI accordion spring ·
   Transitions.dev t-* triggers · Kobra toast swipe + command search ·
   Libraries.dev thinking orb · EvilCharts draw trigger.
   Runs without GSAP; reduced-motion = instant final states. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  document.addEventListener('DOMContentLoaded', function () {

    /* UIArc: gliding highlight behind week/limiter button groups */
    $$('.week-tabs, .limiter-tabs').forEach(function (group) {
      var glide = document.createElement('span');
      glide.className = 'tab-glide'; glide.setAttribute('aria-hidden', 'true');
      group.insertBefore(glide, group.firstChild);
      group.classList.add('has-glide');
      function move() {
        var on = $('.on', group);
        if (!on) { glide.style.opacity = '0'; return; }
        glide.style.opacity = '1';
        glide.style.width = on.offsetWidth + 'px';
        glide.style.transform = 'translateX(' + on.offsetLeft + 'px)';
      }
      group.addEventListener('click', function () { requestAnimationFrame(move); });
      window.addEventListener('resize', move);
      requestAnimationFrame(move);
    });

    /* Bencho: drag/fling testimonials, spring back under threshold */
    $$('.testimonial-carousel').forEach(function (wrap) {
      var track = $('.carousel-track', wrap), status = $('.carousel-status', wrap);
      if (!track) return;
      var startX = null, dx = 0, base = '';
      wrap.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        startX = e.clientX; dx = 0; base = track.style.transform;
        wrap.classList.add('dragging');
      });
      wrap.addEventListener('pointermove', function (e) {
        if (startX === null) return;
        dx = e.clientX - startX;
        track.style.transform = base + ' translateX(' + dx + 'px) rotate(' + dx / 60 + 'deg)';
      });
      function end(cancelled) {
        if (startX === null) return;
        wrap.classList.remove('dragging');
        var btn = !cancelled && dx < -56 ? $('.carousel-next', wrap) : !cancelled && dx > 56 ? $('.carousel-prev', wrap) : null;
        track.style.transform = base; /* spring back via CSS transition */
        if (btn) { wrap.dataset.dragHandled = String(Date.now()); btn.click(); } /* ui.js owns index/status; flag stops its touch-swipe double-advancing */
        startX = null; dx = 0;
      }
      wrap.addEventListener('pointerup', function () { end(false); });
      wrap.addEventListener('pointercancel', function () { end(true); });
      void status;
    });

    /* beUI: morphing accordion icon via CSS; native details toggle (iOS-safe) */

    /* Transitions.dev: price number pop + error shake + badge pop */
    var total = $('#total');
    if (total && !reduced) new MutationObserver(function () {
      total.classList.remove('t-pop'); void total.offsetWidth; total.classList.add('t-pop');
    }).observe(total, { childList: true, characterData: true, subtree: true });
    if (!reduced) new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        var el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        var field = el && el.closest ? el.closest('.field, label, div') : null;
        var input = field && $('input[aria-invalid="true"]', field);
        if (input) { input.classList.remove('t-shake'); void input.offsetWidth; input.classList.add('t-shake'); }
      });
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
    var badge = $('.price-box .star-border');
    if (badge && !reduced && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en, io) {
        if (en[0].isIntersecting) { badge.classList.add('t-badge-pop'); io.disconnect(); }
      }, { threshold: 0.6 }).observe(badge);
    }
    /* text-states swap on limiter chip */
    var chip = $('.limiter-chip strong');
    if (chip && !reduced) new MutationObserver(function () {
      chip.classList.remove('t-swap'); void chip.offsetWidth; chip.classList.add('t-swap');
    }).observe(chip, { childList: true, characterData: true });

    /* Kobra: toast stack swipe-dismiss */
    new MutationObserver(function () {
      $$('.toast').forEach(function (t) {
        if (t.dataset.swipe) return; t.dataset.swipe = '1';
        var x0 = null;
        t.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
        t.addEventListener('pointermove', function (e) {
          if (x0 !== null) t.style.transform = 'translateX(' + (e.clientX - x0) + 'px)';
        });
        t.addEventListener('pointerup', function (e) {
          if (x0 !== null && Math.abs(e.clientX - x0) > 64) {
            t.style.transition = 'opacity 150ms ease-out,transform 150ms ease-out';
            t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 160);
          } else t.style.transform = '';
          x0 = null;
        });
      });
    }).observe(document.body, { childList: true, subtree: true });

    /* Kobra: command-menu style blog search ( / or Cmd/Ctrl+K ) */
    var search = $('#guideSearch');
    if (search) {
      var wrap = search.closest('.search-wrap');
      if (wrap && !$('.cmd-kbd', wrap)) {
        var kbd = document.createElement('span');
        kbd.className = 'cmd-kbd'; kbd.setAttribute('aria-hidden', 'true');
        kbd.textContent = /Mac|iPhone/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
        wrap.appendChild(kbd);
      }
      document.addEventListener('keydown', function (e) {
        var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
        if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
          e.preventDefault(); search.focus(); search.scrollIntoView({ block: 'center' });
        }
      });
    }

    /* Libraries.dev: thinking orb while quiz result is building */
    var gateBtn = $('#showResultBtn');
    if (gateBtn && !reduced) gateBtn.addEventListener('click', function () {
      if (!$('.thinking-orb', gateBtn)) {
        var orb = document.createElement('span');
        orb.className = 'thinking-orb'; orb.setAttribute('aria-hidden', 'true');
        gateBtn.insertBefore(orb, gateBtn.firstChild);
      }
    });

    /* Funnel result fallback: count-ups + rim bar without GSAP */
    var resultEl = $('#result');
    if (resultEl && typeof window.gsap === 'undefined') {
      new MutationObserver(function () {
        if (resultEl.hidden) return;
        $$('[data-count]', resultEl).forEach(function (el) {
          var target = parseFloat(el.getAttribute('data-count')) || 0;
          if (reduced || !el.animate) { el.textContent = target; return; }
          var t0 = null;
          function tick(t) {
            if (!t0) t0 = t;
            var k = Math.min(1, (t - t0) / 1000);
            el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)) * 10) / 10;
            if (k < 1) requestAnimationFrame(tick); else el.textContent = target;
          }
          requestAnimationFrame(tick);
        });
        $$('[data-rim-fill]', resultEl).forEach(function (el) {
          el.style.transform = 'scaleX(' + ((parseFloat(el.getAttribute('data-rim-fill')) || 0) / 100) + ')';
        });
      }).observe(resultEl, { attributes: true, attributeFilter: ['hidden'] });
    }
    if (resultEl && reduced) {
      new MutationObserver(function () {
        if (resultEl.hidden) return;
        $$('[data-count]', resultEl).forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
        $$('[data-rim-fill]', resultEl).forEach(function (el) {
          el.style.transform = 'scaleX(' + ((parseFloat(el.getAttribute('data-rim-fill')) || 0) / 100) + ')';
        });
      }).observe(resultEl, { attributes: true, attributeFilter: ['hidden'] });
    }

    /* Parents page: scroll-reveal sections + summary card */
    if (document.body.classList.contains('parents-page')) {
      var bits = $$('.fv3-parents > .fv3-card, .fv3-parents > .fv3-price, .fv3-parents > .fv3-faq, .fv3-hero > *');
      bits.forEach(function (el) { el.classList.add('funnel-reveal'); });
      if (reduced || !('IntersectionObserver' in window)) {
        bits.forEach(function (el) { el.classList.add('in'); });
      } else {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en, i) {
            if (en.isIntersecting) {
              en.target.style.transitionDelay = (Math.min(i, 4) * 60) + 'ms';
              en.target.classList.add('in');
              io.unobserve(en.target);
            }
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        bits.forEach(function (el) { io.observe(el); });
      }
      var summary = $('#resultSummary');
      if (summary && !summary.hidden && !reduced && summary.animate) {
        summary.animate([{ opacity: 0, transform: 'translateY(24px) scale(.98)' }, { opacity: 1, transform: 'none' }],
          { duration: 650, delay: 150, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
      }
    }

    /* EvilCharts: draw when chart enters viewport */
    $$('.evil-chart').forEach(function (chart) {
      if (reduced || !('IntersectionObserver' in window)) { chart.classList.add('ec-in'); return; }
      new IntersectionObserver(function (en, io) {
        if (en[0].isIntersecting) { chart.classList.add('ec-in'); io.disconnect(); }
      }, { threshold: 0.4 }).observe(chart);
    });
  });
})();
