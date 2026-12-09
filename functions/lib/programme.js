// VERT LAB programme generator — shared by checkout/webhook/programme APIs.
// Stateless and deterministic: the same inputs always produce the same
// programme, so it can be regenerated from Stripe metadata at any time.
// No database, no gym required. Equipment adapts the exercise selection.
// Inputs: { name, position, ageBand, days (2-5), equipment,
//           limiter (Strength|Power|Mechanics|Recovery|null),
//           jumpLevel, goals, addStrength, addNutrition }
// Exports: generateProgramme(inputs) -> { title, html, text, summary }

const LIMITERS = ['Strength', 'Power', 'Mechanics', 'Recovery'];
const EQUIPMENT = ['None', 'Dumbbells', 'Full gym'];

export function normaliseInputs(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const days = Math.min(5, Math.max(2, parseInt(r.days, 10) || 3));
  return {
    name: String(r.name || 'Player').slice(0, 60),
    position: String(r.position || 'No set position').slice(0, 40),
    ageBand: String(r.ageBand || '16-18').slice(0, 20),
    days,
    equipment: EQUIPMENT.includes(r.equipment) ? r.equipment : 'None',
    limiter: LIMITERS.includes(r.limiter) ? r.limiter : null,
    jumpLevel: String(r.jumpLevel || 'Never tested').slice(0, 40),
    goals: String(r.goals || '').slice(0, 200),
    addStrength: r.addStrength === true || r.addStrength === 'true',
    addNutrition: r.addNutrition === true || r.addNutrition === 'true',
  };
}

function ex(name, sets, reps, rest, cue) {
  return { name, sets, reps, rest, cue };
}

// Equipment-adapted strength moves. Week number scales sets/reps.
function strengthBlock(equipment, week, isDeload, isPeak) {
  const vol = isDeload ? 2 : isPeak ? 4 : 3;
  if (equipment === 'Full gym') {
    return [
      ex('Back squat', vol, isPeak ? '3' : '5', '2–3 min', 'Chest tall, knees track over toes, full depth you control.'),
      ex('Romanian deadlift', vol, '6', '2 min', 'Hips back, flat back, feel the hamstrings load.'),
      ex('Hip thrust', vol, '8', '90 sec', 'Squeeze glutes hard at the top, ribs down.'),
    ];
  }
  if (equipment === 'Dumbbells') {
    return [
      ex('Goblet squat', vol, '8', '2 min', 'Elbows inside knees, chest tall.'),
      ex('Dumbbell Romanian deadlift', vol, '8', '2 min', 'Hips back, dumbbells close to shins.'),
      ex('Split squat', vol, '8 each leg', '90 sec', 'Lower for 3 seconds, front knee over toes.'),
    ];
  }
  return [
    ex('Split squat', vol, '8 each leg', '90 sec', 'Lower for 3 seconds, front knee over toes.'),
    ex('Single-leg hip thrust', vol, '8 each leg', '90 sec', 'Squeeze glutes at the top, no arching your back.'),
    ex('Nordic curl (assisted)', vol, '5', '2 min', 'Lower slowly, use hands to push back up. Only as far as you control.'),
  ];
}

function jumpBlock(limiter, week, isDeload, isPeak) {
  const reps = isDeload ? '3 × 3' : isPeak ? '5 × 3' : '4 × 3';
  const base = [
    ex('Double jumps', 4, '2', '60–90 sec', 'Jump, land, jump again straight away — no deep dip. Land soft.'),
    ex('Rapid taps', 3, '5', '60 sec', 'Hands high, small fast jumps, quick arm swing.'),
    ex('Second-jump putbacks', 3, '4', '60 sec', 'Jump, land, jump again at the rim/board. Hands high throughout.'),
  ];
  if (limiter === 'Mechanics') {
    return [ex('Rapid taps', 4, '5', '60 sec', 'Hands high, jump tall not just hard.'), ex('Approach jumps (2-step)', 3, '3', '90 sec', 'Last two steps fast, plant, arms up.'), base[0]];
  }
  if (limiter === 'Recovery') {
    return [ex('Pain-free hops in place', 2, '5', '60 sec', 'Only if completely pain-free. Stop if anything hurts.'), ex('Landing practice (low box/step)', 3, '3', '60 sec', 'Step off, land soft, knees over toes, hold 2 seconds.')];
  }
  if (limiter === 'Power') {
    return [ex('Double jumps', 5, '2', '60–90 sec', 'No deep dip between jumps.'), ex('Broad jumps', 3, '3', '90 sec', 'Stick every landing for 2 seconds.'), base[2]];
  }
  return base; // Strength limiter: standard jump block, strength does the work.
}

