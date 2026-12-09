// VERT LAB builder — /build.html
// Pre-fills from the quiz (localStorage) or URL params, shows live totals,
// and starts Stripe Checkout via /api/checkout. The total is recalculated
// server-side — the client total is display only, never trusted.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var quiz = VERTLAB.loadQuiz();
  var params = VERTLAB.params();
  var filled = false;
  ['position', 'ageBand', 'days', 'equipment', 'jumpLevel', 'pain'].forEach(function (k) {
    var v = quiz[k] || params[k];
    if (v && $(k)) { $(k).value = v; filled = true; }
  });
  if (quiz.pain && quiz.pain !== 'No') { $('limiter').value = 'Recovery'; filled = true; }
  if (filled) $('prefillNote').hidden = false;

  // Test code display only: the server recalculates the total and is the
  // only authority on price. The code string is checked here just so the
  // displayed total can update before checkout.
  function isTestCode() {
    return $('promoCode').value.trim().toUpperCase() === 'GOAT';
  }
  function total() {
    var p = isTestCode() ? 30 : VERTLAB.totalPence($('addStrength').checked, $('addNutrition').checked);
    $('total').textContent = VERTLAB.fmt(p);
    $('payBtn').textContent = 'Pay ' + VERTLAB.fmt(p);
    return p;
  }
  ['addStrength', 'addNutrition'].forEach(function (id) { $(id).addEventListener('change', total); });
  $('promoCode').addEventListener('input', total);
  total();

  $('buildForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('name').value.trim();
    if (!name) { $('payNote').textContent = 'Please add your first name.'; $('name').focus(); return; }
    var payload = {
      name: name, position: $('position').value, ageBand: $('ageBand').value,
      days: parseInt($('days').value, 10), equipment: $('equipment').value,
      jumpLevel: $('jumpLevel').value, limiter: $('limiter').value || null,
      pain: $('pain').value,
      goals: $('goals').value.trim(), addStrength: $('addStrength').checked,
      addNutrition: $('addNutrition').checked,
      promoCode: $('promoCode').value.trim()
    };
    VERTLAB.saveQuiz({ position: payload.position, ageBand: payload.ageBand, days: String(payload.days), equipment: payload.equipment, jumpLevel: payload.jumpLevel, pain: payload.pain });
    $('payBtn').disabled = true;
    $('payBtn').textContent = 'Starting secure checkout…';
    $('payNote').textContent = '';
    fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j.url) { location.href = res.j.url; return; }
        throw new Error(res.j.error || 'Checkout could not start.');
      })
      .catch(function (err) {
        $('payBtn').disabled = false; total();
        $('payNote').textContent = 'Checkout could not start: ' + err.message + ' Please try again, or email support@vertlab.co.uk [TO CONFIRM].';
      });
  });
})();
