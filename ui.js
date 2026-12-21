// VERT LAB UI layer — vanilla, phone-first, reduced-motion aware.
// Enhances only: every page works with this file absent.
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Toast stack (#19): cap 3, older shrink, aria-live ---------- */
  var toastWrap = null;
  function toast(message) {
    if (!toastWrap) {
      toastWrap = document.createElement('div');
      toastWrap.className = 'toast-stack';
      toastWrap.setAttribute('aria-live', 'polite');
      toastWrap.setAttribute('aria-atomic', 'false');
      document.body.appendChild(toastWrap);
    }
    while (toastWrap.children.length >= 3) toastWrap.removeChild(toastWrap.firstChild);
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastWrap.appendChild(el);
    $$('.toast', toastWrap).forEach(function (t, i, all) {
      t.classList.toggle('toast-older', i < all.length - 1);
    });
    requestAnimationFrame(function () { el.classList.add('toast-in'); });
    setTimeout(function () {
      el.classList.remove('toast-in');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, reduced ? 0 : 250);
    }, 3400);
  }

  /* ---------- Button progress + drawn tick (#9) ---------- */
  var TICK = '<svg class="tick-draw" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12.5 L9.5 18 L20 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function buttonProgress(btn, label) {
    if (!btn || btn.dataset.busy) return function () {};
    btn.dataset.busy = '1';
    btn.dataset.label = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('btn-progress');
    btn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span>' + esc(label || 'Working…');
    return function done(finalLabel) {
      btn.classList.remove('btn-progress');
      btn.classList.add('btn-done');
      btn.innerHTML = TICK + esc(finalLabel || 'Done');
      // Caller decides whether to re-enable (checkout navigates away).
    };
  }
  function buttonReset(btn) {
    if (!btn) return;
    delete btn.dataset.busy;
    btn.disabled = false;
    btn.classList.remove('btn-progress', 'btn-done');
    if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
  }

  /* ---------- Inline validation (#3) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function fieldMsg(input) {
    var id = input.id + 'Msg';
    var msg = document.getElementById(id);
    if (!msg) {
      msg = document.createElement('p');
      msg.id = id;
      msg.className = 'field-msg';
      msg.setAttribute('role', 'status');
      input.parentNode.appendChild(msg);
    }
    var described = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (described.indexOf(id) === -1) { described.push(id); input.setAttribute('aria-describedby', described.join(' ')); }
    return msg;
  }
  // rules: {required, email, label, optional}
  function validateField(input, rules) {
    if (!input) return true;
    rules = rules || {};
    var v = input.value.trim();
    var msg = fieldMsg(input);
    var error = '';
    if (!v && rules.required) error = 'Please add ' + (rules.label || 'this field') + '.';
    else if (v && rules.email && !EMAIL_RE.test(v)) error = 'That email looks incomplete — check for an @ and a domain, like name@example.com.';
    else if (v && rules.minLength && v.length < rules.minLength) error = 'Please add a little more detail.';
    if (error) {
      msg.textContent = error;
      msg.className = 'field-msg field-error';
      input.setAttribute('aria-invalid', 'true');
      input.classList.add('input-invalid');
      input.classList.remove('input-valid');
      return false;
    }
    if (v) {
      msg.innerHTML = '<span class="field-tick" aria-hidden="true">✓</span> Looks good.';
      msg.className = 'field-msg field-ok';
      input.classList.add('input-valid');
    } else {
      msg.textContent = '';
      msg.className = 'field-msg';
      input.classList.remove('input-valid');
    }
    input.removeAttribute('aria-invalid');
    input.classList.remove('input-invalid');
    return true;
  }
  function wireValidation(input, rules) {
    if (!input) return;
    input.addEventListener('blur', function () { validateField(input, rules); });
    input.addEventListener('input', function () {
      // Clear the error as they fix it; don't nag mid-typing otherwise.
      if (input.getAttribute('aria-invalid') === 'true') validateField(input, rules);
    });
  }

  window.VERTLAB_UI = {
    reducedMotion: reduced,
    toast: toast,
    buttonProgress: buttonProgress,
    buttonReset: buttonReset,
    validateField: validateField,
    wireValidation: wireValidation,
    tickSvg: TICK
  };

  document.addEventListener('DOMContentLoaded', function () {
    var path = location.pathname.replace(/\/$/, '') || '/';
    var isGuide = !!$('.article') && path !== '/blog';
    var isBlogIndex = path === '/blog';

    /* ---------- Header shrink (#13) + nav active underline sweep (#15)
       + mobile menu as bottom sheet (#20) growing from button (#21) ---------- */
    var header = $('header.site');
    if (header) {
      var onScroll = function () { header.classList.toggle('header-shrunk', window.scrollY > 120); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    var navLinks = $('.nav-links');
    if (navLinks) {
      var links = $$('a', navLinks).filter(function (a) { return !a.classList.contains('btn'); });
      var active = null;
      links.forEach(function (a) {
        var href = a.getAttribute('href') || '';
        var match = (href === path) ||
          (href === '/how-to-jump-higher' && /jump|dunk|plyometric/.test(path) && path !== '/blog') ||
          (href === '/blog' && path.indexOf('/blog') === 0) ||
          (href === '#pricing' && location.hash === '#pricing') ||
          (href === '#faq' && location.hash === '#faq');
        a.classList.add('nav-link');
        if (match && !active) active = a;
      });
      var underline = document.createElement('span');
      underline.className = 'nav-underline';
      underline.setAttribute('aria-hidden', 'true');
      navLinks.appendChild(underline);
      function moveUnderline(a) {
        if (!a || window.innerWidth <= 720) { underline.style.opacity = '0'; return; }
        var navRect = navLinks.getBoundingClientRect();
        var r = a.getBoundingClientRect();
        underline.style.opacity = '1';
        underline.style.width = r.width + 'px';
        underline.style.transform = 'translateX(' + (r.left - navRect.left) + 'px)';
      }
      if (active) { active.classList.add('nav-active'); active.setAttribute('aria-current', 'page'); }
      requestAnimationFrame(function () { moveUnderline(active); });
      links.forEach(function (a) {
        a.addEventListener('mouseenter', function () { moveUnderline(a); });
        a.addEventListener('focus', function () { moveUnderline(a); });
      });
      navLinks.addEventListener('mouseleave', function () { moveUnderline(active); });
      window.addEventListener('resize', function () { moveUnderline(active); });

      // Mobile menu button (labelled, #22) + bottom sheet (#20/#21)
      var nav = $('.nav');
      if (nav && links.length > 2) {
        var menuBtn = document.createElement('button');
        menuBtn.type = 'button';
        menuBtn.className = 'menu-btn';
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.setAttribute('aria-controls', 'mobileMenu');
        menuBtn.innerHTML = '<span class="menu-icon" aria-hidden="true"></span>Menu';
        nav.appendChild(menuBtn);
        document.body.classList.add('js-menu');
        navLinks.id = navLinks.id || 'mobileMenu';
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'sheet-close';
        closeBtn.textContent = 'Close menu';
        navLinks.insertBefore(closeBtn, navLinks.firstChild);
        var scrim = document.createElement('div');
        scrim.className = 'sheet-scrim';
        scrim.hidden = true;
        document.body.appendChild(scrim);
        function setMenu(open) {
          document.body.classList.toggle('menu-open', open);
          menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
          scrim.hidden = !open;
          if (open) {
            var r = menuBtn.getBoundingClientRect();
            navLinks.style.transformOrigin = (r.left + r.width / 2) + 'px ' + r.bottom + 'px';
            closeBtn.focus();
          } else { menuBtn.focus(); }
        }
        menuBtn.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
        closeBtn.addEventListener('click', function () { setMenu(false); });
        scrim.addEventListener('click', function () { setMenu(false); });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
        });
        // Drag-to-dismiss on the sheet handle area
        var startY = null;
        navLinks.addEventListener('touchstart', function (e) {
          if (window.innerWidth > 720 || !document.body.classList.contains('menu-open')) return;
          startY = e.touches[0].clientY;
        }, { passive: true });
        navLinks.addEventListener('touchmove', function (e) {
          if (startY === null) return;
          var dy = e.touches[0].clientY - startY;
          if (dy > 0) navLinks.style.transform = 'translateY(' + dy + 'px)';
        }, { passive: true });
        navLinks.addEventListener('touchend', function (e) {
          if (startY === null) return;
          var dy = e.changedTouches[0].clientY - startY;
          navLinks.style.transform = '';
          startY = null;
          if (dy > 90) setMenu(false);
        });
      }
    }

    /* ---------- Sticky action bars (#1) ---------- */
    function watchHide(bar, targets) {
      if (!bar || !('IntersectionObserver' in window)) return;
      var visible = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { visible[targets.indexOf(en.target)] = en.isIntersecting; });
        var any = Object.keys(visible).some(function (k) { return visible[k]; });
        bar.classList.toggle('sticky-hidden', any);
        bar.setAttribute('aria-hidden', any ? 'true' : 'false');
        if (any) bar.setAttribute('tabindex', '-1'); else bar.removeAttribute('tabindex');
      }, { threshold: 0.35 });
      targets.forEach(function (t) { if (t) io.observe(t); });
    }
    // Homepage existing sticky CTA: hide while a primary CTA is on screen.
    var homeSticky = $('.sticky-cta');
    if (homeSticky) watchHide(homeSticky, $$('.hero-actions .btn, .price-box .btn'));
    // Guide/blog pages: sticky free-taster bar.
    if ((isGuide || isBlogIndex) && !homeSticky) {
      var bar = document.createElement('a');
      bar.className = 'sticky-cta sticky-guide';
      bar.href = '/test';
      bar.textContent = 'Get your free taster';
      document.body.appendChild(bar);
      document.body.classList.add('has-sticky-bar');
      watchHide(bar, $$('.callout .btn'));
    }

    /* ---------- FAQ accordion glide, one open at a time (#10) ---------- */
    $$('details').forEach(function (d) {
      var summary = $('summary', d);
      if (!summary) return;
      summary.addEventListener('click', function (e) {
        if (reduced) {
          // Still enforce one-open, instantly.
          if (!d.open) $$('details[open]').forEach(function (o) { if (o !== d) o.open = false; });
          return;
        }
        e.preventDefault();
        if (d.open) {
          var h = d.offsetHeight;
          d.style.height = h + 'px';
          requestAnimationFrame(function () { d.style.height = summary.offsetHeight + 'px'; });
          setTimeout(function () { d.open = false; d.style.height = ''; }, 260);
        } else {
          $$('details[open]').forEach(function (o) { if (o !== d) o.open = false; });
          d.open = true;
          var target = d.offsetHeight;
          d.style.height = summary.offsetHeight + 'px';
          requestAnimationFrame(function () { d.style.height = target + 'px'; });
          setTimeout(function () { d.style.height = ''; }, 280);
        }
      });
    });

    /* ---------- Scroll reveal stagger (#14): JS-added, no-JS stays visible ---------- */
    if (!reduced && 'IntersectionObserver' in window) {
      var revealEls = $$('.card, .price-box, .callout, .steps li');
      revealEls.forEach(function (el, i) {
        el.classList.add('reveal');
        el.style.transitionDelay = Math.min(i, 8) * 40 + 'ms';
      });
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('revealed'); rio.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
      revealEls.forEach(function (el) { rio.observe(el); });
    }

    /* ---------- Spotlight border (#16): desktop fine pointer only ---------- */
    if (finePointer && !reduced) {
      $$('.price-box, .card').forEach(function (el) {
        el.classList.add('spotlight');
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty('--spot-x', ((e.clientX - r.left) / r.width * 100) + '%');
          el.style.setProperty('--spot-y', ((e.clientY - r.top) / r.height * 100) + '%');
        });
      });
    }

    /* ---------- Recently viewed guides (#11) + copy link toast (#19/#22) ---------- */
    var RECENT_KEY = 'vertlab_recent_guides';
    function loadRecent() {
      try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (e) { return []; }
    }
    if (isGuide) {
      var h1 = $('h1');
      var title = h1 ? h1.textContent.trim() : document.title.replace(/\s*\|\s*VERT LAB\s*$/, '');
      var recent = loadRecent().filter(function (r) { return r.url !== path; });
      recent.unshift({ title: title, url: path });
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 6))); } catch (e) {}
      // Copy-link button with a visible label.
      var head = $('.article-head') || h1;
      if (head) {
        var copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'btn secondary btn-small copy-link';
        copyBtn.textContent = 'Copy link to this guide';
        copyBtn.addEventListener('click', function () {
          var url = location.origin + path;
          function done() { toast('Link copied'); }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(done).catch(function () { toast(url); });
          } else { toast(url); }
        });
        head.appendChild(copyBtn);
      }
    }
    function renderRecent(container, excludePath) {
      var items = loadRecent().filter(function (r) { return r.url !== excludePath; }).slice(0, 4);
      if (!items.length || !container) return;
      var sec = document.createElement('section');
      sec.className = 'recent-guides';
      sec.setAttribute('aria-label', 'Guides you read');
      sec.innerHTML = '<h2>Guides you read</h2><ul>' + items.map(function (r) {
        return '<li><a href="' + esc(r.url) + '">' + esc(r.title) + '</a></li>';
      }).join('') + '</ul><button type="button" class="btn secondary btn-small recent-clear">Clear this list</button>';
      container.appendChild(sec);
      $('.recent-clear', sec).addEventListener('click', function () {
        try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
        sec.remove();
        toast('Recently viewed guides cleared');
      });
    }
    if (isBlogIndex) renderRecent($('.article') || $('main'), null);
    if (isGuide) renderRecent($('.article') || $('main'), path);

    /* ---------- Blog search + filter (#5/#6/#24) ---------- */
    var postList = $('.post-list');
    var searchInput = $('#guideSearch');
    if (postList && searchInput) {
      var cards = $$('.card', postList);
      var chips = $$('.filter-chip');
      var noResults = $('#noResults');
      var activeTopic = 'all';
      var SYNONYMS = {
        plyo: 'plyometric', plyos: 'plyometric', knee: 'knee pain', knees: 'knee pain',
        dunk: 'dunk rim', dunking: 'dunk rim', teen: 'teens youth', teens: 'teens youth',
        home: 'home no equipment', gym: 'gym equipment dumbbell', noequipment: 'no equipment bodyweight',
        form: 'technique mechanics form', technique: 'technique mechanics form',
        stuck: 'plateau improving', plateau: 'plateau improving', sore: 'pain recovery',
        rest: 'recovery sleep', sleep: 'recovery sleep', food: 'nutrition protein',
        measure: 'measure test reach', test: 'test measure limiter'
      };
      function levenshtein(a, b) {
        if (Math.abs(a.length - b.length) > 2) return 99;
        var prev = [], i, j;
        for (j = 0; j <= b.length; j++) prev[j] = j;
        for (i = 1; i <= a.length; i++) {
          var cur = [i];
          for (j = 1; j <= b.length; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          }
          prev = cur;
        }
        return prev[b.length];
      }
      function scoreCard(card, terms) {
        var title = (card.getAttribute('data-title') || '').toLowerCase();
        var keys = (card.getAttribute('data-keywords') || '').toLowerCase();
        var topic = (card.getAttribute('data-topic') || '').toLowerCase();
        var hayWords = (title + ' ' + keys + ' ' + topic).split(/[^a-z0-9]+/).filter(Boolean);
        var score = 0;
        for (var t = 0; t < terms.length; t++) {
          var term = terms[t];
          if (!term) continue;
          if (title.indexOf(term) !== -1) score += 10;
          else if (keys.indexOf(term) !== -1) score += 6;
          else if (topic.indexOf(term) !== -1) score += 4;
          else {
            var fuzzy = hayWords.some(function (w) {
              return w.indexOf(term) === 0 || term.indexOf(w) === 0 ||
                (term.length >= 4 && levenshtein(term, w) <= 1);
            });
            if (fuzzy) score += 3; else return -1;
          }
        }
        return score;
      }
      function applyFilter() {
        var raw = searchInput.value.trim().toLowerCase();
        var terms = raw ? raw.split(/\s+/) : [];
        // Expand synonyms into extra OR-terms scored alongside.
        var expanded = [];
        terms.forEach(function (t) {
          expanded.push(t);
          if (SYNONYMS[t]) expanded = expanded.concat(SYNONYMS[t].split(/\s+/));
        });
        // FLIP: record positions before change.
        var first = new Map();
        if (!reduced) cards.forEach(function (c) { if (!c.hidden) first.set(c, c.getBoundingClientRect()); });
        var scored = cards.map(function (card, idx) {
          var topicOk = activeTopic === 'all' || card.getAttribute('data-topic') === activeTopic;
          var s = terms.length ? Math.max(scoreCard(card, terms), scoreCard(card, expanded.slice(0, terms.length + 2))) : 0;
          // Synonym-only matches: score each synonym group as alternatives.
          if (terms.length && s < 0) {
            var alt = terms.map(function (t) { return SYNONYMS[t] ? SYNONYMS[t].split(/\s+/)[0] : t; });
            s = scoreCard(card, alt);
          }
          return { card: card, idx: idx, show: topicOk && s >= 0, score: s };
        });
        scored.sort(function (a, b) { return (b.score - a.score) || (a.idx - b.idx); });
        var shown = 0;
        scored.forEach(function (r) {
          r.card.hidden = !r.show;
          if (r.show) { shown++; postList.appendChild(r.card); }
        });
        if (noResults) noResults.hidden = shown !== 0;
        var count = $('#searchCount');
        if (count) count.textContent = raw || activeTopic !== 'all'
          ? shown + (shown === 1 ? ' guide found' : ' guides found') : '';
        // FLIP play.
        if (!reduced) {
          cards.forEach(function (c) {
            if (c.hidden || !first.has(c)) return;
            var last = c.getBoundingClientRect();
            var dx = first.get(c).left - last.left;
            var dy = first.get(c).top - last.top;
            if (dx || dy) {
              c.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
              c.style.transition = 'none';
              requestAnimationFrame(function () {
                c.style.transition = 'transform .35s cubic-bezier(.22,1,.36,1)';
                c.style.transform = '';
                setTimeout(function () { c.style.transition = ''; }, 380);
              });
            }
          });
        }
      }
      searchInput.addEventListener('input', applyFilter);
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('chip-active'); c.setAttribute('aria-pressed', 'false'); });
          chip.classList.add('chip-active');
          chip.setAttribute('aria-pressed', 'true');
          activeTopic = chip.getAttribute('data-topic') || 'all';
          applyFilter();
        });
      });
      // Mobile: filters as a bottom sheet (#20) via toggle button if present.
      var filterToggle = $('#filterToggle');
      var filterBar = $('.filter-bar');
      if (filterToggle && filterBar) {
        filterToggle.addEventListener('click', function () {
          var open = filterBar.classList.toggle('filter-open');
          filterToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { filterBar.classList.remove('filter-open'); filterToggle.setAttribute('aria-expanded', 'false'); }
        });
      }
    }

    /* ---------- Testimonials carousel (#17): real supplied reviews only ---------- */
    $$('.testimonial-carousel').forEach(function (wrap) {
      var track = $('.carousel-track', wrap);
      var slides = $$('.carousel-slide', wrap);
      if (!track || slides.length < 2) return;
      var index = 0;
      var prev = $('.carousel-prev', wrap);
      var next = $('.carousel-next', wrap);
      var status = $('.carousel-status', wrap);
      function show(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach(function (s, j) {
          s.classList.toggle('slide-centre', j === index);
          s.classList.toggle('slide-side', j !== index);
          s.setAttribute('aria-hidden', j === index ? 'false' : 'true');
        });
        track.style.transform = 'translateX(calc(50% - ' + (index * 100 + 50) + '%))';
        if (status) status.textContent = 'Review ' + (index + 1) + ' of ' + slides.length;
      }
      if (prev) prev.addEventListener('click', function () { show(index - 1); });
      if (next) next.addEventListener('click', function () { show(index + 1); });
      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') show(index - 1);
        if (e.key === 'ArrowRight') show(index + 1);
      });
      var touchX = null;
      wrap.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
      wrap.addEventListener('touchend', function (e) {
        if (touchX === null) return;
        if (Date.now() - (+wrap.dataset.dragHandled || 0) < 600) { touchX = null; return; } /* motion.js drag already advanced */
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
        touchX = null;
      }, { passive: true });
      show(0);
    });

    /* ---------- Success tick draw (#9) ---------- */
    var tickHost = $('#successTick');
    if (tickHost) tickHost.innerHTML = TICK;

    /* ---------- Offer badge pop (#18) when live count lands ---------- */
    document.addEventListener('vertlab:offer', function (e) {
      if (reduced || !e.detail || e.detail.remaining == null) return;
      $$('[data-offer-line]').forEach(function (el) {
        el.classList.remove('badge-pop');
        void el.offsetWidth;
        el.classList.add('badge-pop');
      });
    });
  });
})();

