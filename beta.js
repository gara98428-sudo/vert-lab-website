(function () {
  var form = document.getElementById('betaForm');
  var status = document.getElementById('betaStatus');
  function val(id) { return document.getElementById(id).value.trim(); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = 'Sending application…';
    fetch('/api/beta', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: val('firstName'), email: val('email'), parentEmail: val('parentEmail'),
        ageBand: val('ageBand'), position: val('position'), days: val('days'),
        equipment: val('equipment'), pain: val('pain'), jumpLevel: val('jumpLevel'),
        baselineCm: val('baselineCm'), baselineVideo: val('baselineVideo'),
        betaTerms: document.getElementById('betaTerms').checked,
        mediaConsent: document.getElementById('mediaConsent').checked,
        marketing: document.getElementById('marketing').checked,
        utm: window.VERTLAB ? VERTLAB.utm() : {}
      })
    }).then(function (r) { return r.json(); }).then(function (d) {
      status.textContent = d.ok ? 'Application received. If selected, your free custom build and test protocol arrive by email.' : (d.error || 'Could not send. Check the form and try again.');
      if (d.ok) form.reset();
    }).catch(function () { status.textContent = 'Could not send. Check connection and try again.'; });
  });
})();
