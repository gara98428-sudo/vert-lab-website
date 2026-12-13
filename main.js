// VERT LAB shared helpers: quiz carry-over, UTM capture, founding offer.
(function () {
  'use strict';
  var KEY = 'vertlab_quiz';
  var UTM_KEY = 'vertlab_utm';
  var offer = { founding: true, basePence: 1700, standardPence: 2700, remaining: null, cap: 20 };
  function captureUtm() {
    var params = new URLSearchParams(location.search);
    var utm = {};
    try { utm = JSON.parse(localStorage.getItem(UTM_KEY) || '{}'); } catch (e) {}
    ['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function (k) {
      if (params.get(k)) utm[k] = params.get(k).slice(0, 80);
    });
    try { localStorage.setItem(UTM_KEY, JSON.stringify(utm)); } catch (e) {}
    return utm;
  }
  var utm = captureUtm();
  function fmt(pence) { return pence % 100 === 0 ? '£' + (pence / 100) : '£' + (pence / 100).toFixed(2); }
  function applyOffer() {
    document.querySelectorAll('[data-offer-price]').forEach(function (el) { el.textContent = fmt(offer.basePence); });
    document.querySelectorAll('[data-offer-line]').forEach(function (el) {
      el.textContent = offer.founding
        ? 'Founding athlete price for the first 20 paid buyers' + (offer.remaining !== null ? ' — ' + offer.remaining + ' left' : '') + ', then £27.'
        : '£27 one-off. No subscription.';
    });
    document.querySelectorAll('[data-offer-cta]').forEach(function (el) {
      el.textContent = 'Build my custom plan — ' + fmt(offer.basePence);
    });
    document.dispatchEvent(new CustomEvent('vertlab:offer', { detail: offer }));
  }
  window.VERTLAB = {
    loadQuiz: function () { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } },
    saveQuiz: function (data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
    params: function () { var out = {}; new URLSearchParams(location.search).forEach(function (v, k) { out[k] = v; }); return out; },
    utm: function () { return utm; },
    offer: function () { return offer; },
    prices: { base: 1700, standard: 2700, strength: 1200, nutrition: 600 },
    totalPence: function (addStrength, addNutrition) { return offer.basePence + (addStrength ? 1200 : 0) + (addNutrition ? 600 : 0); },
    fmt: fmt,
    track: function (type) {
      try { fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ type: type, utm: utm }) }).catch(function () {}); } catch (e) {}
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    applyOffer();
    window.VERTLAB.track('visit');
    if (/\/test/.test(location.pathname)) window.VERTLAB.track('questionnaire_start');
    if (/\/build/.test(location.pathname)) window.VERTLAB.track('checkout_view');
    if (/\/taster/.test(location.pathname)) window.VERTLAB.track('taster_view');
    fetch('/api/offer').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { offer = j; window.VERTLAB.prices.base = j.basePence; applyOffer(); }
    }).catch(function () {});
  });
})();