/* ===== Premium layer: vanilla React Bits ports (20 Dec 2026) =====
   PillNav/GradualBlur, TiltedCard, MagicBento/SpotlightCard pointer light,
   Counter, Carousel dots, LineSidebar TOC, Stepper dots, ClickSpark.
   Transform/opacity only; desktop pointer + reduced-motion guarded. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  document.documentElement.classList.add('js');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  document.addEventListener('DOMContentLoaded', function () {
    /* GradualBlur + reading progress (articles/guides) */
    var blur = document.createElement('div');
    blur.className = 'gradual-blur';
    blur.setAttribute('aria-hidden', 'true');
    blur.dataset.effect = 'GradualBlur';
    document.body.appendChild(blur);
    var article = $('.article');
    var progress = null;
    if (article && location.pathname !== '/blog') {
      progress = document.createElement('div');
      progress.className = 'reading-progress';
      progress.setAttribute('aria-hidden', 'true');
      document.body.appendChild(progress);
    }
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        if (progress) {
          var h = document.documentElement;
          var max = h.scrollHeight - h.clientHeight;
          progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
        }
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* PillNav label + StaggeredMenu label (existing sheet, CSS stagger) */
    var nav = $('header.site .nav, header.site-header');
    if (nav) nav.dataset.effect = 'PillNav GlassSurface';
    var menuBtn = $('.menu-btn');
    if (menuBtn) menuBtn.dataset.effect = 'StaggeredMenu';

    /* TiltedCard: desktop pointer only */
    if (fine && !reduced) {
      $$('.tilt-card').forEach(function (card) {
        card.dataset.effect = 'TiltedCard';
        var raf = null;
        card.addEventListener('pointermove', function (e) {
          if (raf) return;
          raf = requestAnimationFrame(function () {
            raf = null;
            var r = card.getBoundingClientRect();
            var x = (e.clientX - r.left) / r.width;
            var y = (e.clientY - r.top) / r.height;
            card.style.transform = 'rotateX(' + ((0.5 - y) * 7).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 9).toFixed(2) + 'deg)';
            card.style.setProperty('--gx', (x * 100) + '%');
            card.style.setProperty('--gy', (y * 100) + '%');
          });
        });
        card.addEventListener('pointerleave', function () { card.style.transform = ''; });
      });
      /* MagicBento / SpotlightCard pointer light */
      $$('.bento-card, .price-box, .addon').forEach(function (el) {
        if (!el.dataset.effect) el.dataset.effect = el.classList.contains('bento-card') ? 'MagicBento' : 'SpotlightCard';
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
          el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
          el.style.setProperty('--spot-x', ((e.clientX - r.left) / r.width * 100) + '%');
          el.style.setProperty('--spot-y', ((e.clientY - r.top) / r.height * 100) + '%');
        });
      });
    }

    /* Counter: real numbers only, ends on exact value */
    var counters = $$('[data-count]');
    if (counters.length && 'IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          cio.unobserve(en.target);
          var el = en.target;
          var end = parseFloat(el.getAttribute('data-count'));
          var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
          var prefix = el.getAttribute('data-prefix') || '';
          var suffix = el.getAttribute('data-suffix') || '';
          if (reduced || isNaN(end)) { el.textContent = prefix + end.toFixed(decimals) + suffix; return; }
          var start = null;
          function frame(ts) {
            if (!start) start = ts;
            var p = Math.min(1, (ts - start) / 1100);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = prefix + (end * eased).toFixed(decimals) + suffix;
            if (p < 1) requestAnimationFrame(frame);
            else el.textContent = prefix + end.toFixed(decimals) + suffix;
          }
          requestAnimationFrame(frame);
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { el.dataset.effect = 'Counter'; cio.observe(el); });
    }

    /* Carousel dots synced to existing status text */
    $$('.testimonial-carousel').forEach(function (wrap) {
      var slides = $$('.carousel-slide', wrap);
      var status = $('.carousel-status', wrap);
      if (slides.length < 2 || !status) return;
      var dots = document.createElement('div');
      dots.className = 'carousel-dots';
      dots.setAttribute('aria-hidden', 'true');
      slides.forEach(function () { dots.appendChild(document.createElement('button')); });
      wrap.appendChild(dots);
      function sync() {
        var m = /Review (\d+)/.exec(status.textContent || '');
        var idx = m ? parseInt(m[1], 10) - 1 : 0;
        Array.prototype.forEach.call(dots.children, function (d, i) {
          d.className = i === idx ? 'on' : '';
          d.tabIndex = -1;
        });
      }
      new MutationObserver(sync).observe(status, { childList: true, characterData: true, subtree: true });
      sync();
    });

    /* LineSidebar TOC active-section highlight */
    var tocLinks = $$('.toc a[href^="#"]');
    if (tocLinks.length && 'IntersectionObserver' in window) {
      var byId = {};
      tocLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
      var tio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && byId[en.target.id]) {
            tocLinks.forEach(function (a) { a.classList.remove('toc-active'); });
            byId[en.target.id].classList.add('toc-active');
          }
        });
      }, { rootMargin: '-25% 0px -65% 0px' });
      Object.keys(byId).forEach(function (id) {
        var t = document.getElementById(id);
        if (t) tio.observe(t);
      });
    }

    /* Stepper dots for /test, synced from existing step label (logic untouched) */
    var stepLabel = document.getElementById('stepLabel');
    var bar = document.getElementById('bar');
    if (stepLabel && bar) {
      var dotsWrap = document.createElement('div');
      dotsWrap.className = 'stepper-dots';
      dotsWrap.setAttribute('aria-hidden', 'true');
      dotsWrap.dataset.effect = 'Stepper';
      for (var i = 0; i < 6; i++) dotsWrap.appendChild(document.createElement('i'));
      var progressEl = bar.parentNode;
      progressEl.parentNode.insertBefore(dotsWrap, progressEl.nextSibling);
      function syncStepper() {
        var m = /Question (\d+) of (\d+)/.exec(stepLabel.textContent || '');
        var current = m ? parseInt(m[1], 10) : 7;
        Array.prototype.forEach.call(dotsWrap.children, function (d, idx) {
          d.className = idx < current - 1 ? 'done' : (idx === current - 1 ? 'now' : '');
        });
      }
      new MutationObserver(syncStepper).observe(stepLabel, { childList: true, characterData: true, subtree: true });
      syncStepper();
      /* Direction-aware question transitions */
      var quiz = document.getElementById('quiz');
      var direction = 'next';
      document.addEventListener('click', function (e) {
        if (e.target && e.target.id === 'backBtn') direction = 'back';
        else if (e.target && (e.target.id === 'nextBtn' || e.target.classList.contains('opt'))) direction = 'next';
      }, true);
      if (quiz) {
        var quizAnim = null;
        new MutationObserver(function () {
          if (!quiz.firstElementChild || reduced || !quiz.animate) return;
          if (quizAnim) quizAnim.cancel(); // interruptible: never queue behind a step
          var dx = direction === 'back' ? -28 : 28;
          quizAnim = quiz.animate([
            { opacity: 0, transform: 'translateX(' + dx + 'px)' },
            { opacity: 1, transform: 'translateX(0)' }
          ], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' });
          // Options stagger in behind the question (40ms, capped).
          Array.prototype.forEach.call(quiz.querySelectorAll('.opt'), function (opt, i) {
            if (opt.animate) opt.animate([
              { opacity: 0, transform: 'translateY(10px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ], { duration: 260, delay: Math.min(i, 8) * 40, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
          });
        }).observe(quiz, { childList: true });
      }
      var result = document.getElementById('result');
      if (result) {
        new MutationObserver(function () {
          if (!result.hidden) result.classList.add('result-stage');
        }).observe(result, { attributes: true, attributeFilter: ['hidden'] });
      }
    }

    /* Build preview day pills (display only; preview logic untouched) */
    var previewLine = document.getElementById('previewLine');
    var previewDays = document.getElementById('previewDays');
    if (previewLine && previewDays) {
      function syncDays() {
        var m = /^(\d)/.exec(previewLine.textContent || '');
        var days = m ? parseInt(m[1], 10) : 3;
        var labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        previewDays.innerHTML = labels.map(function (d, idx) {
          var on = [0, 1, 3, 5, 2].slice(0, days).indexOf(idx) !== -1;
          return '<span class="' + (on ? 'on' : '') + '">' + d + '</span>';
        }).join('');
      }
      new MutationObserver(syncDays).observe(previewLine, { childList: true, characterData: true, subtree: true });
      syncDays();
    }

    /* ClickSpark: once, success page only */
    var tick = document.getElementById('successTick');
    if (tick && !reduced && location.pathname.indexOf('/success') === 0) {
      setTimeout(function () {
        var r = tick.getBoundingClientRect();
        var canvas = document.createElement('canvas');
        canvas.className = 'click-spark';
        canvas.width = 220; canvas.height = 220;
        canvas.style.left = (r.left + r.width / 2 - 110) + 'px';
        canvas.style.top = (r.top + r.height / 2 - 110) + 'px';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var parts = [];
        for (var i = 0; i < 26; i++) {
          var a = (i / 26) * Math.PI * 2;
          parts.push({ x: 110, y: 110, vx: Math.cos(a) * (1.6 + Math.random() * 2.4), vy: Math.sin(a) * (1.6 + Math.random() * 2.4) });
        }
        var frames = 0;
        (function draw() {
          ctx.clearRect(0, 0, 220, 220);
          ctx.fillStyle = 'rgba(163,230,53,' + Math.max(0, 1 - frames / 42) + ')';
          parts.forEach(function (p) {
            p.x += p.vx; p.y += p.vy; p.vy += 0.045;
            ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
          });
          frames++;
          if (frames < 44) requestAnimationFrame(draw);
          else canvas.remove();
        })();
      }, 450);
    }
  });
})();
