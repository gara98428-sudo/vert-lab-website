// POST /api/quiz — free-test lead save + free-fix email.
import { sendEmail } from '../lib/email.js';
// BEST-EFFORT BY DESIGN: always returns 200 {ok:true, result}.
// The result is computed client-side and shown instantly; this endpoint
// only saves the lead (KV, if bound) and emails the free fix. KV or email
// failure must never block the user — log it and return 200 anyway.
export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) { /* empty/invalid body */ }
  const email = String(body.email || '').trim();
  const firstName = String(body.firstName || '').trim().slice(0, 60);
  const result = String(body.result || '');
  const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!validEmail || !firstName) {
    return Response.json({ ok: false, error: 'Valid first name and email required.' }, { status: 400 });
  }

  // 1) Save lead to KV if the binding exists — wrapped so a missing
  //    binding (or any KV error) can never fail the request.
  try {
    if (env.VERTLAB_KV) {
      await env.VERTLAB_KV.put('lead:' + Date.now() + ':' + email, JSON.stringify({
        firstName, email, parentEmail: body.parentEmail || null,
        marketing: body.marketing === true, answers, result, at: new Date().toISOString(),
      }));
    }
  } catch (e) { console.log('KV save failed (non-blocking)', String(e).slice(0, 200)); }

  // 2) Email the free fix via Resend if configured — also non-blocking.
  try {
    const fixLines = {
      Strength: 'Split squat — 3 × 8 each leg, lowering for 3 seconds.',
      Power: 'Double jumps — 5 × 2, no deep dip between jumps.',
      Mechanics: 'Rapid taps — 3 × 5, hands high.',
      Recovery: 'No jumping for now — pain-free movement only. This is not a diagnosis; if pain keeps coming back, see a qualified professional.',
    };
    const fix = fixLines[result] || fixLines.Power;
    const to = body.parentEmail || email; // under-18s: parent/guardian inbox
    await sendEmail(env, {
      to,
      subject: `Your VERT LAB result: ${result} — your free fix inside`,
      html: `<p>Hi ${escapeHtml(firstName)},</p><p>Your VERT LAB limiter is <strong>${escapeHtml(result)}</strong>.</p><p>Your one free fix: <strong>${escapeHtml(fix)}</strong></p><p>Ready for the full 6-week plan? Build it here: <a href="https://vertlab.co.uk/build.html">vertlab.co.uk/build</a> — £27 one-off.</p><p>VERT LAB — Build your bounce.</p>`,
      text: `Hi ${firstName},\n\nYour VERT LAB limiter is ${result}.\n\nYour one free fix: ${fix}\n\nReady for the full 6-week plan? https://vertlab.co.uk/build.html — £27 one-off.\n\nVERT LAB — Build your bounce.`,
    });
  } catch (e) { console.log('Quiz email failed (non-blocking)', String(e).slice(0, 200)); }

  return Response.json({ ok: true, result });
}
function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