const WARMUP = [
  '5 min easy movement (jog / skip / bike)',
  'Leg swings 10 each way, hip circles 10 each way',
  'Bodyweight squats × 10, lunges × 6 each leg',
  '3 easy sub-max jumps, landing soft',
];

const WEEK_FOCUS = {
  1: 'Learn the movements. Every rep clean, landings soft. Leave 2 reps in the tank.',
  2: 'Add a little load / height. Same movements, slightly harder.',
  3: 'Hardest training week. Push the jump volume — this is where the work happens.',
  4: 'DELOAD — cut volume roughly in half. Same movements, fewer sets, no maximal jumps. Recover.',
  5: 'Build back up. Heavier / higher than week 3, but fresh from the deload.',
  6: 'PEAK — low volume, high quality. Fewer, sharper jumps. Finish fresh, not tired.',
};

export function generateProgramme(rawInputs) {
  const inp = normaliseInputs(rawInputs);
  const limiter = inp.limiter || 'Power';
  const isYouth = inp.ageBand === '13-15';
  const weeks = [];
  for (let w = 1; w <= 6; w++) {
    const isDeload = w === 4;
    const isPeak = w === 6;
    const sessions = [];
    // Session templates by day count: A = jump+strength, B = strength,
    // C = jump/mechanics, D = strength (add-on / extra), E = low-volume jump.
    const plan = ['A', 'B', 'C', 'D', 'E'].slice(0, inp.days);
    plan.forEach(function (kind, i) {
      let title, blocks;
      if (kind === 'A') { title = 'Jump + strength'; blocks = [...jumpBlock(limiter, w, isDeload, isPeak), ...strengthBlock(inp.equipment, w, isDeload, isPeak)]; }
      else if (kind === 'B') { title = 'Strength'; blocks = strengthBlock(inp.equipment, w, isDeload, isPeak); }
      else if (kind === 'C') { title = 'Jump + mechanics'; blocks = [...jumpBlock(limiter, w, isDeload, isPeak), ex('Landing holds', 3, '3', '60 sec', 'Land soft, hold 2 seconds, knees over toes.')]; }
      else if (kind === 'D') { title = inp.addStrength ? 'Strength add-on session' : 'Strength (lighter)'; blocks = strengthBlock(inp.equipment, w, isDeload, isPeak); }
      else { title = 'Low-volume jumps'; blocks = [ex('Rapid taps', 3, '5', '60 sec', 'Hands high.'), ex('Double jumps', 3, '2', '60–90 sec', 'No deep dip.')]; }
      if (isDeload) blocks = blocks.map(function (b) { return { ...b, sets: Math.max(2, b.sets - 1) }; });
      sessions.push({ day: i + 1, title, minutes: isDeload ? '30 min' : '30–60 min', blocks });
    });
    weeks.push({ week: w, focus: WEEK_FOCUS[w], sessions });
  }

  const recoveryNote = limiter === 'Recovery'
    ? 'RECOVERY FIRST: you reported pain. Do no jumping that hurts. Start with the pain-free movements in week 1 and only add jump volume when you have had 7 pain-free days. This programme is not a diagnosis — if pain keeps coming back, see a qualified professional.'
    : 'If anything hurts, stop that exercise. Soreness is normal; sharp pain is not.';

  const summary = `${inp.name} — ${inp.position}, ${inp.ageBand}, ${inp.days} days/week, ${inp.equipment}, limiter: ${limiter}. 6 weeks, deload week 4, peak week 6.` + (inp.addStrength ? ' Includes Strength add-on.' : '') + (inp.addNutrition ? ' Includes Nutrition Tracker.' : '');

  // ---- HTML ----
  let html = `<h1>VERT LAB — Your 6-Week Programme</h1>
<p><strong>${escapeHtml(inp.name)}</strong> · ${escapeHtml(inp.position)} · Age ${escapeHtml(inp.ageBand)} · ${inp.days} days/week · Equipment: ${escapeHtml(inp.equipment)} · Limiter: ${limiter}</p>
${inp.goals ? `<p>Your goal: ${escapeHtml(inp.goals)}</p>` : ''}
<p>${escapeHtml(recoveryNote)}</p>
<p><strong>Warm-up (every session):</strong></p><ul>${WARMUP.map(function (s) { return `<li>${escapeHtml(s)}</li>`; }).join('')}</ul>
<p><strong>Landing cues (every jump):</strong> land soft, knees track over toes, hips back, hold the landing for a beat. Never jump through pain.${isYouth ? ' Under-16s: keep loads moderate and technique first — no maximal lifting.' : ''}</p>`;
  weeks.forEach(function (wk) {
    html += `<h2>Week ${wk.week} — ${wk.week === 4 ? 'Deload' : wk.week === 6 ? 'Peak' : 'Build'}</h2><p>${escapeHtml(wk.focus)}</p>`;
    wk.sessions.forEach(function (s) {
      html += `<h3>Session ${s.day} — ${escapeHtml(s.title)} (${s.minutes})</h3><table><tr><th>Exercise</th><th>Sets × Reps</th><th>Rest</th><th>Cue</th></tr>`;
      s.blocks.forEach(function (b) { html += `<tr><td>${escapeHtml(b.name)}</td><td>${b.sets} × ${escapeHtml(String(b.reps))}</td><td>${escapeHtml(b.rest)}</td><td>${escapeHtml(b.cue)}</td></tr>`; });
      html += '</table>';
    });
  });
  if (inp.addStrength) {
    html += `<h2>Strength add-on</h2><p>Extra strength sessions are already built into your week (Session D and the strength blocks above). Each week add one set to your main strength lift versus the week before, except deload week 4 where you cut back.</p>`;
  }
  if (inp.addNutrition) {
    html += `<h2>Nutrition Tracker</h2><p>Each day, tick off: protein at every meal · a palm of protein at lunch and dinner · water (aim for 6–8 glasses) · a fruit or vegetable at every meal · sleep 8+ hours. Score yourself out of 5 each day and look for the pattern across the week — consistency beats perfection.</p>
<table><tr><th>Day</th><th>Protein at every meal</th><th>Water</th><th>Fruit / veg</th><th>Sleep 8h+</th><th>Score /5</th></tr>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return `<tr><td>${d}</td><td>☐</td><td>☐</td><td>☐</td><td>☐</td><td></td></tr>`; }).join('')}</table>`;
  }
  html += `<p class="small muted">VERT LAB — Build your bounce. vertlab.co.uk · This programme is general training information, not medical advice. Stop any exercise that causes pain and seek qualified advice if pain persists.</p>`;

  // ---- Plain text (for email) ----
  let text = `VERT LAB — YOUR 6-WEEK PROGRAMME\n${summary}\n\n${recoveryNote}\n\nWARM-UP (every session):\n${WARMUP.map(function (s) { return '- ' + s; }).join('\n')}\n`;
  weeks.forEach(function (wk) {
    text += `\nWEEK ${wk.week}: ${wk.focus}\n`;
    wk.sessions.forEach(function (s) {
      text += `\n  Session ${s.day} — ${s.title} (${s.minutes})\n`;
      s.blocks.forEach(function (b) { text += `    - ${b.name}: ${b.sets} x ${b.reps}, rest ${b.rest}. ${b.cue}\n`; });
    });
  });
  if (inp.addNutrition) text += '\nNUTRITION TRACKER: each day tick protein at every meal, water, fruit/veg, sleep 8h+. Score /5 per day.\n';
  text += '\nVERT LAB — vertlab.co.uk. General training information, not medical advice.\n';

  return { title: 'VERT LAB 6-Week Programme', inputs: inp, summary, html, text };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Short, URL-safe encoding of programme inputs for /programme.html?data=...
export function encodeInputs(inp) {
  const n = normaliseInputs(inp);
  const json = JSON.stringify(n);
  // base64url without Buffer (works in Workers/Pages Functions).
  let bin = '';
  const bytes = new TextEncoder().encode(json);
  bytes.forEach(function (b) { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeInputs(data) {
  try {
    const b64 = String(data).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return normaliseInputs(JSON.parse(new TextDecoder().decode(bytes)));
  } catch (e) { return null; }
}
