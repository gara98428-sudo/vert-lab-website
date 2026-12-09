// VERT LAB admin — /admin.html
// Password is kept in a JS variable for this session only. It is never
// stored in localStorage, and it is sent on every orders request.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var password = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtPence(p) {
    var n = p / 100;
    return n % 1 === 0 ? '£' + n : '£' + n.toFixed(2);
  }
  function orderedText(o) {
    var parts = ['6-week programme'];
    if (o.addStrength) parts.push('Strength add-on');
    if (o.addNutrition) parts.push('Nutrition Tracker');
    var bits = [];
    if (o.limiter) bits.push(o.limiter);
    if (o.days) bits.push(o.days + ' days/week');
    if (o.equipment) bits.push(o.equipment);
    if (o.position) bits.push(o.position);
    return esc(parts.join(' + ') + (bits.length ? ' · ' + bits.join(' · ') : ''));
  }

  function loadOrders() {
    $('adminNote').textContent = 'Loading orders…';
    $('ordersBody').innerHTML = '';
    fetch('/api/admin/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.orders) throw new Error(res.j.error || 'Could not load orders.');
        var orders = res.j.orders;
        var paid = orders.filter(function (o) { return o.payment_status === 'paid'; });
        var revenue = paid.reduce(function (sum, o) { return sum + (o.amount_total || 0); }, 0);
        $('summary').textContent = orders.length + ' order' + (orders.length === 1 ? '' : 's')
          + ' · ' + paid.length + ' paid · Total revenue (paid only): ' + fmtPence(revenue);
        if (!orders.length) {
          $('adminNote').textContent = 'No orders yet.';
          return;
        }
        $('adminNote').textContent = '';
        $('ordersBody').innerHTML = orders.map(function (o) {
          var date = o.created ? new Date(o.created).toLocaleString('en-GB') : '';
          return '<tr><td>' + esc(date) + '</td><td>' + esc(o.name) + '</td><td>' + esc(o.email) + '</td><td>'
            + esc(o.country) + '</td><td>' + orderedText(o.ordered || {}) + '</td><td>' + esc(o.promo_code || '') + '</td><td>'
            + esc(fmtPence(o.amount_total || 0)) + ' ' + esc(o.currency || '') + '</td><td>' + esc(o.payment_status) + '</td></tr>';
        }).join('');
      })
      .catch(function (err) {
        $('adminNote').textContent = 'Could not load orders: ' + err.message;
      });
  }

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    password = $('adminPassword').value;
    if (!password) { $('loginNote').textContent = 'Please enter your admin password.'; return; }
    $('signInBtn').disabled = true;
    $('loginNote').textContent = 'Signing in…';
    fetch('/api/admin/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        $('signInBtn').disabled = false;
        if (!res.ok || !res.j.orders) {
          if (res.status === 503) {
            $('loginNote').textContent = 'Admin password is not set yet. Set ADMIN_PASSWORD in Cloudflare Pages → Settings → Environment variables (Production, secret_text), then redeploy.';
          } else {
            $('loginNote').textContent = res.j.error || 'Sign in failed. Please try again.';
          }
          password = '';
          return;
        }
        $('loginBox').hidden = true;
        $('dashboard').hidden = false;
        loadOrders();
      })
      .catch(function (err) {
        $('signInBtn').disabled = false;
        password = '';
        $('loginNote').textContent = 'Sign in failed: ' + err.message;
      });
  });

  $('refreshBtn').addEventListener('click', loadOrders);
  $('signOutBtn').addEventListener('click', function () {
    password = '';
    location.reload();
  });
})();
