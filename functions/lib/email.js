// Resend email helper. Uses env RESEND_API_KEY and EMAIL_FROM.
// If Resend is not configured, sendEmail returns { sent:false } instead of
// throwing — callers must never block a user-facing result on email.
export async function sendEmail(env, { to, subject, html, text, scheduledAt, attachments }) {
  if (!env || !env.RESEND_API_KEY) {
    console.log('Resend not configured — skipping email to', to);
    return { sent: false, reason: 'resend_not_configured' };
  }
  // EMAIL_FROM was once saved in Cloudflare as 'EMAIL_FROM - Vert lab' — accept that name too.
  const from = env.EMAIL_FROM || env['EMAIL_FROM - Vert lab'] || 'VERT LAB <noreply@vertlab.co.uk>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html, text: text || undefined, scheduled_at: scheduledAt || undefined, attachments: attachments || undefined }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.log('Resend failed', res.status, body.slice(0, 300));
      return { sent: false, reason: 'resend_' + res.status };
    }
    const data = await res.json().catch(() => ({}));
    return { sent: true, id: data.id || null };
  } catch (e) {
    console.log('Resend error', String(e).slice(0, 300));
    return { sent: false, reason: 'resend_error' };
  }
}
