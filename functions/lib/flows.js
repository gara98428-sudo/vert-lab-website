// VERT LAB email flows. Marketing sequence emails only schedule when the
// lead ticked marketing consent. Transactional delivery emails are separate.
// Scheduled IDs are stored in KV so purchase/unsubscribe can cancel them.
import { sendEmail, cancelScheduledEmail } from './email.js';
import { getOffer } from './offer.js';

export async function emailKey(email) {
  const bytes = new TextEncoder().encode(String(email || '').trim().toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return 'lead:' + Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}
export async function getLead(env, email) {
  if (!env.VERTLAB_KV || !email) return null;
  try { const raw = await env.VERTLAB_KV.get(await emailKey(email)); return raw ? JSON.parse(raw) : null; }
  catch (e) { return null; }
}
export async function saveLead(env, lead) {
  if (!env.VERTLAB_KV || !lead || !lead.email) return false;
  lead.updatedAt = new Date().toISOString();
  await env.VERTLAB_KV.put(await emailKey(lead.email), JSON.stringify(lead));
  return true;
}
export function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24))).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}
function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function wrap(env, lead, subject, bodyLines, ctaText, ctaUrl) {
  const site = (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '');
  const unsub = site + '/api/unsubscribe?email=' + encodeURIComponent(lead.email) + '&token=' + encodeURIComponent(lead.unsubscribeToken || '');
  const html = '<div style="background:#050705;color:#f5f7f2;padding:36px 32px;border-radius:24px;border:1px solid #263326;font-family:Arial,Helvetica,sans-serif;line-height:1.65;max-width:640px;margin:0 auto">'
    + '<p style="color:#a3e635;font-weight:900;letter-spacing:.12em">VERT LAB</p>'
    + '<p style="color:#a3e635;font-weight:800;letter-spacing:.16em">BUILT TO ELEVATE.</p>'
    + bodyLines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('')
    + (ctaText ? '<p style="text-align:center;margin:24px 0"><a href="' + ctaUrl + '" style="background:#a3e635;color:#0c1206;font-weight:800;padding:15px 28px;border-radius:999px;display:inline-block;text-decoration:none">' + esc(ctaText) + '</a></p>' : '')
    + '<p style="font-size:12px;color:#a7b3a2">VERT LAB · vertlab.co.uk · Training information only, not medical advice. No guaranteed inches. Persistent pain: see a physio.</p>'
    + '<p style="font-size:12px;color:#a7b3a2"><a href="' + unsub + '" style="color:#a3e635">Unsubscribe</a></p></div>';
  const text = bodyLines.join('\n\n') + (ctaText ? '\n\n' + ctaText + ': ' + ctaUrl : '')
    + '\n\nVERT LAB — BUILT TO ELEVATE.\nUnsubscribe: ' + unsub;
  return { subject, html, text, headers: { 'List-Unsubscribe': '<' + unsub + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}
function segmentLine(lead) {
  if (lead.pain && lead.pain !== 'No') return 'Body smart first: your ' + lead.pain.toLowerCase() + ' pain answer already swaps high-impact work for lower-impact progressions.';
  if (lead.position === 'Guard') return 'For a guard, springy power and a fast second jump matter more than copying big-man workouts.';
  if (lead.position === 'Centre') return 'For a centre, landing, second jump and strength through contact win boards.';
  return 'Custom build beats generic: position, equipment, schedule and pain all change the work.';
}
export function tasterMessages(env, lead, buildUrl, tasterUrl) {
  const name = lead.firstName || 'Player';
  const limiter = lead.result || 'Power';
  const price = 'Founding athlete price is £17 for the first 20 paid buyers, then £27. 14-day fit guarantee: rebuild or refund if it does not fit you.';
  const msgs = [
    [1, 'Did your taster session land, ' + name + '?', ['Hi ' + name + ',', 'Your limiter is ' + limiter + '. Your free taster session is Week 1, Session 1 from your custom build.', segmentLine(lead), 'Do the session. Land soft. Tell yourself honestly: did it fit your equipment, schedule and body?'], 'Your other 5 weeks are ready', buildUrl],
    [24, 'Your limiter is ' + limiter + '. Train that.', ['Hi ' + name + ',', 'Most players copy generic jump workouts. Then wonder why nothing moves.', 'Your answers point to ' + limiter + '. Six weeks built around that limiter beats random plyos.', price], 'Build my custom plan', buildUrl],
    [72, 'What we changed for you', ['Hi ' + name + ',', segmentLine(lead), 'Your full plan shows every change in a WHAT WE CHANGED FOR YOU box. No mystery PDF. No guaranteed inches. Just precise work, progressed week by week.'], 'See my custom build', buildUrl],
    [120, 'Founding price check', ['Hi ' + name + ',', price, 'First 20 paid buyers also get the Starter Guide and one-page warm-up. When the cap fills, price moves to £27.'], 'Claim founding price', buildUrl],
    [168, 'Strength, power, mechanics, recovery', ['Hi ' + name + ',', 'Four limiters. Four different fixes. Strength needs progressive single-leg work. Power needs fast contacts with full recovery. Mechanics needs approach and arm swing. Recovery needs pain-free loading first.', 'Your limiter: ' + limiter + '. Train that first.'], 'Train my limiter', buildUrl],
    [216, 'The landing test', ['Hi ' + name + ',', 'Film three jumps from the side. Land soft. Knees track over toes. Hold one second.', 'Loud, collapsing landings waste height and load joints. Quiet landings are your quality check.'], 'Get the full six weeks', buildUrl],
    [264, 'No gym? No problem.', ['Hi ' + name + ',', 'Equipment changes exercise selection, not the goal. None, dumbbells or full gym — your build adapts.', segmentLine(lead)], 'Build around my equipment', buildUrl],
    [336, 'Week 4 is deload. On purpose.', ['Hi ' + name + ',', 'Progress is not max jumps every day. Your build deloads in week 4 and peaks in week 6.', 'Train with precision. Recover like it matters. It does.'], 'Start week 1', buildUrl],
    [432, 'Retest honestly', ['Hi ' + name + ',', 'Same wall. Same shoes. Same warm-up. Standing reach, then jump reach.', 'Real numbers only. That is how you know the work worked.'], 'Build and retest', buildUrl],
    [528, 'Still copying generic workouts?', ['Hi ' + name + ',', 'Stop copying generic jump workouts. Get a custom build.', price], 'Get my custom build', buildUrl],
    [624, 'Your bounce rebuilt', ['Hi ' + name + ',', 'Get bouncy. Earn your air. Six weeks, 2–5 sessions a week, 30–50 minutes.', 'Free taster done. Other five weeks ready when you are.'], 'Your other 5 weeks are ready', buildUrl],
    [720, 'Last founding check-in', ['Hi ' + name + ',', 'Checking in once more. If jumping higher still matters, your custom build is ready.', price, 'If not, no pressure. Keep landing soft.'], 'Build my custom plan', buildUrl],
  ];
  return msgs.map(function (m) {
    return { delayHours: m[0], kind: 'taster_followup', message: wrap(env, lead, m[1], m[2], m[3], m[4]) };
  });
}
export function abandonedCheckoutMessages(env, lead, buildUrl) {
  const name = lead.firstName || 'Player';
  return [
    { delayHours: 1, kind: 'abandoned_checkout', message: wrap(env, lead, 'Your custom build is still ready', ['Hi ' + name + ',', 'You started checkout but did not finish. Your other five weeks are still ready.', 'Founding price is £17 for the first 20 paid buyers, then £27. 14-day rebuild-or-refund fit guarantee.'], 'Finish my custom build', buildUrl) },
    { delayHours: 24, kind: 'abandoned_checkout', message: wrap(env, lead, 'Stop copying generic jump workouts', ['Hi ' + name + ',', segmentLine(lead), 'One-off payment. No subscription. No guaranteed inches.'], 'Build my custom plan', buildUrl) },
  ];
}
export function abandonedQuestionnaireMessage(env, lead, testUrl) {
  return [{ delayHours: 1, kind: 'abandoned_questionnaire', message: wrap(env, lead, 'Your free taster is one step away', ['Hi ' + (lead.firstName || 'Player') + ',', 'You started the questionnaire. Finish it and get your limiter on screen plus a free taster session by email.'], 'Finish my free taster', testUrl) }];
}
export function buyerMessages(env, lead, programmeUrl) {
  const name = lead.firstName || 'Player';
  return [
    { delayHours: 24 * 21, kind: 'buyer_week3', message: wrap(env, lead, 'Week 3 check-in, ' + name, ['Hi ' + name + ',', 'Week 3. How are landings feeling? Quiet and controlled beats tired and loud.', 'Reply and tell us: sessions done, any pain, and whether the plan still fits your schedule and equipment. If it does not fit, we rebuild it.'], 'Open my programme', programmeUrl) },
    { delayHours: 24 * 28, kind: 'buyer_review_referral', message: wrap(env, lead, 'Retest time. Real numbers only.', ['Hi ' + name + ',', 'Retest the same way you started. Same surface, same shoes, same warm-up.', 'Reply with your before/after and one honest sentence we can quote with your permission. Know a teammate copying generic workouts? Send them the free taster.'], 'Send a teammate the free taster', (env.SITE_URL || 'https://vertlab.co.uk').replace(/\/$/, '') + '/test.html?utm_source=referral&utm_medium=email&utm_campaign=buyer_referral') },
  ];
}
export async function scheduleMessages(env, lead, items) {
  if (!lead || lead.marketing !== true || lead.status === 'unsubscribed') return [];
  const scheduled = [];
  for (const item of items) {
    const at = new Date(Date.now() + item.delayHours * 60 * 60 * 1000).toISOString();
    const result = await sendEmail(env, {
      to: lead.parentEmail || lead.email,
      subject: item.message.subject, html: item.message.html, text: item.message.text,
      headers: item.message.headers, scheduledAt: at,
      replyTo: env.SUPPORT_EMAIL || 'support@vertlab.co.uk',
    });
    scheduled.push({ kind: item.kind, at, id: result.id || null, sent: result.sent === true, reason: result.reason || null });
  }
  lead.scheduled = (lead.scheduled || []).concat(scheduled.filter(function (s) { return s.id; }));
  await saveLead(env, lead);
  return scheduled;
}
export async function cancelLeadSchedule(env, lead, kinds) {
  if (!lead || !Array.isArray(lead.scheduled)) return 0;
  let cancelled = 0;
  const keep = [];
  for (const item of lead.scheduled) {
    if (!kinds || kinds.includes(item.kind)) {
      const r = await cancelScheduledEmail(env, item.id);
      if (r.cancelled) cancelled++;
    } else keep.push(item);
  }
  lead.scheduled = keep;
  await saveLead(env, lead);
  return cancelled;
}
export async function foundingLine(env) {
  const offer = await getOffer(env).catch(() => null);
  return offer && offer.founding ? 'Founding athlete price: £17, ' + offer.remaining + ' of 20 left, then £27.' : 'Full custom build: £27 one-off.';
}
