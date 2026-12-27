// VERT LAB interactive session log — programme.html
// Renders a log under every session in the programme HTML, and saves it
// to localStorage on every keystroke/change, keyed by the programme data
// string (so it survives reloads and works offline in the browser).
// Email cannot be interactive, so the log only exists on programme.html.
(function () {
  'use strict';
  var KEY_PREFIX = 'vertlab_log_';

  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var key = null;
  var store = {}; // "week-session" -> {date, load, quality, notes, done}

  function load() {
    try { store = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { store = {}; }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(store)); } catch (e) { /* storage unavailable — log still works for this visit */ }
  }
  // Make input values print: copy the live value into the value attribute
  // (and the selected option) so Print / Save as PDF shows what was typed.
  function syncPrintValues(root) {
    (root || document).querySelectorAll('.session-log input, .session-log select').forEach(function (el) {
      if (el.tagName === 'SELECT') {
        el.querySelectorAll('option').forEach(function (o) { if (o.value === el.value) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
      } else if (el.type === 'checkbox') {
        if (el.checked) el.setAttribute('checked', ''); else el.removeAttribute('checked');
      } else {
        el.setAttribute('value', el.value);
      }
    });
  }

  function logHtml(week, session, name) {
    var id = week + '-' + session;
    var v = store[id] || {};
    var opts = ['<option value="">–</option>'].concat([1, 2, 3, 4, 5].map(function (n) {
      return '<option value="' + n + '"' + (String(v.quality) === String(n) ? ' selected' : '') + '>' + n + '</option>';
    })).join('');
    return '<div class="session-log" data-week="' + week + '" data-session="' + session + '">' +
      '<h4>' + esc(name) + '\u2019S SESSION LOG</h4>' +
      '<div class="log-grid">' +
      '<label>Date <input type="date" data-field="date" value="' + esc(v.date || '') + '"></label>' +
      '<label>Box height / load <input type="text" data-field="load" placeholder="e.g. 20 cm / 40 kg" value="' + esc(v.load || '') + '"></label>' +
      '<label>Quality (1-5) <select data-field="quality">' + opts + '</select></label>' +
      '<label>Notes <input type="text" data-field="notes" placeholder="How did it feel?" value="' + esc(v.notes || '') + '"></label>' +
      '<label class="log-done"><input type="checkbox" data-field="done"' + (v.done ? ' checked' : '') + '> Done</label>' +
      '</div></div>';
  }

  function render() {
    var slots = document.querySelectorAll('.session-log-slot');
    var name = 'Your';
    var coverName = document.querySelector('.prog-name');
    if (coverName) name = coverName.textContent.trim();
    if (slots.length) {
      slots.forEach(function (slot) {
        var week = slot.getAttribute('data-week');
        var session = slot.getAttribute('data-session');
        slot.innerHTML = logHtml(week, session, name);
      });
    } else {
      // Fallback: append a log after each session block.
      document.querySelectorAll('.prog-session').forEach(function (sec) {
        var week = sec.getAttribute('data-week') || '1';
        var session = sec.getAttribute('data-session') || '1';
        var div = document.createElement('div');
        div.innerHTML = logHtml(week, session, name);
        sec.appendChild(div.firstChild);
      });
    }
    // Wire up every log field to save on change.
    document.querySelectorAll('.session-log').forEach(function (logEl) {
      var id = logEl.getAttribute('data-week') + '-' + logEl.getAttribute('data-session');
      logEl.addEventListener('input', function (e) {
        var f = e.target.getAttribute('data-field');
        if (!f) return;
        store[id] = store[id] || {};
        store[id][f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        save();
        syncPrintValues(logEl);
      });
      logEl.addEventListener('change', function (e) {
        var f = e.target.getAttribute('data-field');
        if (!f) return;
        store[id] = store[id] || {};
        store[id][f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        save();
        syncPrintValues(logEl);
      });
    });
    syncPrintValues(document);
    weekTabs();
    restTimer();
    baseline();
    nutrition();
  }

  function weekTabs() {
    var weeks = Array.prototype.slice.call(document.querySelectorAll('.prog-week'));
    if (weeks.length < 2 || document.querySelector('.prog-tabs')) return;
    var bar = document.createElement('div');
    bar.className = 'prog-tabs no-print';
    bar.setAttribute('role', 'tablist');
    var labels = weeks.map(function (w, i) {
      var h = w.querySelector('h2');
      var t = h ? h.textContent : '';
      var m = /WEEK (\d+)/.exec(t);
      return m ? 'Week ' + m[1] : t.slice(0, 18);
    }).concat(['All']);
    labels.forEach(function (label, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      if (i === 0) b.className = 'on';
      b.addEventListener('click', function () {
        bar.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        weeks.forEach(function (w, j) { w.style.display = (i === weeks.length || i === j) ? '' : 'none'; });
        bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      bar.appendChild(b);
    });
    weeks[0].parentNode.insertBefore(bar, weeks[0]);
    weeks.forEach(function (w, j) { w.style.display = j === 0 ? '' : 'none'; });
  }

  function restTimer() {
    if (document.querySelector('.prog-timerbar')) return;
    var bar = document.createElement('div');
    bar.className = 'prog-timerbar no-print';
    bar.innerHTML = '<span class="t-label" id="restLabel">Rest</span>' +
      [45, 90, 120].map(function (sec) {
        return '<button type="button" data-sec="' + sec + '">' + (sec === 120 ? '2:00' : sec + 's') + '</button>';
      }).join('') + '<button type="button" data-sec="0">Stop</button>';
    document.body.appendChild(bar);
    var label = bar.querySelector('#restLabel');
    var timer = null;
    function fmt(sec) { return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
    bar.addEventListener('click', function (e) {
      var sec = parseInt(e.target.getAttribute('data-sec'), 10);
      if (isNaN(sec)) return;
      clearInterval(timer);
      if (!sec) { label.textContent = 'Rest'; return; }
      var left = sec;
      label.textContent = fmt(left);
      timer = setInterval(function () {
        left--;
        if (left <= 0) {
          clearInterval(timer);
          label.textContent = 'GO';
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          try {
            var ctx = new (window.AudioContext || window.webkitAudioContext)();
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.frequency.value = 880; g.gain.value = 0.15;
            o.start(); o.stop(ctx.currentTime + 0.35);
          } catch (err) { /* no audio — label + vibrate still fire */ }
          setTimeout(function () { label.textContent = 'Rest'; }, 4000);
        } else label.textContent = fmt(left);
      }, 1000);
    });
  }

  function baseline() {
    var box = document.getElementById('baselineBox');
    if (!box) return;
    store.baseline = store.baseline || {};
    var result = document.getElementById('baselineResult');
    function update() {
      var b = store.baseline;
      var baseVert = b.baseStanding && b.baseJump ? b.baseJump - b.baseStanding : null;
      var reVert = b.retestStanding && b.retestJump ? b.retestJump - b.retestStanding : null;
      if (baseVert !== null && reVert !== null) {
        var diff = reVert - baseVert;
        result.textContent = 'Baseline ' + baseVert + 'cm \u2192 Week 6 ' + reVert + 'cm (' + (diff >= 0 ? '+' : '') + diff + 'cm). Same method, real proof.';
      } else if (baseVert !== null) result.textContent = 'Baseline vertical: ' + baseVert + 'cm. Beat it in Week 6.';
      else result.textContent = 'Fill in Day 1, then come back in Week 6.';
    }
    box.querySelectorAll('[data-baseline]').forEach(function (input) {
      var f = input.getAttribute('data-baseline');
      if (store.baseline[f]) input.value = store.baseline[f];
      else if (input.value) store.baseline[f] = parseInt(input.value, 10);
      input.addEventListener('input', function () {
        store.baseline[f] = input.value ? parseInt(input.value, 10) : null;
        save(); update();
      });
    });
    update();
  }

  function nutrition() {
    var checks = document.querySelectorAll('.nut-check');
    if (!checks.length) return;
    store.nutrition = store.nutrition || {};
    function scores() {
      document.querySelectorAll('.nut-score').forEach(function (cell) {
        var day = cell.getAttribute('data-day');
        var n = 0;
        checks.forEach(function (c) { if (c.getAttribute('data-day') === day && c.checked) n++; });
        cell.textContent = n + '/5';
      });
    }
    checks.forEach(function (c) {
      var id = c.getAttribute('data-day') + '-' + c.getAttribute('data-item');
      c.checked = !!store.nutrition[id];
      c.addEventListener('change', function () {
        store.nutrition[id] = c.checked;
        save(); scores();
      });
    });
    scores();
  }

  window.VERTLAB_LOG = {
    init: function (dataString) {
      key = KEY_PREFIX + hash(String(dataString || 'default'));
      load();
      render();
      window.addEventListener('beforeprint', function () { syncPrintValues(document); });
    },
    clear: function () {
      if (!key) return;
      store = {};
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
      render();
    }
  };
})();
