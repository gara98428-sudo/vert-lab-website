// VERT LAB email flows. Marketing sequence emails only schedule when the
// lead ticked marketing consent. The 7-Day Limiter Fix is the free product
// the test promises, so it schedules for everyone who asked for it by
// completing the test (fixRequested); unsubscribe still stops everything.
// Transactional delivery emails are separate.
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

const LIMITER_FIX_DAYS = {
  Strength: [
    ['Split squat, slow lower', '3 x 8 each leg, lowering for 3 seconds. Chest tall, front knee tracks over toes. Rest 60-90 seconds between sets.'],
    ['Single-leg strength', '2 x 10 split squats each leg plus 2 x 12 calf raises. Slow and controlled beats heavy and sloppy.'],
    ['Landing quality', '4 x 3 small jumps, land soft and hold 1 second. Quiet landings only.'],
    ['Strength + jump', '3 rounds: 6 split squats each leg, then 3 tall jumps with full recovery between jumps.'],
    ['Easier day', 'Walk 15-20 minutes, gentle mobility. Recovery is training too.'],
    ['Single-leg strength, round 2', '3 x 8 split squats each leg. If last time felt easy, slow the lower to 4 seconds.'],
    ['Retest day', 'Same wall, same shoes, same warm-up. Standing reach, then highest jump reach. Reply with both numbers.'],
  ],
  Power: [
    ['Double jumps', '5 x 2 reps. Jump, land, jump again straight away. Full recovery between sets.'],
    ['Quick hops, low volume', '4 x 5 small fast hops. Fast off the floor, soft landings. Stop if contacts get slow.'],
    ['Landing quality', '4 x 3 jumps, land soft and hold 1 second. Power needs brakes too.'],
    ['Double jumps + game jumps', '4 x 2 double jumps, then 4 approach jumps. Full recovery. Quality over quantity.'],
    ['Easier day', 'Walk 15-20 minutes, gentle mobility. Fresh legs jump higher.'],
    ['Fast contacts', '5 x 3 quick hops. Short ground time, tall posture, stop the set when speed drops.'],
    ['Retest day', 'Same wall, same shoes, same warm-up. Standing reach, then highest jump reach. Reply with both numbers.'],
  ],
  Mechanics: [
    ['Rapid taps', '3 x 5 reps, hands high. Small fast jumps with a quick arm swing. Jump tall, not just hard.'],
    ['Approach and take-off', '6 approach jumps at 70% effort. Practise the last two steps and arm swing timing.'],
    ['Landing quality', '4 x 3 jumps, land soft and hold 1 second. Film one set from the side if you can.'],
    ['Rapid taps + rim touches', '3 x 5 rapid taps, then 5 max-effort touches. Full recovery between max jumps.'],
    ['Easier day', 'Walk 15-20 minutes, gentle mobility. Let the nervous system recharge.'],
    ['Arm swing timing', '4 x 4 jumps focusing only on swinging arms up hard as you leave the floor.'],
    ['Retest day', 'Same wall, same shoes, same warm-up. Standing reach, then highest jump reach. Reply with both numbers.'],
  ],
  Recovery: [
    ['Pain-free movement only', 'No jumping. Walk, stretch gently, move only in ways that do not hurt.'],
    ['Walking + mobility', '15-20 minute walk plus gentle mobility. Note honestly: is pain settling, same, or worse?'],
    ['Check in', 'If pain keeps coming back, see a qualified professional before jumping again. This is not a diagnosis.'],
    ['Gentle strength, pain-free range', '2 x 8 slow sit-to-stands from a chair, only if completely pain-free. Stop if pain appears.'],
    ['Easier day', 'Walk and rest. Recovery first, always.'],
    ['Pain-free movement', 'Gentle mobility again. Only progress when daily movement is pain-free.'],
    ['Retest check', 'Do not max-jump through pain. If fully pain-free and cleared to jump, retest gently: standing reach, then jump reach. Otherwise reply and tell us how it feels.'],
  ],
};
export function limiterFixMessages(env, lead, buildUrl, tasterUrl) {
  const name = lead.firstName || 'Player';
  const limiter = LIMITER_FIX_DAYS[lead.result] ? lead.result : 'Power';
  const days = LIMITER_FIX_DAYS[limiter];
  const price = 'Founding athlete price is £17 for the first 20 paid buyers, then £27. 14-day fit guarantee: rebuild or refund if it does not fit you.';
  const m = lead.measurements;
  const measureLine = m ? 'Your starting vertical: ' + m.verticalCm + 'cm. Gap to the rim: ' + (m.rimGapCm > 0 ? m.rimGapCm + 'cm' : 'already at rim height') + '. Day 7 we measure again, same way.' : 'No measurements yet? Mark standing reach and jump reach on a wall today so day 7 means something.';
  return days.map(function (d, i) {
    const day = i + 1;
    const lines = ['Hi ' + name + ',', 'Day ' + day + ' of your 7-Day ' + limiter + ' Fix: ' + d[0] + '.', d[1]];
    if (day === 1) lines.push(measureLine);
    if (day === 2) lines.push('Two days in. The full six weeks builds on exactly this, progressed week by week around your position, equipment, schedule and pain. ' + price);
    if (day === 7) lines.push('Real numbers only. No guaranteed inches — just honest measurement. ' + price);
    lines.push('Check-in: reply with done / skipped / pain, and one honest word on how it felt.');
    const cta = day === 2 || day === 7 ? ['Build my custom plan', buildUrl] : ['Open my Day 0 taster', tasterUrl];
    return { delayHours: day * 24, kind: 'limiter_fix_day_' + day, message: wrap(env, lead, 'Day ' + day + ': ' + d[0] + ' — your ' + limiter + ' fix', lines, cta[0], cta[1]) };
  });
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
export async function scheduleMessages(env, lead, items, opts) {
  if (!lead || lead.status === 'unsubscribed') return [];
  const allowed = lead.marketing === true || (opts && opts.allowRequestedFix && lead.fixRequested === true);
  if (!allowed) return [];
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
  return offer && offer.founding ? 'Founding athlete price: £17 one-off.' : 'Full custom build: £27 one-off.';
}
