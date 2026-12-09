// VERT LAB — shared front-end helpers. No secrets here.
// Quiz answers are stored in localStorage under 'vertlab_quiz' so
// /build can pre-fill them. Nothing here calls Stripe/Resend directly;
// payments go through /api/checkout, saves through /api/quiz (best-effort).
(function () {
  'use strict';
  var KEY = 'vertlab_quiz';
  window.VERTLAB = {
    loadQuiz: function () {
      try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
    },
    saveQuiz: function (data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable — build page still works via URL params */ }
    },
    // Read ?a=1 style params (used by programme.html ?data=... links too).
    params: function () {
      var out = {};
      new URLSearchParams(location.search).forEach(function (v, k) { out[k] = v; });
      return out;
    },
    prices: { base: 2700, strength: 1200, nutrition: 600 },
    totalPence: function (addStrength, addNutrition) {
      return 2700 + (addStrength ? 1200 : 0) + (addNutrition ? 600 : 0);
    },
    fmt: function (pence) { return pence % 100 === 0 ? '£' + (pence / 100) : '£' + (pence / 100).toFixed(2); }
  };
  // Footer year, where present.
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  });
})();
