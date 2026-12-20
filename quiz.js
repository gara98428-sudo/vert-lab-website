// VERT LAB quiz — /test.html
// CRITICAL DESIGN DECISION (fixes the old Lovable bug):
// The result is computed CLIENT-SIDE and shown INSTANTLY, even if the
// save/email API fails. The POST to /api/quiz is best-effort and
// fire-and-forget: it never blocks the result and never shows a
// "We couldn't save that just now" blocker. If it fails, we retry
// silently in the background (one retry after 5s) and move on.
// Scoring rules are a DRAFT — see README.md, marked [TO CONFIRM].
(function () {
  'use strict';
  var QUESTIONS = [
    { key: 'position', q: 'What position do you play?', options: ['Guard', 'Wing', 'Forward', 'Centre', 'No set position'] },
    { key: 'ageBand', q: 'How old are you?', options: ['13-15', '16-18', '19-25', '26+'] },
    { key: 'days', q: 'How many days a week can you train?', options: ['2', '3', '4', '5'] },
    { key: 'equipment', q: 'What equipment do you have?', options: ['None', 'Dumbbells', 'Full gym'] },
    { key: 'jumpLevel', q: 'How high can you jump right now?', options: ['Can touch the rim', 'Almost touch the rim', 'Can touch the wall', 'Never tested'] },
    { key: 'pain', q: 'Any pain when you jump or land?', options: ['No', 'Knees', 'Ankles', 'Back', 'Other'] }
  ];
  var FIXES = {
    Strength: { title: 'Split squat', detail: '3 × 8 each leg, lowering for 3 seconds. Keep your chest tall and your front knee tracking over your toes.', starter: ['Day 1 — Split squat + landing practice', 'Day 2 — Single-leg strength', 'Day 3 — Jump + strength combined'] },
    Power: { title: 'Double jumps', detail: '5 × 2 reps. Jump, land, and jump again straight away — no deep dip between jumps. Land soft, knees tracking over toes.', starter: ['Day 1 — Double jumps + landing', 'Day 2 — Quick hops, low volume', 'Day 3 — Double jumps + game jumps'] },
    Mechanics: { title: 'Rapid taps', detail: '3 × 5 reps, hands high. Small, fast jumps off the floor with a quick arm swing — practise jumping tall, not just hard.', starter: ['Day 1 — Rapid taps + arm swing', 'Day 2 — Approach and take-off', 'Day 3 — Rapid taps + rim touches'] },
    Recovery: { title: 'Pain-free movement only', detail: 'No jumping for now. Walk, stretch gently and move only in ways that do not hurt. This is not a diagnosis — if pain keeps coming back, see a qualified professional.', starter: ['Day 1 — Gentle, pain-free movement', 'Day 2 — Walking + mobility', 'Day 3 — Check in: is it settling?'] }
  };
  var EXPLAIN = {
    Strength: 'your answers point to strength as the main limiter — you have limited equipment and fewer training days, so building single-leg strength gives you the most return.',
    Power: 'your answers point to power — you can already get up there, but turning strength into fast, repeated jumps is the gap.',
    Mechanics: 'your answers point to mechanics — how you take off and use your arms is likely costing you height.',
    Recovery: 'you reported pain, so recovery comes first. Training through pain is how small problems become long ones.'
  };
  var answers = VERTLAB.loadQuiz() || {};
  var step = 0;
  var quizEl = document.getElementById('quiz');
  var bar = document.getElementById('bar');
  var stepLabel = document.getElementById('stepLabel');

  function score(a) {
    // Draft scoring [TO CONFIRM]. Pain always routes to Recovery.
    if (a.pain && a.pain !== 'No') return 'Recovery';
    var days = parseInt(a.days || '3', 10);
    if (a.equipment === 'None' && days <= 3) return 'Strength';
    if (a.jumpLevel === 'Almost touch the rim' || a.jumpLevel === 'Can touch the wall') return 'Mechanics';
    return 'Power';
  }

  function render() {
    var q = QUESTIONS[step];
    bar.style.transform = 'scaleX(' + (step / QUESTIONS.length) + ')';
    stepLabel.textContent = 'Question ' + (step + 1) + ' of ' + QUESTIONS.length;
    var html = '<h2>' + q.q + '</h2><div class="options" role="radiogroup" aria-label="' + q.q + '">';
    q.options.forEach(function (opt) {
      var sel = answers[q.key] === opt ? ' selected' : '';
      html += '<button type="button" class="opt' + sel + '" data-v="' + opt.replace(/"/g, '') + '">' + opt + '</button>';
    });
    html += '</div><div class="quiz-nav">';
    if (step > 0) html += '<button type="button" class="btn secondary" id="backBtn">← Back</button>';
    html += '<button type="button" class="btn" id="nextBtn" ' + (answers[q.key] ? '' : 'disabled') + '>Continue →</button></div>';
    quizEl.innerHTML = html;
    quizEl.querySelectorAll('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        answers[q.key] = btn.getAttribute('data-v');
        VERTLAB.saveQuiz(answers);
        render();
      });
    });
    var back = document.getElementById('backBtn');
    if (back) back.addEventListener('click', function () { step--; render(); });
    document.getElementById('nextBtn').addEventListener('click', function () {
      if (step < QUESTIONS.length - 1) { step++; render(); } else { showGate(); }
    });
  }

  function showGate() {
    quizEl.hidden = true;
    bar.style.transform = 'scaleX(1)';
    stepLabel.textContent = 'Almost there — your result is ready';
    var gate = document.getElementById('gate');
    gate.hidden = false;
    var under18 = answers.ageBand === '13-15' || answers.ageBand === '16-18';
    document.getElementById('parentField').hidden = !under18;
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
          if (note) note.textContent = j.emailSent ? 'Taster session sent. Check your inbox and spam folder.' : 'Your result is ready. If the taster email does not arrive in a few minutes, check spam or contact support.';
          if (j.offer && window.VERTLAB) document.dispatchEvent(new CustomEvent('vertlab:offer', { detail: j.offer }));
        })
        .catch(function () { if (attempt < 2) setTimeout(tryOnce, 5000); });
    }
    tryOnce();
  }

  function showResult(payload) {
    var result = score(answers);
    var fix = FIXES[result];
    var name = payload.firstName ? ' ' + payload.firstName : '';
    var resultEl = document.getElementById('result');
    resultEl.innerHTML =
      '<p><span class="result-badge">' + result + ' limiter</span></p>' +
      '<h2>Your limiter is ' + result + name + '.</h2>' +
      '<p>Based on your answers — ' + (answers.position || 'no set position') + ', ' + (answers.days || '3') + ' days a week, ' + (answers.equipment || 'no equipment') + ' — ' + EXPLAIN[result] + '</p>' +
      '<div class="card"><h3>Your one free fix: ' + fix.title + '</h3><p>' + fix.detail + '</p></div>' +
      '<h3>Your 3-day starter</h3><ul class="check">' + fix.starter.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>' +
      (result === 'Recovery' ? '<div class="notice warn"><strong>Important:</strong> This isn\'t a diagnosis. If pain keeps coming back, see a qualified professional before jumping again.</div>' : '') +
      '<div class="card"><h3>Your free taster session is on its way</h3><p>Week 1, Session 1 from your custom build, prepared for ' + payload.firstName + '. Check your inbox for the PDF.</p></div>' +
      '<div class="price-box" style="margin-top:20px"><p class="eyebrow">Your other 5 weeks are ready</p><p class="big" data-offer-price>£17</p><p data-offer-line>Founding athlete price for the first 20 paid buyers, then £27.</p><p><strong>14-day fit guarantee:</strong> if the plan doesn\'t fit you, we\'ll rebuild it or refund you.</p>' +
      '<p><a class="btn btn-primary" href="/build.html" data-offer-cta>Build my custom plan — £17</a></p></div>' +
      '<p class="small muted" id="saveNote">Sending your taster session to ' + (payload.parentEmail || payload.email) + '…</p>';
    document.getElementById('gate').hidden = true;
    resultEl.hidden = false;
    stepLabel.textContent = 'Your result';
    resultEl.scrollIntoView({ behavior: (window.VERTLAB_UI && window.VERTLAB_UI.reducedMotion) ? 'auto' : 'smooth' });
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
    var under18 = answers.ageBand === '13-15' || answers.ageBand === '16-18';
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
    if (window.VERTLAB) { VERTLAB.track('questionnaire_complete'); VERTLAB.track('email_capture'); } VERTLAB.saveQuiz(answers);
    var doneBtn = UI.buttonProgress ? UI.buttonProgress(document.getElementById('showResultBtn'), 'Building your result…') : null;
    // Fire-and-forget: show the result immediately, whatever happens.
    saveLead(payload);
    showResult(payload);
    if (doneBtn) doneBtn('Result ready');
    if (UI.toast) UI.toast('Answers saved — taster on its way');
  });

  render();
})();

// Abandoned questionnaire: only if email entered and marketing ticked.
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
