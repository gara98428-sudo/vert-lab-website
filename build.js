// VERT LAB builder — /build.html
// Pre-fills from the quiz (localStorage) or URL params, shows live totals,
// and starts Stripe Checkout via /api/checkout. The total is recalculated
// server-side — the client total is display only, never trusted.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var UI = window.VERTLAB_UI || {};
  var quiz = VERTLAB.loadQuiz();
  var params = VERTLAB.params();
  var filled = false;
  ['position', 'ageBand', 'days', 'equipment', 'jumpLevel', 'pain'].forEach(function (k) {
    var v = quiz[k] || params[k];
    if (k === 'ageBand' && v === '16-18') v = '16-17'; // legacy band: treat as under 18
    if (v && $(k)) { $(k).value = v; filled = true; }
  });
  if (quiz.pain && quiz.pain !== 'No') { $('limiter').value = 'Recovery'; filled = true; }
  if (quiz.limiter) { $('limiter').value = quiz.limiter; filled = true; }
  if (filled) $('prefillNote').hidden = false;

  /* Smart defaults extended (#8): remember name + add-ons on return.
     Never stores payment details — name and tick-boxes only. */
  var BUILD_KEY = 'vertlab_build_draft';
  function loadDraft() { try { return JSON.parse(localStorage.getItem(BUILD_KEY) || '{}'); } catch (e) { return {}; } }
  function saveDraft() {
    try {
      localStorage.setItem(BUILD_KEY, JSON.stringify({
        name: $('name').value.trim(),
        addStrength: $('addStrength').checked,
        addNutrition: $('addNutrition').checked,
        goals: $('goals').value.trim()
      }));
    } catch (e) {}
  }
  var draft = loadDraft();
  if (draft.name && !$('name').value) $('name').value = draft.name;
  if (draft.goals && !$('goals').value) $('goals').value = draft.goals;
  if (draft.addStrength) $('addStrength').checked = true;
  if (draft.addNutrition) $('addNutrition').checked = true;
  if ((draft.name || draft.addStrength || draft.addNutrition) && UI.toast) {
    setTimeout(function () { UI.toast('Welcome back — your answers were saved'); }, 600);
  }
  ['name', 'goals'].forEach(function (id) { $(id).addEventListener('input', saveDraft); });

  /* Inline validation (#3) */
  if (UI.wireValidation) UI.wireValidation($('name'), { required: true, label: 'your first name' });

  /* Live preview (#2) — wording mirrors the real programme structure:
     2-5 sessions, 30-50 min, limiter-led, pain swaps, deload week 4. */
  var WEEK_SHAPES = {
    '2': ['Session 1 — strength + landing quality', 'Session 2 — jumps + single-leg strength'],
    '3': ['Tue — power and landing', 'Thu — jumps + strength', 'Sat — game prep jumps'],
    '4': ['Mon — strength', 'Tue — power and landing', 'Thu — jumps + single-leg work', 'Sat — game prep jumps'],
    '5': ['Mon — strength', 'Tue — power and landing', 'Wed — mechanics and approach work', 'Thu — jumps + single-leg work', 'Sat — game prep jumps']
  };
  function preview() {
    var days = $('days').value;
    var equipment = $('equipment').value;
    var position = $('position').value;
    var limiter = $('limiter').value || quiz.limiter || '';
    var pain = $('pain').value;
    var equipText = equipment === 'None' ? 'no gym needed' : equipment === 'Dumbbells' ? 'dumbbells only' : 'full gym';
    var line = days + ' sessions a week · 30–50 minutes each · ' + equipText;
    if (limiter) line += ' · Built for a ' + limiter + ' limiter';
    $('previewLine').textContent = line;
    var items = (WEEK_SHAPES[days] || WEEK_SHAPES['3']).slice();
    items.push('Built for a ' + position.toLowerCase() + ' · jump level: ' + $('jumpLevel').value.toLowerCase());
    if (pain && pain !== 'No') items.push(pain + ' pain noted — high-impact work swapped for lower-impact progressions, with clear stop rules');
    if ($('addStrength').checked) items.push('Strength add-on included — extra strength sessions across the six weeks');
    if ($('addNutrition').checked) items.push('Nutrition Tracker included — simple daily tracker inside your programme');
    items.push('Week 4 deloads, week 6 peaks for an honest retest');
    $('previewList').innerHTML = items.map(function (t) {
      return '<li>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</li>';
    }).join('');
  }
  ['position', 'ageBand', 'days', 'equipment', 'jumpLevel', 'limiter', 'pain', 'addStrength', 'addNutrition']
    .forEach(function (id) { $(id).addEventListener('change', preview); });
  preview();

  /* Under-18 parent/guardian confirmation (direct /build visits included). */
  function parentGate() {
    var under18 = $('ageBand').value === '13-15' || $('ageBand').value === '16-17';
    $('parentConfirm').hidden = !under18;
    return under18;
  }
  $('ageBand').addEventListener('change', parentGate);
  parentGate();

  var lastTotalText = '';
  var lastPence = null;
  var rollRaf = null;
  function rollTotal(fromP, toP) {
    // Price ROLLS to the new total (300ms, interruptible), never jumps.
    if (rollRaf) cancelAnimationFrame(rollRaf);
    var el = $('total');
    var stickyEl = $('stickyTotal');
    if (UI.reducedMotion || fromP === null || fromP === toP) {
      el.textContent = VERTLAB.fmt(toP);
      if (stickyEl) stickyEl.textContent = VERTLAB.fmt(toP);
      return;
    }
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var t = Math.min(1, (ts - start) / 300);
      var eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      var shown = VERTLAB.fmt(Math.round(fromP + (toP - fromP) * eased));
      el.textContent = shown;
      if (stickyEl) stickyEl.textContent = shown;
      if (t < 1) rollRaf = requestAnimationFrame(frame);
      else rollRaf = null;
    }
    rollRaf = requestAnimationFrame(frame);
  }
  function total() {
    var p = VERTLAB.totalPence($('addStrength').checked, $('addNutrition').checked);
    var text = VERTLAB.fmt(p);
    rollTotal(lastPence, p);
    lastPence = p;
    lastTotalText = text;
    if (!$('payBtn').dataset.busy) $('payBtn').textContent = 'Pay ' + text;
    var stickyTotal = $('stickyTotal');
    var stickyBtn = $('stickyPayBtn');
    if (stickyTotal && !rollRaf) stickyTotal.textContent = text;
    if (stickyBtn && !stickyBtn.dataset.busy) stickyBtn.textContent = 'Pay ' + text;
    // Honest founding line in the sticky bar, from the live offer only.
    var offer = VERTLAB.offer ? VERTLAB.offer() : null;
    var sub = $('stickySub');
    if (sub) {
      sub.textContent = offer && offer.founding && offer.remaining !== null && offer.remaining !== undefined
        ? 'Founding price · one-off'
        : 'One-off · no subscription';
    }
    return p;
  }
  ['addStrength', 'addNutrition'].forEach(function (id) {
    $(id).addEventListener('change', function () {
      total(); saveDraft();
      var tile = $(id).closest ? $(id).closest('.addon') : null;
      if (tile && tile.animate && !UI.reducedMotion) {
        tile.animate([
          { transform: 'scale(.98)' },
          { transform: 'scale(1.015)', offset: 0.55 },
          { transform: 'scale(1)' }
        ], { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' });
      }
    });
  });
  document.addEventListener('vertlab:offer', total);
  total();

  /* Sticky pay bar (#1): visible until the real pay button is on screen. */
  var stickyPay = $('stickyPay');
  if (stickyPay) {
    document.body.classList.add('has-sticky-pay');
    $('stickyPayBtn').addEventListener('click', function () {
      if (typeof $('buildForm').requestSubmit === 'function') $('buildForm').requestSubmit();
      else $('payBtn').click();
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          stickyPay.classList.toggle('sticky-hidden', en.isIntersecting);
        });
      }, { threshold: 0.4 });
      io.observe($('payBtn'));
    }
  }

  $('buildForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('name').value.trim();
    if (UI.validateField && !UI.validateField($('name'), { required: true, label: 'your first name' })) {
      $('name').focus();
      $('name').scrollIntoView({ behavior: UI.reducedMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (!name) { $('payNote').textContent = 'Please add your first name.'; $('name').focus(); return; }
    if (!$('ageBand').value) { $('payNote').textContent = 'Please select your age band.'; $('ageBand').focus(); $('ageBand').scrollIntoView({ behavior: UI.reducedMotion ? 'auto' : 'smooth', block: 'center' }); return; }
    if (parentGate() && !$('parentConfirmBox').checked) {
      $('payNote').textContent = 'Under 18: please tick that a parent/guardian is involved in this purchase.';
      $('parentConfirmBox').focus();
      $('parentConfirm').scrollIntoView({ behavior: UI.reducedMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    var payload = {
      name: name, position: $('position').value, ageBand: $('ageBand').value,
      days: parseInt($('days').value, 10), equipment: $('equipment').value,
      jumpLevel: $('jumpLevel').value, limiter: $('limiter').value || null,
      pain: $('pain').value,
      goals: $('goals').value.trim(),
      heightCm: quiz.heightCm || '', standingReachCm: quiz.standingReachCm || '', jumpReachCm: quiz.jumpReachCm || '',
      jumpStyle: quiz.jumpStyle || '', approachGain: quiz.approachGain || '', trainingHistory: quiz.trainingHistory || '',
      strengthMarker: quiz.strengthMarker || '', ankleMobility: quiz.ankleMobility || '', landing: quiz.landing || '',
      schedule: quiz.schedule || '', goal: quiz.goal || '',
      addStrength: $('addStrength').checked,
      addNutrition: $('addNutrition').checked, utm: VERTLAB.utm(), leadEmail: quiz.email || ''
    };
    VERTLAB.saveQuiz(Object.assign({}, quiz, { position: payload.position, ageBand: payload.ageBand, days: String(payload.days), equipment: payload.equipment, jumpLevel: payload.jumpLevel, pain: payload.pain }));
    saveDraft();
    var done = UI.buttonProgress ? UI.buttonProgress($('payBtn'), 'Starting secure checkout…') : null;
    if (!done) { $('payBtn').disabled = true; $('payBtn').textContent = 'Starting secure checkout…'; }
    var stickyBtn = $('stickyPayBtn');
    if (stickyBtn) stickyBtn.disabled = true;
    $('payNote').textContent = '';
    if (window.VERTLAB) VERTLAB.track('checkout_start', { value_pence: VERTLAB.totalPence($('addStrength').checked, $('addNutrition').checked), currency: 'GBP' }); fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j.url) {
          if (done) done('Checkout ready');
          location.href = res.j.url;
          return;
        }
        throw new Error(res.j.error || 'Checkout could not start.');
      })
      .catch(function (err) {
        if (UI.buttonReset) UI.buttonReset($('payBtn'));
        $('payBtn').disabled = false; total();
        if (stickyBtn) stickyBtn.disabled = false;
        $('payNote').textContent = 'Checkout could not start: ' + err.message + ' Please try again, or email support@vertlab.co.uk.';
      });
  });
})();
