// VERT LAB quiz — /test.html (funnel v3, app-like full-screen flow)
// CRITICAL DESIGN DECISION (fixes the old Lovable bug):
// FLIPPED FUNNEL (27 Dec 2026, his direction): 8 taps, NO email gate.
// The result page IS the checkout page — diagnosis, live 6-week preview
// (Week 1 Day 1 unlocked), add-ons and the £17 unlock posting straight to
// /api/checkout. The free 7-Day Fix is the downsell underneath: only
// then is an email captured (POST /api/quiz, best-effort, one retry).
// /build stays for direct/parent traffic. Under-18s tick parent/guardian
// agreement on the result page. Bio traffic (?start=1 or link-in-bio
// UTMs) drops straight into Question 1.
// Scoring rules are a DRAFT — see README.md, marked [TO CONFIRM].
(function () {
  'use strict';
  var ICONS = {
    bolt: '<path d="M13 2L4.5 13.5H11L9.8 22 19 10h-6.5z"/>',
    wing: '<path d="M3 18c6-1 12-6 15-14-8 1-14 5-15 11z"/><path d="M3 18c3-4 7-7 12-9"/>',
    shield: '<path d="M12 3l7 3v6c0 4.2-3 7.2-7 9-4-1.8-7-4.8-7-9V6z"/>',
    tall: '<path d="M12 21V5"/><path d="M6 10l6-6 6 6"/><path d="M5 21h14"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15 9l-2 6-4-2z"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    dumbbell: '<path d="M7 8v8M17 8v8M3.5 10v4M20.5 10v4M7 12h10"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
    gym: '<path d="M5 21V5a2 2 0 012-2h7a2 2 0 012 2v16"/><path d="M3 21h18"/><path d="M9 7h3M9 11h3M9 15h3"/>',
    rim: '<circle cx="12" cy="9" r="6"/><path d="M8 14l1.5 7M16 14l-1.5 7M9.5 21h5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
    wall: '<path d="M5 21V4"/><path d="M5 8h14M5 13h14M12 4v4M8 8v5M16 13v8"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.6 2.6 0 1112 12v1.5"/><circle cx="12" cy="17.2" r=".4" fill="currentColor"/>',
    dot: '<circle cx="12" cy="12" r="4"/>',
    knee: '<path d="M9 3v7l5 3-1 8"/><circle cx="14" cy="13" r="2.4"/>',
    ankle: '<path d="M9 3v11l8 3"/><circle cx="9" cy="14" r="2.4"/>',
    back: '<path d="M12 3c-2 4 2 6 0 10s2 5 0 8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.dot) + '</svg>';
  }
  var QUESTIONS = [
    { key: 'goal', q: 'The goal?', hint: 'What we are building towards.', options: [
      { v: 'Touch the rim', icon: 'rim' }, { v: 'Dunk', icon: 'bolt' },
      { v: 'Block and rebound', icon: 'shield' }, { v: 'Explosive first step', icon: 'target' } ] },
    { key: 'ageBand', q: 'How old<br>are you?', hint: 'Under-18s involve a parent or guardian.', options: [
      { v: '13-15' }, { v: '16-17' }, { v: '18' }, { v: '19-25' }, { v: '26+' } ] },
    { key: 'days', q: 'How many days<br>can you train?', hint: 'Per week, honestly. Consistency beats volume.', options: [
      { v: '2', sub: 'days a week' }, { v: '3', sub: 'days a week' },
      { v: '4', sub: 'days a week' }, { v: '5', sub: 'days a week' } ] },
    { key: 'equipment', q: 'What equipment<br>do you have?', hint: 'The build uses what you actually have.', options: [
      { v: 'None', icon: 'home', sub: 'Bodyweight only' },
      { v: 'Dumbbells', icon: 'dumbbell', sub: 'At home' },
      { v: 'Full gym', icon: 'gym', sub: 'Weights room access' } ] },
    { key: 'jumpLevel', q: 'How high can<br>you jump now?', hint: 'Best guess is fine. This sets your starting point.', options: [
      { v: 'Can touch the rim', icon: 'rim' }, { v: 'Almost touch the rim', icon: 'target' },
      { v: 'Can touch the wall', icon: 'wall' }, { v: 'Never tested', icon: 'help' } ] },
    { key: 'strengthMarker', q: 'Split squats:<br>reps each leg?', hint: 'Bodyweight, full depth, no stopping. Sets your load.', options: [
      { v: 'Under 8' }, { v: '8-15' }, { v: '16-25' }, { v: '25+ easy' } ] },
    { key: 'approachGain', q: 'Running jump vs<br>standing jump?', hint: 'Approach should add height. Does yours?', options: [
      { v: 'Much higher running' }, { v: 'A bit higher' }, { v: 'Same or lower' }, { v: 'Never compared' } ] },
    { key: 'pain', q: 'Any pain when<br>you jump or land?', hint: 'Pain changes the plan. Be honest here.', options: [
      { v: 'No', icon: 'check', sub: 'Pain-free' }, { v: 'Knees', icon: 'knee' },
      { v: 'Ankles', icon: 'ankle' }, { v: 'Back', icon: 'back' }, { v: 'Other', icon: 'dot' } ] }
  ];
  var FIXES = {
    Strength: { title: 'Split squat', detail: '3 × 8 each leg, lowering for 3 seconds. Keep your chest tall and your front knee tracking over your toes.', starter: ['Day 1 — Split squat + landing practice', 'Day 2 — Single-leg strength', 'Day 3 — Jump + strength combined'] },
    Power: { title: 'Double jumps', detail: '5 × 2 reps. Jump, land, and jump again straight away — no deep dip between jumps. Land soft, knees tracking over toes.', starter: ['Day 1 — Double jumps + landing', 'Day 2 — Quick hops, low volume', 'Day 3 — Double jumps + game jumps'] },
    Mechanics: { title: 'Rapid taps', detail: '3 × 5 reps, hands high. Small, fast jumps off the floor with a quick arm swing — practise jumping tall, not just hard.', starter: ['Day 1 — Rapid taps + arm swing', 'Day 2 — Approach and take-off', 'Day 3 — Rapid taps + rim touches'] },
    Recovery: { title: 'Pain-free movement only', detail: 'No jumping for now. Walk, stretch gently and move only in ways that do not hurt. This is not a diagnosis — if pain keeps coming back, see a qualified professional.', starter: ['Day 1 — Gentle, pain-free movement', 'Day 2 — Walking + mobility', 'Day 3 — Check in: is it settling?'] }
  };
  var EXPLAIN = {
    Strength: 'Your answers point to strength as the main limiter. With limited equipment and fewer training days, single-leg strength gives you the most return.',
    Power: 'Your answers point to power. You can already get up there — turning strength into fast, repeated jumps is the gap.',
    Mechanics: 'Your answers point to mechanics. How you take off and use your arms is likely costing you height.',
    Recovery: 'You reported pain, so recovery comes first. Training through pain is how small problems become long ones.'
  };
  var answers = VERTLAB.loadQuiz() || {};
  var step = -1; // -1 = intro, 0..5 questions, 6 = measure
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : null; }
  function measurements(a) {
    var standing = num(a.standingReachCm), jump = num(a.jumpReachCm), height = num(a.heightCm);
    var ok = standing !== null && jump !== null && standing >= 140 && standing <= 290 && jump >= 160 && jump <= 390 && jump > standing && (jump - standing) >= 5 && (jump - standing) <= 130;
    if (!ok) return null;
    return { standingReachCm: standing, jumpReachCm: jump, heightCm: (height !== null && height >= 120 && height <= 235) ? height : null,
      verticalCm: Math.round((jump - standing) * 10) / 10, rimGapCm: Math.round((305 - jump) * 10) / 10, dunkGapCm: Math.round((320 - jump) * 10) / 10 };
  }
  function parentUrl(result) {
    var m = measurements(answers);
    var q = new URLSearchParams({ utm_source: 'result_share', utm_medium: 'share', utm_campaign: 'send_to_parent', limiter: result });
    if (m) { q.set('vertical', m.verticalCm); q.set('rimGap', m.rimGapCm); }
    if (answers.goal) q.set('goal', answers.goal);
    return location.origin + '/parents?' + q.toString();
  }
  var quizEl = document.getElementById('quiz');
  var bar = document.getElementById('bar');
  var stepLabel = document.getElementById('stepLabel');
  var backBtn = document.getElementById('funnelBack');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stageDir = 1;
  var TOTAL = QUESTIONS.length; // 8 taps, no measure step, no email gate
  var lead = { firstName: '', email: '', parentEmail: null }; // filled only by the free-fix downsell

  function setChrome(frac, label, showBack) {
    bar.style.transform = 'scaleX(' + frac + ')';
    stepLabel.textContent = label;
    if (backBtn) backBtn.hidden = !showBack;
  }
  function animateStage() {
    if (reducedMotion || !quizEl.animate) return;
    var kids = quizEl.querySelectorAll('.fv3-anim');
    kids.forEach(function (el, i) {
      el.animate([
        { opacity: 0, transform: 'translateX(' + (30 * stageDir) + 'px)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'none', filter: 'blur(0)' }
      ], { duration: 460, delay: Math.min(i, 8) * 50, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
    });
  }
  function scrollTop() { window.scrollTo({ top: 0, behavior: 'auto' }); }

  function score(a) {
    // Weighted scoring v2: every answer votes, pain still routes first.
    if (a.pain && a.pain !== 'No') return 'Recovery';
    var s = { Strength: 0, Power: 0, Mechanics: 0 };
    if (a.trainingHistory === 'Never lifted') s.Strength += 3;
    if (a.trainingHistory === 'Bodyweight only') s.Strength += 2;
    if (a.strengthMarker === 'Under 8') s.Strength += 3;
    if (a.strengthMarker === '8-15') s.Strength += 1;
    if (a.strengthMarker === '25+ easy') s.Power += 2;
    if (a.equipment === 'None') s.Strength += 1;
    if (a.approachGain === 'Same or lower') s.Mechanics += 3;
    if (a.approachGain === 'A bit higher') s.Mechanics += 1;
    if (a.ankleMobility === 'Under 5cm') s.Mechanics += 2;
    if (a.landing === 'Knees cave in' || a.landing === 'I stumble') s.Mechanics += 2;
    if (a.landing === 'Loud') s.Power += 1;
    if (a.jumpLevel === 'Can touch the rim') s.Power += 2;
    if (a.trainingHistory === 'Lifting 1+ years') s.Power += 2;
    return Object.keys(s).sort(function (x, y) { return s[y] - s[x]; })[0];
  }

  function introVisual() {
    return '<div class="fv3-intro-visual fv3-anim" aria-hidden="true">' +
      '<svg viewBox="0 0 340 300" class="fv3-hoop">' +
      '<defs><linearGradient id="fv3arc" x1="0" y1="1" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#a3e635" stop-opacity="0"/><stop offset="1" stop-color="#d9f99d"/></linearGradient></defs>' +
      '<g class="fv3-scale">' +
      [60, 110, 160, 210, 260].map(function (y) { return '<line x1="26" y1="' + y + '" x2="44" y2="' + y + '"/>'; }).join('') +
      '<line x1="35" y1="34" x2="35" y2="278" class="fv3-scale-line"/></g>' +
      '<g class="fv3-rimline"><line x1="35" y1="60" x2="300" y2="60"/><text x="48" y="50">RIM · 305cm</text></g>' +
      '<path class="fv3-arc" d="M52 272 C 130 250, 190 150, 252 78" fill="none" stroke="url(#fv3arc)"/>' +
      '<g class="fv3-board"><rect x="258" y="18" width="64" height="46" rx="6"/><rect x="276" y="38" width="28" height="20" rx="3"/></g>' +
      '<ellipse class="fv3-rim" cx="262" cy="66" rx="24" ry="6"/>' +
      '<path class="fv3-net" d="M242 68 L250 98 M262 72 L262 102 M282 68 L274 98 M250 98 L274 98"/>' +
      '<circle class="fv3-ball" cx="52" cy="272" r="13"/>' +
      '<path class="fv3-ball-lines" d="M40 266c7 4 17 4 24 0M52 259v26"/>' +
      '<line class="fv3-floor" x1="20" y1="288" x2="322" y2="288"/>' +
      '</svg></div>';
  }

  function renderIntro() {
    setChrome(0.02, 'Free test', false);
    quizEl.innerHTML =
      '<div class="fv3-intro">' +
      '<p class="fv3-eyebrow fv3-anim">Free · about 60 seconds</p>' +
      '<h2 class="fv3-anim fv3-intro-title">Find what’s<br>limiting<br>your jump.</h2>' +
      introVisual() +
      '<p class="fv3-sub fv3-anim">Eight quick taps. One limiter — and a preview of your custom 6-week build.</p>' +
      '<div class="fv3-limiters fv3-anim" aria-hidden="true"><span>Strength</span><span>Power</span><span>Mechanics</span><span>Recovery</span></div>' +
      '<button type="button" class="btn fv3-cta fv3-anim" id="startBtn">Start free test</button>' +
      '<p class="fv3-trust fv3-anim">No payment for the test · No gym needed · Ages 13+</p>' +
      '<p class="fv3-trust-price fv3-anim">Want the full 6-week build after? <strong><span data-offer-price>£17</span> one-off · No subscription</strong></p>' +
      '</div>';
    animateStage();
    document.getElementById('startBtn').addEventListener('click', function () {
      stageDir = 1; step = 0; render(); scrollTop();
    });
  }

  function render() {
    if (step < 0) { renderIntro(); return; }
    if (step >= QUESTIONS.length) { finishQuiz(); return; }
    var q = QUESTIONS[step];
    setChrome((step + 1) / TOTAL, (step + 1) + ' / ' + TOTAL, true);
    var html = '<div class="fv3-q"><p class="fv3-eyebrow fv3-anim">Question ' + (step + 1) + ' of ' + QUESTIONS.length + '</p>' +
      '<h2 class="fv3-anim">' + q.q + '</h2><p class="fv3-sub fv3-anim">' + q.hint + '</p>' +
      (step === 0 ? '<p class="fv3-q-trust fv3-anim">Free test · Full build <strong><span data-offer-price>£17</span> one-off</strong> · No subscription</p>' : '') +
      '<div class="fv3-options" role="radiogroup" aria-label="' + q.q.replace(/<br>/g, ' ') + '">';
    q.options.forEach(function (opt, i) {
      var sel = answers[q.key] === opt.v;
      // Chip holds an icon, a short numeric value (age/days), or the option
      // number — never the full text, which overflowed the chip on phones.
      var chipText = /^[\d+\-]+$/.test(opt.v) && opt.v.length <= 5 ? opt.v : String(i + 1);
      var chip = opt.icon ? '<span class="fv3-chip">' + icon(opt.icon) + '</span>'
        : '<span class="fv3-chip fv3-chip-num">' + chipText + '</span>';
      var label = opt.icon || opt.sub ? '<span class="fv3-opt-text"><strong>' + opt.v + '</strong>' +
        (opt.sub ? '<small>' + opt.sub + '</small>' : '') + '</span>' : '<span class="fv3-opt-text"><strong>' + opt.v + '</strong></span>';
      html += '<button type="button" class="fv3-opt fv3-anim' + (sel ? ' selected' : '') + '" data-v="' + opt.v.replace(/"/g, '') +
        '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '">' + chip + label +
        '<span class="fv3-check" aria-hidden="true">' + icon('check') + '</span></button>';
    });
    html += '</div></div>';
    quizEl.innerHTML = html;
    animateStage();
    var advancing = false;
    quizEl.querySelectorAll('.fv3-opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (advancing) return;
        advancing = true;
        answers[q.key] = btn.getAttribute('data-v');
        VERTLAB.saveQuiz(answers);
        quizEl.querySelectorAll('.fv3-opt').forEach(function (o) {
          var on = o === btn;
          o.classList.toggle('selected', on);
          o.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        setTimeout(function () { stageDir = 1; step++; render(); scrollTop(); }, reducedMotion ? 60 : 430);
      });
    });
  }

  if (backBtn) backBtn.addEventListener('click', function () {
    stageDir = -1;
    if (step > 0) { step--; render(); }
    else if (step === 0) { step = -1; render(); }
    stageDir = 1; scrollTop();
  });

  function finishQuiz() {
    answers.limiter = score(answers);
    VERTLAB.saveQuiz(answers);
    if (window.VERTLAB) { VERTLAB.track('questionnaire_complete'); VERTLAB.track('test_complete'); }
    showBuilding(function () {
      quizEl.hidden = true;
      showResult();
    });
  }

  // Best-effort save: never throws, never blocks, one silent retry.
  var leadNoteText = '';
  function saveLead(payload) {
    var attempt = 0;
    function tryOnce() {
      attempt++;
      fetch('/api/quiz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          leadNoteText = j.emailSent ? 'Day 0 sent. Check your inbox and spam folder.' : 'Your result is ready. If the Day 0 email does not arrive in a few minutes, check spam or contact support.';
          var note = document.getElementById('downsellNote');
          if (note) note.textContent = leadNoteText;
          if (j.offer && window.VERTLAB) document.dispatchEvent(new CustomEvent('vertlab:offer', { detail: j.offer }));
        })
        .catch(function () { if (attempt < 2) setTimeout(tryOnce, 5000); });
    }
    tryOnce();
  }

  function resultHero(result, m) {
    if (!m) {
      return '<div class="fv3-result-hero"><span class="fv3-badge">' + result + ' limiter</span>' +
        '<p class="fv3-hero-label">Your limiter</p><p class="fv3-hero-word">' + result + '</p>' +
        '<p class="fv3-hero-sub">Train this first and the rest of your build gets easier. Your preview is below.</p></div>';
    }
    var rimPct = Math.max(0, Math.min(100, (m.jumpReachCm / 305) * 100));
    return '<div class="fv3-result-hero"><span class="fv3-badge">' + result + ' limiter</span>' +
      '<p class="fv3-hero-label">Your vertical</p>' +
      '<p class="fv3-hero-num"><b data-count="' + m.verticalCm + '">0</b><small>cm</small></p>' +
      '<p class="fv3-hero-sub">' + m.jumpReachCm + 'cm jump reach − ' + m.standingReachCm + 'cm standing reach</p>' +
      '<div class="fv3-rimbar" role="img" aria-label="Jump reach ' + m.jumpReachCm + ' centimetres against rim height 305 centimetres">' +
      '<div class="fv3-rimtrack"><i data-rim-fill="' + rimPct.toFixed(1) + '"></i><em></em></div>' +
      '<div class="fv3-rimlabels"><span>Your reach ' + m.jumpReachCm + 'cm</span><span>Rim 305cm</span></div></div>' +
      '<div class="fv3-hero-chips">' +
      '<span><b data-count="' + Math.max(0, m.rimGapCm) + '">0</b>cm to rim</span>' +
      '<span><b data-count="' + Math.max(0, m.dunkGapCm) + '">0</b>cm to dunk est.</span>' +
      (answers.goal ? '<span>Goal · ' + answers.goal + '</span>' : '') +
      '</div><p class="fv3-hero-note">Dunk figure is an estimate (~320cm reach), not a promise.</p></div>';
  }

  // Short personalised transition between the last tap and the result,
  // so the custom build feels earned. Lines come from their own answers.
  function showBuilding(done) {
    var equip = answers.equipment === 'None' ? 'No equipment — bodyweight build'
      : answers.equipment === 'Dumbbells' ? 'Dumbbells at home'
      : answers.equipment === 'Full gym' ? 'Full gym access' : 'Your equipment';
    var painLine = answers.pain && answers.pain !== 'No'
      ? answers.pain + ' flagged — landing load adjusted'
      : 'No pain reported';
    var lines = [
      equip,
      (answers.days || '3') + ' days a week · 30–50 min sessions',
      painLine,
      'Goal: ' + (answers.goal || 'jump higher').toLowerCase()
    ];
    quizEl.hidden = false;
    setChrome(1, 'Building your plan', false);
    quizEl.innerHTML =
      '<div class="fv3-building" role="status" aria-live="polite">' +
      '<p class="fv3-eyebrow">Building your plan</p>' +
      '<h2>Built around<br>your answers.</h2>' +
      '<ul class="fv3-building-lines">' +
      lines.map(function (line, i) {
        return '<li style="animation-delay:' + (i * 380) + 'ms"><span class="fv3-building-check">' +
          icon('check') + '</span>' + esc(line) + '</li>';
      }).join('') +
      '</ul>' +
      '<div class="fv3-building-bar" aria-hidden="true"><i></i></div>' +
      '</div>';
    scrollTop();
    setTimeout(done, reducedMotion ? 350 : 2100);
  }

  var checkoutStarted = false;
  function checkoutTotalPence() {
    var sBox = document.getElementById('addStrengthBox');
    var nBox = document.getElementById('addNutritionBox');
    return VERTLAB.totalPence(sBox && sBox.checked, nBox && nBox.checked);
  }
  function updateUnlockTotals() {
    var total = VERTLAB.fmt(checkoutTotalPence());
    var unlockBtn = document.getElementById('unlockBtn');
    if (unlockBtn && !checkoutStarted) unlockBtn.textContent = 'Unlock my 6-week build — ' + total;
    var sticky = document.getElementById('stickyUnlockBtn');
    if (sticky) sticky.textContent = 'Unlock mine · ' + total;
  }
  function startCheckout(result) {
    if (checkoutStarted) return;
    var under18 = answers.ageBand === '13-15' || answers.ageBand === '16-17' || answers.ageBand === '16-18';
    var tick = document.getElementById('resultParentConfirmBox');
    var note = document.getElementById('checkoutNote');
    var nameEl = document.getElementById('checkoutName');
    var firstName = (nameEl ? nameEl.value.trim() : '') || lead.firstName;
    if (!firstName) {
      if (note) note.textContent = 'Add your first name so the programme is built for you.';
      if (nameEl) { nameEl.focus(); nameEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' }); }
      return;
    }
    if (under18 && tick && !tick.checked) {
      if (note) note.textContent = 'Under 18: please tick that a parent/guardian knows about this purchase and agrees to it.';
      tick.focus();
      tick.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    checkoutStarted = true;
    var btns = [document.getElementById('unlockBtn'), document.getElementById('stickyUnlockBtn')].filter(Boolean);
    btns.forEach(function (b) { b.disabled = true; });
    var unlockBtn = document.getElementById('unlockBtn');
    if (unlockBtn) unlockBtn.textContent = 'Starting secure checkout…';
    if (note) note.textContent = '';
    var body = {
      name: firstName, position: answers.position || 'No set position',
      ageBand: answers.ageBand || '', days: parseInt(answers.days, 10) || 3,
      equipment: answers.equipment || 'None', jumpLevel: answers.jumpLevel || 'Never tested',
      limiter: result, pain: answers.pain || 'No', goals: '',
      heightCm: answers.heightCm || '', standingReachCm: answers.standingReachCm || '',
      jumpReachCm: answers.jumpReachCm || '', jumpStyle: answers.jumpStyle || '',
      approachGain: answers.approachGain || '', trainingHistory: answers.trainingHistory || '',
      strengthMarker: answers.strengthMarker || '', ankleMobility: answers.ankleMobility || '',
      landing: answers.landing || '', schedule: answers.schedule || '', goal: answers.goal || '',
      addStrength: !!(document.getElementById('addStrengthBox') || {}).checked,
      addNutrition: !!(document.getElementById('addNutritionBox') || {}).checked,
      utm: VERTLAB.utm(), leadEmail: lead.email || ''
    };
    if (window.VERTLAB) VERTLAB.track('checkout_start', { value_pence: checkoutTotalPence(), currency: 'GBP' });
    fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j.url) { location.href = res.j.url; return; }
        throw new Error(res.j.error || 'Checkout could not start.');
      })
      .catch(function (err) {
        checkoutStarted = false;
        btns.forEach(function (b) { b.disabled = false; });
        updateUnlockTotals();
        if (note) note.innerHTML = esc(err.message) +
          ' Or use the <a href="/build">build page</a>, or email support@vertlab.co.uk.';
      });
  }

  var WEEK_TITLES = ['Foundation', 'Strength Build', 'Power Build', 'Deload', 'Power Peak', 'Peak + retest'];
  function previewHtml(result, fix) {
    var days = parseInt(answers.days, 10) || 3;
    var sessionTitles = ['Power and Landing', 'Strength',
      result === 'Mechanics' ? 'Approach and Take-off' : 'Jump and Mechanics',
      'Strength (lighter)', 'Low-volume jumps'].slice(0, days);
    var equipLine = answers.equipment === 'None' ? 'Bodyweight only — no gym needed'
      : answers.equipment === 'Dumbbells' ? 'Built around your dumbbells at home'
      : 'Built around full gym access';
    var swapLine = answers.pain === 'Knees'
      ? 'Knee swaps in: reactive drops become step-down and stick (20cm), jump volume cut by a third'
      : answers.pain === 'Ankles'
      ? 'Ankle swaps in: no maximal hopping, controlled landings only'
      : answers.pain === 'Back'
      ? 'Back swaps in: no loaded spinal flexion, core work before jumps'
      : answers.pain && answers.pain !== 'No'
      ? 'Pain swaps in: controlled landings only, jump volume cut by a third'
      : 'Pain-free: full jump work, drop jumps added from week 3';
    return '<section class="fv3-card fv3-preview"><p class="fv3-eyebrow">Your 6-week build · preview</p>' +
      '<h3>' + days + ' days a week, built for ' + esc((answers.goal || 'jumping higher').toLowerCase()) + '</h3>' +
      '<ul class="check"><li>' + esc(equipLine) + '</li><li>' + esc(swapLine) + '</li>' +
      '<li>Each week: ' + esc(sessionTitles.join(' · ')) + '</li></ul>' +
      '<div class="fv3-unlocked"><p class="fv3-unlocked-tag">Week 1 · Day 1 — unlocked</p>' +
      '<h4>' + esc(fix.starter[0].replace(/^Day 1 — /, '')) + '</h4>' +
      '<p><strong>' + esc(fix.title) + '.</strong> ' + esc(fix.detail) + '</p></div>' +
      '<ul class="fv3-weeks">' +
      WEEK_TITLES.map(function (title, w) {
        return '<li><span>Week ' + (w + 1) + ' · ' + title + '</span><span class="fv3-lock">' +
          (w === 0 ? 'Day 1 open · rest locked' : 'Locked') + '</span></li>';
      }).join('') +
      '</ul></section>';
  }

  function showResult() {
    var result = score(answers);
    var fix = FIXES[result];
    var m = measurements(answers);
    var resultEl = document.getElementById('result');
    var equipLabel = answers.equipment === 'None' ? 'No equipment' : (answers.equipment || 'No equipment');
    var under18 = answers.ageBand === '13-15' || answers.ageBand === '16-17' || answers.ageBand === '16-18';
    resultEl.innerHTML =
      resultHero(result, m) +
      '<div class="fv3-result-body">' +
      '<p class="fv3-eyebrow">Here’s the read</p>' +
      '<h2>' + result + ' is your limiter.</h2>' +
      '<div class="fv3-answer-chips"><span>Goal · ' + esc(answers.goal || 'Jump higher') + '</span><span>' +
      (answers.days || '3') + ' days/week</span><span>' + esc(equipLabel) + '</span></div>' +
      '<p class="fv3-why">' + EXPLAIN[result] + '</p>' +
      (result === 'Recovery' ? '<div class="notice warn"><strong>Important:</strong> This isn’t a diagnosis. If pain keeps coming back, see a qualified professional before jumping again.</div>' : '') +
      previewHtml(result, fix) +
      '<section class="fv3-price"><p class="fv3-eyebrow">Unlock all 6 weeks</p>' +
      '<p class="fv3-price-num" data-offer-price>£17</p>' +
      '<p class="fv3-price-line" data-offer-line>£17 founding (standard £27) · one-off, no subscription</p>' +
      '<p><strong>14-day fit guarantee:</strong> if the plan doesn’t fit you, we rebuild it or refund you.</p>' +
      '<div class="field fv3-checkout-name"><label for="checkoutName">First name</label>' +
      '<input id="checkoutName" type="text" autocomplete="given-name" placeholder="Your name"></div>' +
      '<label class="fv3-addon-row"><input type="checkbox" id="addStrengthBox"> ' +
      '<span><strong>Strength add-on — +£12</strong><small>Extra strength sessions across the six weeks.</small></span></label>' +
      '<label class="fv3-addon-row"><input type="checkbox" id="addNutritionBox"> ' +
      '<span><strong>Nutrition Tracker add-on — +£6</strong><small>Daily tracker inside your programme.</small></span></label>' +
      (under18
        ? '<label class="fv3-parent-confirm"><input type="checkbox" id="resultParentConfirmBox"> ' +
          '<span><strong>Parent/guardian involved</strong><small>Under 18: a parent or guardian knows about this purchase and agrees to it.</small></span></label>'
        : '') +
      '<button type="button" class="btn fv3-cta" id="unlockBtn">Unlock my 6-week build — £17</button>' +
      '<p class="fv3-checkout-note" id="checkoutNote" aria-live="polite"></p>' +
      '<p class="fv3-checkout-sub">One-off payment via Stripe · No subscription · Programme emailed after payment</p></section>' +
      '<section class="fv3-downsell">' +
      '<button type="button" class="fv3-downsell-link" id="downsellToggle">Not ready yet? Send me the free 7-Day Limiter Fix instead</button>' +
      '<form id="downsellForm" hidden novalidate>' +
      '<p class="fv3-downsell-sub">Day 0 lands in your inbox straight away, then one short session a day for 7 days. Retest on day 7.</p>' +
      '<div class="field"><label for="downsellName">First name</label><input id="downsellName" type="text" autocomplete="given-name" placeholder="Your name"></div>' +
      '<div class="field"><label for="downsellEmail">Email</label><input id="downsellEmail" type="email" autocomplete="email" placeholder="you@example.com"></div>' +
      (under18
        ? '<div class="field"><label for="downsellParentEmail">Parent / guardian email</label><input id="downsellParentEmail" type="email" autocomplete="email" placeholder="parent@example.com">' +
          '<p class="hint">Under 18 — parent/guardian email, please. The fix is sent there.</p></div>'
        : '') +
      '<label class="fv3-addon-row"><input type="checkbox" id="downsellMarketing"> ' +
      '<span><strong>Training tips after day 7</strong><small>Optional. Your free 7-Day Limiter Fix is included either way.</small></span></label>' +
      '<button type="submit" class="btn fv3-cta fv3-downsell-cta">Send my free 7-Day Fix</button>' +
      '<p class="fv3-save-note" id="downsellNote" aria-live="polite"></p>' +
      '</form></section>' +
      '<section class="fv3-card"><h3>Parent paying?</h3><p>Send them safety, structure, price and guarantee — plain English.</p>' +
      '<div class="share-row"><button type="button" class="btn secondary share-parent-btn">Send to a parent</button>' +
      '<a class="btn secondary whatsapp-parent-btn" target="_blank" rel="noopener" href="https://wa.me/?text=' +
      encodeURIComponent('VERT LAB parent page — my limiter is ' + result + '. Safety, structure, price and guarantee: ' + parentUrl(result)) + '">WhatsApp it</a></div></section>' +
      '</div>' +
      '<div class="fv3-stickybar"><button type="button" class="fv3-sticky-share share-parent-btn">Send to a parent</button>' +
      '<button type="button" class="fv3-sticky-build" id="stickyUnlockBtn">Unlock mine · £17</button></div>';
    resultEl.hidden = false;
    document.body.classList.add('fv3-result-on');
    setChrome(1, 'Your result', false);
    if (window.VERTLAB) {
      document.querySelectorAll('#result [data-offer-price]').forEach(function (el) { el.textContent = VERTLAB.fmt(VERTLAB.offer().basePence); });
      document.querySelectorAll('#result [data-offer-line]').forEach(function (el) { el.textContent = VERTLAB.offerLine(); });
    }
    updateUnlockTotals();
    ['addStrengthBox', 'addNutritionBox'].forEach(function (id) {
      var box = document.getElementById(id);
      if (box) box.addEventListener('change', updateUnlockTotals);
    });
    ['unlockBtn', 'stickyUnlockBtn'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function () { startCheckout(result); });
    });
    var toggle = document.getElementById('downsellToggle');
    var form = document.getElementById('downsellForm');
    if (toggle && form) toggle.addEventListener('click', function () {
      form.hidden = !form.hidden;
      if (!form.hidden) {
        var nameEl = document.getElementById('checkoutName');
        var dName = document.getElementById('downsellName');
        if (nameEl && dName && nameEl.value.trim()) dName.value = nameEl.value.trim();
        form.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    });
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstName = document.getElementById('downsellName').value.trim();
      var email = document.getElementById('downsellEmail').value.trim();
      var parentEl = document.getElementById('downsellParentEmail');
      var parentEmail = parentEl ? parentEl.value.trim() : '';
      var note = document.getElementById('downsellNote');
      if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        note.textContent = 'Please add your first name and a valid email.';
        return;
      }
      if (under18 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
        note.textContent = 'Please add a parent / guardian email (you are under 18).';
        return;
      }
      lead = { firstName: firstName, email: email, parentEmail: parentEmail || null };
      answers.email = email;
      VERTLAB.saveQuiz(answers);
      if (window.VERTLAB) VERTLAB.track('email_capture');
      note.textContent = 'Sending Day 0 to ' + (parentEmail || email) + '…';
      saveLead({ firstName: firstName, email: email, parentEmail: parentEmail || null,
        marketing: document.getElementById('downsellMarketing').checked,
        answers: answers, result: result, utm: VERTLAB.utm() });
      var nameEl = document.getElementById('checkoutName');
      if (nameEl && !nameEl.value.trim()) nameEl.value = firstName;
    });
    resultEl.querySelectorAll('.share-parent-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (window.VERTLAB) VERTLAB.track('share_click');
        var url = parentUrl(result);
        var text = 'VERT LAB parent page — my limiter is ' + result + '. Safety, structure, price and guarantee:';
        if (navigator.share) { navigator.share({ title: 'VERT LAB for parents', text: text, url: url }).catch(function () {}); }
        else { window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener'); }
      });
    });
    resultEl.querySelectorAll('.whatsapp-parent-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { if (window.VERTLAB) VERTLAB.track('share_click'); });
    });
    scrollTop();
  }

  // Bio traffic drops straight into Question 1; everyone else sees the intro.
  var params = new URLSearchParams(location.search);
  var fromBio = params.get('start') === '1' || params.get('utm_medium') === 'link_in_bio' ||
    ['instagram', 'tiktok', 'facebook'].indexOf((params.get('utm_source') || '').toLowerCase()) !== -1;
  if (fromBio) step = 0;
  render();
})();
