// VERT LAB shared helpers: quiz carry-over, UTM/click-ID capture, founding
// offer, first-party funnel events, and consent-gated ad pixels.
//
// AD PIXELS: paste the Meta Pixel ID and/or TikTok Pixel ID below (both are
// public identifiers, safe in page code). While they are empty nothing loads
// and no consent banner shows, because the site sets no advertising cookies.
// Once an ID is set, the pixel loads only after the visitor accepts the
// consent banner (PECR), and track() forwards: PageView, ViewContent
// (/test), Lead (email capture), InitiateCheckout (checkout start) and
// Purchase (confirmed payment on /success).
(function () {
  'use strict';
  var META_PIXEL_ID = '';
  var TIKTOK_PIXEL_ID = '';
  var KEY = 'vertlab_quiz';
  var UTM_KEY = 'vertlab_utm';
  var CONSENT_KEY = 'vertlab_ad_consent';
  var offer = { founding: true, basePence: 1700, standardPence: 2700, remaining: null, cap: 20 };
  function captureUtm() {
    var params = new URLSearchParams(location.search);
    var utm = {};
    try { utm = JSON.parse(localStorage.getItem(UTM_KEY) || '{}'); } catch (e) {}
    ['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function (k) {
      if (params.get(k)) utm[k] = params.get(k).slice(0, 80);
    });
    // Ad click IDs, so a sale can be tied back to the click that caused it.
    ['fbclid','ttclid','gclid'].forEach(function (k) {
      if (params.get(k)) utm[k] = params.get(k).slice(0, 255);
    });
    try { localStorage.setItem(UTM_KEY, JSON.stringify(utm)); } catch (e) {}
    return utm;
  }
  var utm = captureUtm();
  function fmt(pence) { return pence % 100 === 0 ? '£' + (pence / 100) : '£' + (pence / 100).toFixed(2); }
  function offerLine() {
    if (!offer.founding) return fmt(offer.standardPence) + ' one-off. No subscription.';
    var line = fmt(offer.basePence) + ' founding (standard ' + fmt(offer.standardPence) + ')';
    if (offer.remaining !== null && offer.remaining !== undefined && offer.cap) {
      line += ' · ' + offer.remaining + ' of ' + offer.cap + ' founding spots left';
    }
    return line + ' · one-off, no subscription';
  }
  function applyOffer() {
    document.querySelectorAll('[data-offer-price]').forEach(function (el) { el.textContent = fmt(offer.basePence); });
    document.querySelectorAll('[data-offer-line]').forEach(function (el) {
      el.textContent = offerLine();
    });
    document.querySelectorAll('[data-offer-cta]').forEach(function (el) {
      el.textContent = 'Build mine — ' + fmt(offer.basePence);
    });
    document.dispatchEvent(new CustomEvent('vertlab:offer', { detail: offer }));
  }

  /* ---- Consent-gated ad pixels ---- */
  var pixelsLoaded = false;
  function consentChoice() {
    try { return localStorage.getItem(CONSENT_KEY) || ''; } catch (e) { return ''; }
  }
  function loadPixels() {
    if (pixelsLoaded) return;
    pixelsLoaded = true;
    if (META_PIXEL_ID) {
      /* Meta Pixel base code */
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0';
        n.queue = []; t = b.createElement(e); t.async = true; t.src = v;
        s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }
    if (TIKTOK_PIXEL_ID) {
      window.TiktokAnalyticsObject = 'ttq';
      var ttq = window.ttq = window.ttq || [];
      ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
      ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.load = function (id) {
        var s = document.createElement('script'); s.async = true;
        s.src = 'https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + id + '&lib=ttq';
        var x = document.getElementsByTagName('script')[0]; x.parentNode.insertBefore(s, x);
      };
      ttq.load(TIKTOK_PIXEL_ID);
      ttq.page();
    }
  }
  function showConsentBanner() {
    if (document.querySelector('.consent-bar')) return;
    var bar = document.createElement('div');
    bar.className = 'consent-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie choice');
    bar.innerHTML = '<p>We use advertising cookies (Meta/TikTok) to measure ads — only if you accept. ' +
      'The site works the same either way. <a href="/privacy">Privacy notice</a></p>' +
      '<div class="consent-actions">' +
      '<button type="button" class="btn btn-small" data-consent="accepted">Accept</button>' +
      '<button type="button" class="btn secondary btn-small" data-consent="rejected">Reject</button></div>';
    document.body.appendChild(bar);
    bar.querySelectorAll('[data-consent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var choice = btn.getAttribute('data-consent');
        try { localStorage.setItem(CONSENT_KEY, choice); } catch (e) {}
        bar.remove();
        if (choice === 'accepted') loadPixels();
      });
    });
  }
  function initPixels() {
    if (!META_PIXEL_ID && !TIKTOK_PIXEL_ID) return; // nothing to consent to yet
    var choice = consentChoice();
    if (choice === 'accepted') loadPixels();
    else if (choice !== 'rejected') showConsentBanner();
  }
  var PIXEL_EVENTS = {
    test_start: 'ViewContent',
    email_capture: 'Lead',
    checkout_start: 'InitiateCheckout',
    purchase: 'Purchase'
  };
  function pixelTrack(type, data) {
    if (!pixelsLoaded) return;
    var name = PIXEL_EVENTS[type];
    if (!name) return;
    var params = {};
    if (data && data.value_pence) { params.value = data.value_pence / 100; params.currency = data.currency || 'GBP'; }
    if (name === 'Purchase' || name === 'InitiateCheckout') params.content_name = 'VERT LAB 6-Week Custom Build';
    try { if (window.fbq) window.fbq('track', name, params); } catch (e) {}
    try { if (window.ttq) window.ttq.track(name === 'Lead' ? 'SubmitForm' : name, params); } catch (e) {}
  }

  window.VERTLAB = {
    loadQuiz: function () { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } },
    saveQuiz: function (data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
    params: function () { var out = {}; new URLSearchParams(location.search).forEach(function (v, k) { out[k] = v; }); return out; },
    utm: function () { return utm; },
    offer: function () { return offer; },
    offerLine: offerLine,
    prices: { base: 1700, standard: 2700, strength: 1200, nutrition: 600 },
    totalPence: function (addStrength, addNutrition) { return offer.basePence + (addStrength ? 1200 : 0) + (addNutrition ? 600 : 0); },
    fmt: fmt,
    track: function (type, data) {
      pixelTrack(type, data);
      try { fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ type: type, utm: utm }) }).catch(function () {}); } catch (e) {}
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    applyOffer();
    initPixels();
    window.VERTLAB.track('visit');
    if (/\/test/.test(location.pathname)) { window.VERTLAB.track('questionnaire_start'); window.VERTLAB.track('test_start'); }
    if (/\/parents/.test(location.pathname)) window.VERTLAB.track('parents_view');
    if (/\/build/.test(location.pathname)) window.VERTLAB.track('checkout_view');
    if (/\/taster/.test(location.pathname)) window.VERTLAB.track('taster_view');
    fetch('/api/offer').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { offer = j; window.VERTLAB.prices.base = j.basePence; applyOffer(); }
    }).catch(function () {});
  });
})();
