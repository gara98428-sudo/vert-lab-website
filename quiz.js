// VERT LAB quiz — /test.html (funnel v3, app-like full-screen flow)
// CRITICAL DESIGN DECISION (fixes the old Lovable bug):
// The result is computed CLIENT-SIDE and shown INSTANTLY, even if the
// save/email API fails. The POST to /api/quiz is best-effort and
// fire-and-forget: it never blocks the result. One silent retry.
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
    { key: 'position', q: 'What position<br>do you play?', hint: 'Your role shapes the build.', options: [
      { v: 'Guard', icon: 'bolt' }, { v: 'Wing', icon: 'wing' }, { v: 'Forward', icon: 'shield' },
      { v: 'Centre', icon: 'tall' }, { v: 'No set position', icon: 'compass' } ] },
    { key: 'ageBand', q: 'How old<br>are you?', hint: 'Under-18s involve a parent or guardian.', options: [
      { v: '13-15' }, { v: '16-17' }, { v: '18' }, { v: '19-25' }, { v: '26+' } ] },
    { key: 'days', q: 'How many days<br>can you train?', hint: 'Per week, honestly. Consistency beats volume.', options: [
      { v: '2', sub: 'days a week' }, { v: '3', sub: 'days a week' },
      { v: '4', sub: 'days a week' }, { v: '5', sub: 'days a week' } ] },
    { key: 'equipment', q: 'What equipment<br>do you have?', hint: 'The build uses what you actually have.', options: [
      { v: 'None', icon: 'home', sub: 'Bodyweight only' },
      { v: 'Dumbbells', icon: 'dumbbell', sub: 'At home' },
      { v: 'Full gym', icon: 'gym', sub: 'Weights room access' } ] },
    { key: 'jumpLevel', q: 'How high can<br>you jump now?', hint: 'Best guess is fine. You can measure next.', options: [
      { v: 'Can touch the rim', icon: 'rim' }, { v: 'Almost touch the rim', icon: 'target' },
      { v: 'Can touch the wall', icon: 'wall' }, { v: 'Never tested', icon: 'help' } ] },
    { key: 'jumpStyle', q: 'How do you<br>jump best?', hint: 'Your natural take-off.', options: [
      { v: 'One foot' }, { v: 'Two feet' }, { v: 'Both the same' }, { v: 'Not sure' } ] },
    { key: 'approachGain', q: 'Running jump vs<br>standing jump?', hint: 'Approach should add height. Does yours?', options: [
      { v: 'Much higher running' }, { v: 'A bit higher' }, { v: 'Same or lower' }, { v: 'Never compared' } ] },
    { key: 'trainingHistory', q: 'Strength training<br>so far?', hint: 'Be honest. It sets your starting load.', options: [
      { v: 'Never lifted' }, { v: 'Bodyweight only' }, { v: 'Lifting under a year' }, { v: 'Lifting 1+ years' } ] },
    { key: 'strengthMarker', q: 'Split squats:<br>reps each leg?', hint: 'Bodyweight, full depth, no stopping.', options: [
      { v: 'Under 8' }, { v: '8-15' }, { v: '16-25' }, { v: '25+ easy' } ] },
    { key: 'ankleMobility', q: 'Knee-to-wall:<br>how far?', hint: 'Foot flat, knee touches wall. Measure toe to wall.', options: [
      { v: 'Under 5cm' }, { v: '5-10cm' }, { v: 'Over 10cm' }, { v: 'Never tested' } ] },
    { key: 'landing', q: 'Your landings<br>sound like?', hint: 'Quiet landings = control.', options: [
      { v: 'Quiet and balanced' }, { v: 'Loud' }, { v: 'Knees cave in' }, { v: 'I stumble' } ] },
    { key: 'schedule', q: 'Team training<br>+ games weekly?', hint: 'Jump work must fit around these.', options: [
      { v: '0-1 sessions' }, { v: '2-3 sessions' }, { v: '4+ sessions' } ] },
    { key: 'goal', q: 'The goal?', hint: 'What we are building towards.', options: [
      { v: 'Touch the rim' }, { v: 'Dunk' }, { v: 'Block and rebound' }, { v: 'Explosive first step' } ] },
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
  var GOALS = [
    { v: 'Touch the rim', icon: 'rim' },
    { v: 'Dunk', icon: 'bolt' },
    { v: 'Jump higher', icon: 'tall' }
  ];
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
  var TOTAL = QUESTIONS.length + 2; // questions + measure + gate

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
      '<p class="fv3-eyebrow fv3-anim">Free · about 90 seconds</p>' +
      '<h2 class="fv3-anim fv3-intro-title">Find what’s<br>limiting<br>your jump.</h2>' +
      introVisual() +
      '<p class="fv3-sub fv3-anim">Fourteen quick taps. Your real numbers. One limiter — and a free 7-Day Limiter Fix for it.</p>' +
      '<div class="fv3-limiters fv3-anim" aria-hidden="true"><span>Strength</span><span>Power</span><span>Mechanics</span><span>Recovery</span></div>' +
      '<button type="button" class="btn fv3-cta fv3-anim" id="startBtn">Start free test</button>' +
      '<p class="fv3-trust fv3-anim">No payment · No gym needed · Ages 13+</p>' +
      '</div>';
    animateStage();
    document.getElementById('startBtn').addEventListener('click', function () {
      stageDir = 1; step = 0; render(); scrollTop();
    });
  }

  function render() {
    if (step < 0) { renderIntro(); return; }
    if (step >= QUESTIONS.length) { renderMeasure(); return; }
    var q = QUESTIONS[step];
    setChrome((step + 1) / TOTAL, (step + 1) + ' / ' + TOTAL, true);
    var html = '<div class="fv3-q"><p class="fv3-eyebrow fv3-anim">Question ' + (step + 1) + ' of ' + QUESTIONS.length + '</p>' +
      '<h2 class="fv3-anim">' + q.q + '</h2><p class="fv3-sub fv3-anim">' + q.hint + '</p>' +
      '<div class="fv3-options" role="radiogroup" aria-label="' + q.q.replace(/<br>/g, ' ') + '">';
    q.options.forEach(function (opt, i) {
      var sel = answers[q.key] === opt.v;
      var chip = opt.icon ? '<span class="fv3-chip">' + icon(opt.icon) + '</span>'
        : '<span class="fv3-chip fv3-chip-num">' + opt.v + '</span>';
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

  function renderMeasure() {
    setChrome((QUESTIONS.length + 1) / TOTAL, (QUESTIONS.length + 1) + ' / ' + TOTAL, true);
    var html = '<div class="fv3-q"><p class="fv3-eyebrow fv3-anim">Your numbers · optional</p>' +
      '<h2 class="fv3-anim">How high<br>do you reach?</h2>' +
      '<p class="fv3-sub fv3-anim">Real numbers beat guesses. Measure in cm against a wall — or skip.</p>' +
      '<div class="fv3-goals fv3-anim" role="radiogroup" aria-label="Goal">' +
      GOALS.map(function (g) {
        return '<button type="button" class="fv3-goal' + (answers.goal === g.v ? ' selected' : '') + '" data-goal="' + g.v +
          '" role="radio" aria-checked="' + (answers.goal === g.v ? 'true' : 'false') + '">' +
          '<span class="fv3-chip">' + icon(g.icon) + '</span><strong>' + g.v + '</strong></button>';
      }).join('') + '</div>' +
      '<div class="fv3-measure fv3-anim"><div class="fv3-measure-inputs">' +
      '<div class="field"><label for="standingReachCm">Standing reach</label>' +
      '<div class="fv3-num"><input id="standingReachCm" type="number" inputmode="decimal" min="140" max="290" placeholder="225" value="' + (answers.standingReachCm || '') + '"><span>cm</span></div>' +
      '<p class="hint">Flat feet, arm stretched up.</p></div>' +
      '<div class="field"><label for="jumpReachCm">Jump reach</label>' +
      '<div class="fv3-num"><input id="jumpReachCm" type="number" inputmode="decimal" min="160" max="390" placeholder="285" value="' + (answers.jumpReachCm || '') + '"><span>cm</span></div>' +
      '<p class="hint">Highest fingertip mark you can touch.</p></div>' +
      '<div class="field"><label for="heightCm">Height</label>' +
      '<div class="fv3-num"><input id="heightCm" type="number" inputmode="decimal" min="120" max="235" placeholder="178" value="' + (answers.heightCm || '') + '"><span>cm</span></div></div>' +
      '</div>' +
      '<div class="fv3-vgauge" aria-hidden="true">' +
      '<div class="fv3-vgauge-fill" id="vFill"></div>' +
      '<div class="fv3-vgauge-rim"><span>Rim 305</span></div>' +
      '<div class="fv3-vgauge-mark mark-jump" id="vJump"><span>Jump</span></div>' +
      '<div class="fv3-vgauge-mark mark-standing" id="vStanding"><span>Standing</span></div>' +
      '<div class="fv3-vgauge-base"></div></div></div>' +
      '<p class="fv3-live fv3-anim" id="gaugeLive">Add both reaches to see your vertical live.</p>' +
      '<p class="hint" id="measureHint"></p>' +
      '<button type="button" class="btn fv3-cta fv3-anim" id="measureNextBtn">Continue</button>' +
      '<button type="button" class="fv3-skip fv3-anim" id="skipMeasureBtn">Skip measurements</button></div>';
    quizEl.innerHTML = html;
    animateStage();
    quizEl.querySelectorAll('[data-goal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        answers.goal = btn.getAttribute('data-goal'); VERTLAB.saveQuiz(answers);
        quizEl.querySelectorAll('[data-goal]').forEach(function (o) {
          var on = o === btn;
          o.classList.toggle('selected', on);
          o.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      });
    });
    function pct(v) { return Math.max(0, Math.min(100, ((v - 150) / (330 - 150)) * 100)); }
    function gauge() {
      var st = num(document.getElementById('standingReachCm').value);
      var ju = num(document.getElementById('jumpReachCm').value);
      var fill = document.getElementById('vFill'), live = document.getElementById('gaugeLive');
      var dS = document.getElementById('vStanding'), dJ = document.getElementById('vJump');
      dS.style.bottom = (st ? pct(st) : 0) + '%'; dS.style.opacity = st ? 1 : 0;
      dJ.style.bottom = (ju ? pct(ju) : 0) + '%'; dJ.style.opacity = ju ? 1 : 0;
      fill.style.height = (ju ? pct(ju) : 0) + '%';
      var m = (st && ju) ? measurements({ standingReachCm: st, jumpReachCm: ju }) : null;
      if (m) live.innerHTML = 'Vertical <strong>' + m.verticalCm + 'cm</strong> · ' +
        (m.rimGapCm > 0 ? '<strong>' + m.rimGapCm + 'cm</strong> to the rim' : '<strong>Rim height reached</strong>');
      else if (st && ju) live.textContent = 'Those numbers do not look right together — check them, or skip.';
      else live.textContent = 'Add both reaches to see your vertical live.';
    }
    ['standingReachCm', 'jumpReachCm'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', gauge);
    });
    gauge();
    function collect() {
      ['heightCm', 'standingReachCm', 'jumpReachCm'].forEach(function (k) {
        var v = document.getElementById(k).value.trim();
        if (v) answers[k] = v; else delete answers[k];
      });
      VERTLAB.saveQuiz(answers);
    }
    document.getElementById('skipMeasureBtn').addEventListener('click', function () { collect(); showGate(); });
    document.getElementById('measureNextBtn').addEventListener('click', function () {
      collect();
      if ((answers.standingReachCm || answers.jumpReachCm) && !measurements(answers)) {
        document.getElementById('measureHint').textContent =
          'Those numbers do not look right together — check them, or skip and your limiter result still works.';
        return;
      }
      showGate();
    });
  }

  if (backBtn) backBtn.addEventListener('click', function () {
    stageDir = -1;
    var gate = document.getElementById('gate');
    if (!gate.hidden) { gate.hidden = true; quizEl.hidden = false; step = QUESTIONS.length; render(); }
    else if (step > 0) { step--; render(); }
    else if (step === 0) { step = -1; render(); }
    stageDir = 1; scrollTop();
  });

  function showGate() {
    quizEl.hidden = true;
    setChrome(1, TOTAL + ' / ' + TOTAL, true);
    var gate = document.getElementById('gate');
    gate.hidden = false;
    if (!reducedMotion && gate.animate) gate.animate(
      [{ opacity: 0, transform: 'translateY(26px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      { duration: 480, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
    var under18 = answers.ageBand === '13-15' || answers.ageBand === '16-17' || answers.ageBand === '16-18';
    document.getElementById('parentField').hidden = !under18;
    scrollTop();
  }

  // Best-effort save: never throws, never blocks, one silent retry.
  function saveLead(payload) {
    var attempt = 0;
    function tryOnce() {
      attempt++;
      fetch('/api/quiz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          var note = document.getElementById('saveNote');
          if (note) note.textContent = j.emailSent ? 'Day 0 sent. Check your inbox and spam folder.' : 'Your result is ready. If the Day 0 email does not arrive in a few minutes, check spam or contact support.';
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
        '<p class="fv3-hero-sub">Add wall measurements next time to turn this into numbers. Retest the same way on day 7.</p></div>';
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

  function showResult(payload) {
    var result = score(answers);
    var fix = FIXES[result];
    var m = measurements(answers);
    var resultEl = document.getElementById('result');
    var equipLabel = answers.equipment === 'None' ? 'No equipment' : (answers.equipment || 'No equipment');
    resultEl.innerHTML =
      resultHero(result, m) +
      '<div class="fv3-result-body">' +
      (payload.firstName ? '<p class="fv3-eyebrow">' + esc(payload.firstName) + ', here’s the read</p>' : '') +
      '<h2>' + result + ' is your limiter.</h2>' +
      '<div class="fv3-answer-chips"><span>' + (answers.position || 'No set position') + '</span><span>' +
      (answers.days || '3') + ' days/week</span><span>' + equipLabel + '</span></div>' +
      '<p class="fv3-why">' + EXPLAIN[result] + '</p>' +
      '<section class="fv3-card fv3-train"><p class="fv3-eyebrow">Train this first</p><h3>' + fix.title + '</h3><p>' + fix.detail + '</p>' +
      '<ul class="check">' + fix.starter.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul></section>' +
      (result === 'Recovery' ? '<div class="notice warn"><strong>Important:</strong> This isn’t a diagnosis. If pain keeps coming back, see a qualified professional before jumping again.</div>' : '') +
      '<section class="fv3-card"><h3>Day 0 is on its way</h3><p>Day 0 session attached, built for ' + esc(payload.firstName) + '. Days 1–7 of your free fix land by email — one short session a day, retest on day 7.</p>' +
      '<p class="fv3-save-note" id="saveNote">Sending your taster to ' + (payload.parentEmail || payload.email) + '…</p></section>' +
      '<section class="fv3-card"><h3>Parent paying?</h3><p>Send them safety, structure, price and guarantee — plain English.</p>' +
      '<div class="share-row"><button type="button" class="btn secondary share-parent-btn">Send to a parent</button>' +
      '<a class="btn secondary whatsapp-parent-btn" target="_blank" rel="noopener" href="https://wa.me/?text=' +
      encodeURIComponent('VERT LAB parent page — my limiter is ' + result + '. Safety, structure, price and guarantee: ' + parentUrl(result)) + '">WhatsApp it</a></div></section>' +
      '<section class="fv3-price"><p class="fv3-eyebrow">Your other 5 weeks are ready</p>' +
      '<p class="fv3-price-num" data-offer-price>£17</p>' +
      '<p class="fv3-price-line" data-offer-line>£17 founding (standard £27) · one-off, no subscription</p>' +
      '<p><strong>14-day fit guarantee:</strong> if the plan doesn’t fit you, we rebuild it or refund you.</p>' +
      '<a class="btn fv3-cta" href="/build" data-offer-cta>Build my custom plan — £17</a></section>' +
      '</div>' +
      '<div class="fv3-stickybar"><button type="button" class="fv3-sticky-share share-parent-btn">Send to a parent</button>' +
      '<a class="fv3-sticky-build" href="/build">Build mine · <span data-offer-price>£17</span></a></div>';
    document.getElementById('gate').hidden = true;
    resultEl.hidden = false;
    document.body.classList.add('fv3-result-on');
    setChrome(1, 'Your result', false);
    if (window.VERTLAB) {
      // Re-apply offer text to the freshly injected price/CTA nodes.
      document.dispatchEvent(new CustomEvent('vertlab:offer', { detail: VERTLAB.offer() }));
      document.querySelectorAll('#result [data-offer-price]').forEach(function (el) { el.textContent = VERTLAB.fmt(VERTLAB.offer().basePence); });
      document.querySelectorAll('#result [data-offer-cta]').forEach(function (el) { el.textContent = 'Build mine — ' + VERTLAB.fmt(VERTLAB.offer().basePence); });
      document.querySelectorAll('#result [data-offer-line]').forEach(function (el) { el.textContent = VERTLAB.offerLine(); });
    }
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

  var UI = window.VERTLAB_UI || {};
  if (UI.wireValidation) {
    UI.wireValidation(document.getElementById('firstName'), { required: true, label: 'your first name' });
    UI.wireValidation(document.getElementById('email'), { required: true, email: true, label: 'your email' });
    UI.wireValidation(document.getElementById('parentEmail'), { required: true, email: true, label: 'a parent / guardian email' });
  }

  document.getElementById('gateForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var firstName = document.getElementById('firstName').value.trim();
    var email = document.getElementById('email').value.trim();
    var parentEmail = document.getElementById('parentEmail').value.trim();
    var note = document.getElementById('gateNote');
    var under18 = answers.ageBand === '13-15' || answers.ageBand === '16-17' || answers.ageBand === '16-18';
    if (UI.validateField) {
      var okName = UI.validateField(document.getElementById('firstName'), { required: true, label: 'your first name' });
      var okEmail = UI.validateField(document.getElementById('email'), { required: true, email: true, label: 'your email' });
      var okParent = !under18 || UI.validateField(document.getElementById('parentEmail'), { required: true, email: true, label: 'a parent / guardian email' });
      if (!okName || !okEmail || !okParent) {
        note.textContent = 'Check the highlighted fields above.';
        var bad = document.querySelector('[aria-invalid="true"]');
        if (bad) bad.focus();
        return;
      }
    } else {
      if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { note.textContent = 'Please add your first name and a valid email.'; return; }
      if (under18 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) { note.textContent = 'Please add a parent / guardian email (you are under 18).'; return; }
    }
    var payload = { firstName: firstName, email: email, parentEmail: parentEmail || null, marketing: document.getElementById('marketing').checked, answers: answers, result: score(answers), utm: VERTLAB.utm() };
    answers.email = email; answers.limiter = score(answers);
    if (window.VERTLAB) { VERTLAB.track('questionnaire_complete'); VERTLAB.track('test_complete'); VERTLAB.track('email_capture'); } VERTLAB.saveQuiz(answers);
    var doneBtn = UI.buttonProgress ? UI.buttonProgress(document.getElementById('showResultBtn'), 'Building your result…') : null;
    // Fire-and-forget: show the result immediately, whatever happens.
    saveLead(payload);
    showResult(payload);
    if (doneBtn) doneBtn('Result ready');
    if (UI.toast) UI.toast('Answers saved — Day 0 on its way');
  });

  render();
})();

// Abandoned questionnaire: only if email entered and the optional
// training-tips box ticked (that tick is the marketing consent).
(function () {
  var emailEl = document.getElementById('email');
  var marketingEl = document.getElementById('marketing');
  var sent = false;
  function maybeSend() {
    if (sent || !emailEl || !marketingEl || !marketingEl.checked) return;
    var email = emailEl.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    sent = true;
    fetch('/api/abandoned-questionnaire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ email: email, firstName: document.getElementById('firstName').value.trim(), marketing: true, answers: VERTLAB.loadQuiz() }) }).catch(function () {});
  }
  if (emailEl) emailEl.addEventListener('blur', maybeSend);
  if (marketingEl) marketingEl.addEventListener('change', maybeSend);
})();
