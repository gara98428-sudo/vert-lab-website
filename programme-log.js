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
