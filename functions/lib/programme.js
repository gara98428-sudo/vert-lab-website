// VERT LAB programme generator — shared by checkout/webhook/programme APIs.
// Stateless and deterministic: the same inputs always produce the same
// programme, so it can be regenerated from Stripe metadata at any time.
// Format copies the sample personalised plan (VERT_LAB_Sample_Personalised_Plan.pdf):
// cover (PREPARED FOR [NAME], days | 30-50 min | Built from your answers | date),
// per week "WEEK X OF 6 | FOCUS", "This week:" line, "WHAT WE CHANGED FOR YOU",
// session tables (Exercise | Sets x reps | Rest | Contacts | Coaching focus,
// H = high-intensity, L = low-intensity), STOP RULES, and a session log.
// No database, no gym required. Equipment adapts the exercise selection.
// Inputs: { name, position, ageBand, days (2-5), equipment,
//           limiter (Strength|Power|Mechanics|Recovery|null),
//           jumpLevel, goals, addStrength, addNutrition,
//           pain ('No'|'Knees'|'Ankles'|'Back'|'Other'), date (ISO, purchase date) }
// Exports: generateProgramme(inputs) -> { title, html, text, summary, weeks, changes, cover }

const LIMITERS = ['Strength', 'Power', 'Mechanics', 'Recovery'];
const EQUIPMENT = ['None', 'Dumbbells', 'Full gym'];
const PAINS = ['No', 'Knees', 'Ankles', 'Back', 'Other'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function todayISO() {
  const d = new Date();
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}

export function formatDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m) return String(iso || '');
  return parseInt(m[3], 10) + ' ' + MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1];
}

function numOrNull(v, lo, hi) { const n = parseFloat(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; }
function str(v) { return String(v || '').slice(0, 60); }
export function normaliseInputs(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const days = Math.min(5, Math.max(2, parseInt(r.days, 10) || 3));
  let date = todayISO();
  if (typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(r.date)) date = r.date.slice(0, 10);
  else if (typeof r.date === 'number' && r.date > 0) date = new Date(r.date).toISOString().slice(0, 10);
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
    pain: PAINS.includes(r.pain) ? r.pain : 'No',
    heightCm: numOrNull(r.heightCm, 120, 235), standingReachCm: numOrNull(r.standingReachCm, 150, 300),
    jumpReachCm: numOrNull(r.jumpReachCm, 150, 360), jumpStyle: str(r.jumpStyle), approachGain: str(r.approachGain),
    trainingHistory: str(r.trainingHistory), strengthMarker: str(r.strengthMarker),
    ankleMobility: str(r.ankleMobility), landing: str(r.landing), schedule: str(r.schedule), goal: str(r.goal),
    date,
  };
}

// ---- Exercise helpers ----
// Jump exercise: contacts are computed from sets x reps (H or L).
function jumpEx(name, sets, reps, rest, type, cue, changed) {
  return { name, sets, reps: String(reps), rest, contacts: (sets * reps) + ' ' + type, cue, changed: !!changed, h: type === 'H' ? sets * reps : 0, l: type === 'L' ? sets * reps : 0 };
}
// Non-jump exercise: no contacts.
function ex(name, sets, reps, rest, cue, changed) {
  return { name, sets, reps: String(reps), rest, contacts: '-', cue, changed: !!changed, h: 0, l: 0 };
}

// ---- Personalised changes ----
// Every entry is generated from the buyer's own answers. Never invent a
// pain or injury the user did not report.
function buildChanges(inp) {
  const personal = [];
  const addP = (title, detail) => personal.push({ title, detail });
  if (inp.standingReachCm && inp.jumpReachCm && inp.jumpReachCm > inp.standingReachCm) {
    const vert = inp.jumpReachCm - inp.standingReachCm, gap = 305 - inp.jumpReachCm;
    addP('Your numbers', 'Standing reach ' + inp.standingReachCm + 'cm, jump reach ' + inp.jumpReachCm + 'cm = ' + vert + 'cm vertical. ' + (gap > 0 ? gap + 'cm short of the rim (305cm). Week 6 retest: same wall, same method, beat ' + inp.jumpReachCm + 'cm.' : 'You are at or above rim height — week 6 retest is about repeatability under fatigue.'));
  }
  if (inp.position === 'Guard') addP('Built for a guard', 'First-step and one-foot take-off work in every jump session; landing volume kept lower so legs stay fresh for games.');
  if (inp.position === 'Centre') addP('Built for a centre', 'Two-foot power and landing load prioritised; extra calf/ankle stiffness work for repeated second jumps.');
  if (inp.position === 'Wing' || inp.position === 'Forward') addP('Built for a ' + inp.position.toLowerCase(), 'Approach-jump mechanics plus two-foot finishing power, matched to how wings/forwards actually leave the floor.');
  if (inp.approachGain === 'Same or lower') addP('Approach jump flagged', 'Your running jump adds nothing over standing — that is free height. Approach rhythm work is in weeks 1-3 before load goes up.');
  if (inp.ankleMobility === 'Under 5cm') addP('Ankle mobility flagged', 'Under 5cm knee-to-wall limits your dip. Daily ankle rocks added; heel lift allowed on split squats until it improves.');
  if (inp.landing === 'Knees cave in' || inp.landing === 'I stumble') addP('Landing control first', 'You reported ' + inp.landing.toLowerCase() + ' landings, so landing holds come before reactive jumps every session.');
  if (inp.strengthMarker) addP('Loads set from your marker', 'Split squat marker: ' + inp.strengthMarker + ' reps. ' + (inp.strengthMarker === 'Under 8' ? 'Starting bodyweight, tempo first.' : inp.strengthMarker === '25+ easy' ? 'You start loaded — bodyweight would undertrain you.' : 'Light load from week 2 if reps stay clean.'));
  if (inp.schedule === '4+ sessions') addP('Fitted around your schedule', '4+ team sessions/games a week: jump contacts capped and heavy work kept away from game day. Tell us your game day and we will pin the days.');
  if (inp.goal) addP('Goal: ' + inp.goal, 'Session finishers point at this goal; week 6 retest measures it directly.');

  const limiter = inp.limiter || 'Power';
  const out = [];
  const add = function (title, detail) {
    if (!out.some(function (c) { return c.title === title; })) out.push({ title, detail });
  };
  if (inp.pain === 'Knees') {
    add('Reactive drop > Step-down and stick (20 cm)', 'You told us your knee hurts when landing, so we swapped the reactive drop for a controlled landing.');
    add('Jump volume reduced by about one third', 'Fewer sets on CMJ, broad jumps and pogo hops while your knee settles.');
    add('Box height capped at 20 cm', 'Held at the low end until landings feel easy and pain-free.');
  } else if (inp.pain === 'Ankles') {
    add('Reactive jumps > Step-down and stick', 'You told us your ankle hurts when landing, so we swapped reactive jumps for controlled landings.');
    add('Jump volume reduced by about one third', 'Fewer sets and no maximal hopping while your ankle settles.');
    add('No maximal hopping', 'Hops stay low and pain-free — stop the set if your ankle complains.');
  } else if (inp.pain === 'Back') {
    add('No loaded spinal flexion', 'You told us your back hurts, so we removed loaded hinges that round your back.');
    add('Hinge volume reduced', 'Fewer hinge sets, replaced with glute work and core-first movements.');
    add('Core-first before jumps', 'Dead bug and side plank come before jumping, so your trunk is braced.');
  } else if (inp.pain === 'Other') {
    add('Reactive jumps removed', 'You told us you have pain when jumping, so reactive jumps are out for now.');
    add('Controlled landings only', 'Step-down and stick and landing practice only — no rebounding.');
    add('Jump volume reduced by about one third', 'Fewer sets while things settle.');
  } else if (limiter === 'Recovery') {
    add('Reactive jumps removed', 'You chose Recovery as your limiter, so reactive jumps are out for now.');
    add('Controlled landings only', 'Step-down and stick and landing practice only — no rebounding.');
    add('Jump volume reduced by about one third', 'Fewer sets while things settle.');
  }
  if (limiter === 'Strength') {
    add('Single-leg strength prioritised', 'Split squats and single-leg work come first — your limiter is strength.');
    add('Extra strength sets', 'One extra set on your main strength lift each week (except deload).');
  } else if (limiter === 'Mechanics') {
    add('Approach and take-off prioritised', 'Approach jumps and arm swing come first — your limiter is mechanics.');
  } else if (limiter === 'Power' && inp.pain === 'No') {
    add('Reactive and double jumps prioritised', 'Double jumps and reactive work come first — your limiter is power.');
  }
  if (inp.equipment === 'None') {
    add('Bodyweight only — no box needed', 'No gym and no equipment: use a low step for step-downs, and bodyweight for everything else.');
  } else if (inp.equipment === 'Dumbbells') {
    add('Dumbbell versions throughout', 'Goblet squats, dumbbell Romanian deadlifts and split squats — no barbell needed.');
  }
  if (inp.ageBand === '13-15') {
    add('Loads moderate, technique first', 'You are 13–15, so loads stay moderate and technique comes before weight — no maximal lifting.');
  }
  if (inp.days === 2) {
    add('Condensed 2-session week', 'Two sessions a week, so each one combines jumping and strength — no extra volume added.');
  }
  if (inp.jumpLevel === 'Never tested') {
    add('Start low, build landing quality first', 'You have never tested your jump, so week 1 starts low and builds landing quality before height.');
  }
  if (out.length === 0) {
    out.push({
      title: 'Built from your answers: ' + inp.days + ' days a week, ' + inp.equipment.toLowerCase() + ' equipment, ' + limiter + ' limiter',
      detail: 'No pain was reported, so nothing was swapped out — the programme is built around your days, equipment and limiter as you entered them.',
    });
  }
  return [...personal, ...out];
}

// ---- Stop rules (tailored to reported pain, plus generic rules) ----
function stopRules(inp, hasJumps) {
  if (!hasJumps) {
    return 'End the set if your form breaks, the load shifts you out of position, or a joint complains. Stop and rest on sharp joint pain, pain that changes how you move, or dizziness.';
  }
  let specific;
  if (inp.pain === 'Knees') specific = 'End the set if your landing gets loud, your knee moves inward or you lose balance.';
  else if (inp.pain === 'Ankles') specific = 'End the set if your landing gets loud, your ankle rolls or you lose balance.';
  else if (inp.pain === 'Back') specific = 'End the set if your lower back rounds or aches, or you lose balance.';
  else if (inp.pain === 'Other' || inp.limiter === 'Recovery') specific = 'End the set if your landing gets loud, you lose balance, or the painful area complains.';
  else specific = 'End the set if your landing gets loud, your knee moves inward or you lose balance.';
  return specific + ' Stop and rest on sharp joint pain, pain that changes how you move, or dizziness.';
}

// ---- Strength block (equipment-adapted, pain-adapted) ----
function strengthBlock(inp, week, isDeload, isPeak) {
  // Real arc: W1 learn, W2 load up, W3 extra set, W4 deload, W5 heaviest, W6 sharp.
  let vol = [3, 3, 4, 2, 4, 3][week - 1] || 3;
  if (inp.limiter === 'Strength' && !isDeload && !isPeak) vol += 1;
  if (inp.ageBand === '13-15') vol = Math.min(vol, 3);
  const mainVol = Math.min(5, vol + (inp.addStrength && [2, 3, 5].includes(week) ? 1 : 0));
  const loadCue = week === 2 ? ' Add a little load versus week 1 if reps stay clean.'
    : week === 3 ? ' Heavier than week 2 — last 2 reps should feel hard.'
    : week === 5 ? ' Heaviest clean load of the block.'
    : week === 6 ? ' Heavy and perfect — stop before form grinds.' : '';
  const youthCue = inp.ageBand === '13-15' ? ' Technique first — no maximal lifting.' : '';
  if (inp.pain === 'Back') {
    return [
      ex('Goblet squat', mainVol, '8', '2 min', 'Chest tall, knees track over toes.' + youthCue + loadCue),
      ex('Single-leg hip thrust', vol, '8 each leg', '90 sec', 'Squeeze glutes at the top, ribs down, no arching your back.'),
      ex('Split squat', vol, '8 each leg', '90 sec', 'Lower for 3 seconds, front knee over toes.'),
      ex('Dead bug', 3, '12 total', '45 sec', 'Ribs down, lower back flat.'),
      ex('Single-leg calf raise', 3, '12 each leg', '45 sec', 'Full stretch at the bottom, pause at the top.'),
      ex('Side plank', 2, '30 sec each side', '45 sec', 'Hips stacked, ribs down, breathe.'),
    ];
  }
  if (inp.equipment === 'Full gym') {
    return [
      ex('Back squat', mainVol, isPeak ? '3' : week === 5 ? '4' : '5', '2–3 min', 'Chest tall, knees track over toes, full depth you control.' + youthCue + loadCue),
      ex('Romanian deadlift', vol, '6', '2 min', 'Hips back, flat back, feel the hamstrings load.'),
      ex('Hip thrust', vol, '8', '90 sec', 'Squeeze glutes hard at the top, ribs down.'),
      ex('Single-leg calf raise', 3, '12 each leg', '45 sec', 'Full stretch at the bottom, pause at the top.'),
      ex('Dead bug', 3, '12 total', '45 sec', 'Ribs down, lower back flat.'),
    ];
  }
  if (inp.equipment === 'Dumbbells') {
    return [
      ex('Goblet squat', mainVol, week === 5 ? '6' : '8', '2 min', 'Elbows inside knees, chest tall.' + youthCue + loadCue),
      ex('Dumbbell Romanian deadlift', vol, '8', '2 min', 'Hips back, dumbbells close to shins.'),
      ex('Split squat', vol, '8 each leg', '90 sec', 'Lower for 3 seconds, front knee over toes.'),
      ex('Single-leg calf raise', 3, '12 each leg', '45 sec', 'Full stretch at the bottom, pause at the top.'),
      ex('Dead bug', 3, '12 total', '45 sec', 'Ribs down, lower back flat.'),
    ];
  }
  return [
    ex('Split squat', mainVol, week === 5 ? '10 each leg' : '8 each leg', '90 sec', 'Lower for 3 seconds, front knee over toes.' + loadCue),
    ex('Single-leg hip thrust', vol, '8 each leg', '90 sec', 'Squeeze glutes at the top, no arching your back.'),
    ex('Nordic curl (assisted)', vol, '5', '2 min', 'Lower slowly, use hands to push back up. Only as far as you control.'),
    ex('Single-leg calf raise', 3, '12 each leg', '45 sec', 'Full stretch at the bottom, pause at the top.'),
    ex('Dead bug', 3, '12 total', '45 sec', 'Ribs down, lower back flat.'),
  ];
}

// ---- Jump block ----
// Pain programmes NEVER contain a drop jump or maximal reactive jump.
// The step-down and stick is the swapped-in exercise (changed: true).
function progressJump(blocks, week, isDeload, isPeak) {
  if (isDeload) return blocks;
  return blocks.map(function (b, i) {
    if (b.contacts === '-') return b;
    let sets = b.sets, reps = parseInt(b.reps, 10), name = b.name, cue = b.cue;
    if (week === 1 && i === 0) sets = Math.max(2, sets - 1);
    if (week === 2 && b.l) reps += 2;
    if (week === 3 && i === 0) sets += 1;
    if (week === 5 && i < 2) sets += 1;
    if (week === 5 && name.indexOf('Drop jump (30 cm') === 0) { name = 'Drop jump (40 cm box)'; cue = 'Higher box than week 3. Step off, land, rebound fast. Landings must stay quiet.'; }
    if (isPeak) { sets = Math.max(2, sets - 1); reps = Math.max(2, reps - 1); }
    return jumpEx(name, sets, reps, b.rest, b.h ? 'H' : 'L', cue, b.changed);
  });
}
function jumpBlockRaw(inp, week, isDeload, isPeak) {
  const limiter = inp.limiter || 'Power';
  const pain = inp.pain;
  const hasPain = pain !== 'No' || limiter === 'Recovery';
  if (hasPain) {
    const out = [
      jumpEx('Step-down and stick (20 cm box)', 3, 4, '90 sec', 'H', 'Step off, land quietly in a quarter squat, hold 2 s. No rebound.', true),
      jumpEx('Countermovement jump (CMJ), full effort', 2, 4, '90 sec', 'H', 'Maximal intent every rep. Stop the set if landings get loud.', false),
      jumpEx('Broad jump and stick', 2, 3, '90 sec', 'H', 'Aim for distance, stick the landing for 2 s.', false),
    ];
    if (pain === 'Ankles') {
      out.push(jumpEx('Low hops in place (pain-free only)', 2, 8, '45 sec', 'L', 'Stay low and light. Stop if your ankle complains.', false));
    } else if (pain === 'Back') {
      out.push(ex('Dead bug', 3, '12 total', '45 sec', 'Ribs down, lower back flat.'));
    } else if (pain === 'Other') {
      out.push(jumpEx('Landing practice (low step)', 3, 3, '60 sec', 'L', 'Step off, land soft, knees over toes, hold 2 seconds.', false));
    } else {
      // Knees (sample) and generic Recovery: pogo hops, reduced.
      out.push(jumpEx('Pogo hops', 2, 10, '45 sec', 'L', 'Ankles do the work. Stay light and quiet.', false));
    }
    if (isDeload) return out.map(function (b) { return b.contacts === '-' ? b : jumpEx(b.name, Math.max(2, b.sets - 1), parseInt(b.reps, 10), b.rest, b.h ? 'H' : 'L', b.cue, b.changed); });
    return out;
  }
  // No pain: normal programme, with drop jumps in the harder weeks.
  if (isDeload) {
    return [
      jumpEx('Countermovement jump (CMJ), sub-max', 3, 3, '90 sec', 'H', 'Smooth and quiet, not maximal.'),
      jumpEx('Rapid taps', 3, 5, '60 sec', 'L', 'Hands high, small fast jumps.'),
      jumpEx('Landing practice (low step)', 3, 3, '60 sec', 'L', 'Land soft, hold 2 seconds, knees over toes.'),
    ];
  }
  if (limiter === 'Mechanics') {
    const list = [
      jumpEx('Rapid taps', 4, 5, '60 sec', 'L', 'Hands high, jump tall not just hard.'),
      jumpEx('Approach jumps (2-step)', 3, 3, '90 sec', 'H', 'Last two steps fast, plant, arms up.'),
      jumpEx('Double jumps', 3, 2, '60–90 sec', 'H', 'Jump, land, jump again straight away — no deep dip. Land soft.'),
    ];
    if (week >= 3) list.push(jumpEx('Drop jump (30 cm box)', 3, 3, '90 sec', 'H', 'Step off, land, rebound fast. Landings must stay quiet.'));
    return isPeak ? list.slice(0, 3) : list;
  }
  if (limiter === 'Power') {
    const list = [
      jumpEx('Double jumps', isPeak ? 4 : 5, 2, '60–90 sec', 'H', 'No deep dip between jumps.'),
      jumpEx('Broad jumps', 3, 3, '90 sec', 'H', 'Stick every landing for 2 seconds.'),
      jumpEx('Second-jump putbacks', 3, 4, '60 sec', 'H', 'Jump, land, jump again at the rim/board. Hands high throughout.'),
    ];
    if (week >= 3 && !isPeak) list.push(jumpEx('Drop jump (30 cm box)', 3, 3, '90 sec', 'H', 'Step off, land, rebound fast. Landings must stay quiet.'));
    if (isPeak) return list.slice(0, 2).concat([jumpEx('Rapid taps', 3, 5, '60 sec', 'L', 'Hands high, small fast jumps.')]);
    return list;
  }
  // Strength limiter (and default): standard jump block.
  const list = [
    jumpEx('Double jumps', 4, 2, '60–90 sec', 'H', 'Jump, land, jump again straight away — no deep dip. Land soft.'),
    jumpEx('Rapid taps', 3, 5, '60 sec', 'L', 'Hands high, small fast jumps, quick arm swing.'),
    jumpEx('Second-jump putbacks', 3, 4, '60 sec', 'H', 'Jump, land, jump again at the rim/board. Hands high throughout.'),
  ];
  if (week >= 3 && !isPeak) list.push(jumpEx('Drop jump (30 cm box)', 3, 3, '90 sec', 'H', 'Step off, land, rebound fast. Landings must stay quiet.'));
  return list;
}

function jumpBlock(inp, week, isDeload, isPeak) {
  return progressJump(jumpBlockRaw(inp, week, isDeload, isPeak), week, isDeload, isPeak);
}

const WARMUP = [
  '5 min easy movement (jog / skip / bike)',
  'Leg swings 10 each way, hip circles 10 each way',
  'Bodyweight squats × 10, lunges × 6 each leg',
  '3 easy sub-max jumps, landing soft',
];

const WEEK_META = [
  { title: 'FOUNDATION', focus: 'Learn the movements. Every rep clean, landings soft. Leave 2 reps in the tank.' },
  { title: 'STRENGTH BUILD', focus: 'Add a little load. Same movements, slightly harder. Keep landings quiet.' },
  { title: 'POWER BUILD', focus: 'Move from landing to reacting. Keep full recovery between sets. Quiet landings are your quality check.' },
  { title: 'DELOAD', focus: 'Cut volume roughly in half. Same movements, fewer sets, no maximal jumps. Recover.' },
  { title: 'POWER PEAK', focus: 'Build back up. Heavier / higher than week 3, but fresh from the deload.' },
  { title: 'PEAK', focus: 'Low volume, high quality. Fewer, sharper jumps. Finish fresh, not tired.' },
];

const SESSION_TITLES = {
  A: 'Power and Landing',
  B: 'Strength',
  C: 'Jump and Mechanics',
  D: 'Strength add-on',
  E: 'Low-volume jumps',
};

export function generateProgramme(rawInputs) {
  const inp = normaliseInputs(rawInputs);
  const limiter = inp.limiter || 'Power';
  const changes = buildChanges(inp);
  const rules = stopRules(inp, true); // per-session below
  const isYouth = inp.ageBand === '13-15';
  const weeks = [];
  for (let w = 1; w <= 6; w++) {
    const isDeload = w === 4;
    const isPeak = w === 6;
    const sessions = [];
    const plan = ['A', 'B', 'C', 'D', 'E'].slice(0, inp.days);
    plan.forEach(function (kind, i) {
      let title, blocks;
      if (kind === 'A') { title = SESSION_TITLES.A; blocks = [...jumpBlock(inp, w, isDeload, isPeak), ...strengthBlock(inp, w, isDeload, isPeak)]; }
      else if (kind === 'B') { title = SESSION_TITLES.B; blocks = strengthBlock(inp, w, isDeload, isPeak); }
      else if (kind === 'C') {
        title = limiter === 'Mechanics' ? 'Approach and Take-off' : SESSION_TITLES.C;
        blocks = [...jumpBlock(inp, w, isDeload, isPeak), ex('Landing holds', 3, '3', '60 sec', 'Land soft, hold 2 seconds, knees over toes.')];
        if (inp.position === 'Guard') blocks.push(jumpEx('One-foot approach jumps (guard finisher)', 3, 2, '90 sec', 'H', 'Full-speed approach, one-foot take-off, reach as high as you can.', true));
        if (inp.position === 'Centre') blocks.push(jumpEx('Second-jump rebounds (centre finisher)', 3, 3, '90 sec', 'H', 'Jump, land, jump again immediately — own the second jump.', true));
        if (inp.goal === 'Dunk') blocks.push(jumpEx('Rim touches (dunk goal)', 2, 3, '90 sec', 'H', 'Approach and touch as high on the rim/backboard as you can.', true));
      } else if (kind === 'D') { title = inp.addStrength ? 'Strength add-on' : 'Strength (lighter)'; blocks = strengthBlock(inp, w, isDeload, isPeak); }
      else {
        title = SESSION_TITLES.E;
        blocks = inp.pain !== 'No' || limiter === 'Recovery'
          ? [jumpEx('Step-down and stick (20 cm box)', 3, 4, '90 sec', 'H', 'Step off, land quietly, hold 2 s. No rebound.', true), jumpEx('Landing practice (low step)', 3, 3, '60 sec', 'L', 'Land soft, hold 2 seconds.')]
          : [jumpEx('Rapid taps', 3, 5, '60 sec', 'L', 'Hands high.'), jumpEx('Double jumps', 3, 2, '60–90 sec', 'H', 'No deep dip.')];
      }
      const totalH = blocks.reduce(function (s, b) { return s + (b.h || 0); }, 0);
      const totalL = blocks.reduce(function (s, b) { return s + (b.l || 0); }, 0);
      sessions.push({
        day: i + 1, title, minutes: isDeload ? '30 min' : '30-50 min', blocks,
        totalH, totalL, stopRules: stopRules(inp, blocks.some(function (b) { return b.contacts !== '-'; })),
        log: { date: '', load: '', quality: '', notes: '', done: false },
      });
    });
    let focus = WEEK_META[w - 1].focus;
    if ((inp.pain !== 'No' || limiter === 'Recovery') && w === 3) focus = 'Controlled landings, slightly more volume. No rebounding yet — reacting comes back only after 7 pain-free days.';
    if ((inp.pain !== 'No' || limiter === 'Recovery') && w === 5) focus = 'Build back up carefully. More controlled landing volume, still no rebounding while pain is in the picture.';
    weeks.push({ week: w, title: WEEK_META[w - 1].title, focus, changes, sessions });
  }

  const cover = {
    name: inp.name, days: inp.days, minutes: '30-50 min', date: formatDate(inp.date), dateISO: inp.date,
    limiter, position: inp.position, ageBand: inp.ageBand, equipment: inp.equipment,
    jumpLevel: inp.jumpLevel, goals: inp.goals,
  };
  const recoveryNote = (inp.pain !== 'No' || limiter === 'Recovery')
    ? 'RECOVERY FIRST: you reported ' + (inp.pain !== 'No' ? inp.pain.toLowerCase() + ' pain' : 'a recovery limiter') + '. Do no jumping that hurts. Start with the pain-free movements in week 1 and only add jump volume when you have had 7 pain-free days. This programme is not a diagnosis — if pain keeps coming back, see a qualified professional.'
    : 'If anything hurts, stop that exercise. Soreness is normal; sharp pain is not.';
  const summary = `${inp.name} — ${inp.position}, ${inp.ageBand}, ${inp.days} days/week, ${inp.equipment}, limiter: ${limiter}, pain: ${inp.pain}. 6 weeks, deload week 4, peak week 6.` + (inp.addStrength ? ' Includes Strength add-on.' : '') + (inp.addNutrition ? ' Includes Nutrition Tracker.' : '');

  // ---- HTML (light, print-ready; fragment — the page/email wraps it) ----
  let html = `<div class="programme">
<div class="prog-cover">
<p class="prog-brand">VERT LAB</p>
<p class="prog-tagline">B U I L T &nbsp; T O &nbsp; E L E V A T E .</p>
<h1>VERTICAL JUMP SYSTEM</h1>
<p class="prog-sub">6-week strength and plyometric programme for basketball</p>
<p class="prog-prepared">PREPARED FOR</p>
<p class="prog-name">${escapeHtml(inp.name.toUpperCase())}</p>
<p class="prog-meta">${inp.days} sessions a week | 30-50 min | Built from your answers | ${escapeHtml(formatDate(inp.date))}</p>
<p class="prog-meta2">${escapeHtml(inp.position)} · Age ${escapeHtml(inp.ageBand)} · Equipment: ${escapeHtml(inp.equipment)} · Limiter: ${limiter}${inp.pain !== 'No' ? ' · Pain: ' + escapeHtml(inp.pain) : ''}</p>
${inp.goals ? `<p class="prog-meta2">Your goal: ${escapeHtml(inp.goals)}</p>` : ''}
${inp.standingReachCm && inp.jumpReachCm && inp.jumpReachCm > inp.standingReachCm ? `<div class="prog-nums"><div><b data-count="${inp.jumpReachCm - inp.standingReachCm}">0</b><span>cm vertical</span></div><div><b data-count="${inp.jumpReachCm}">0</b><span>cm jump reach</span></div><div><b data-count="${Math.max(0, 305 - inp.jumpReachCm)}">0</b><span>cm to rim</span></div></div>` : ''}
<p class="prog-disclaimer">Training information only, not medical advice. Individual results vary and are not guaranteed.</p>
<p class="prog-footer">VERT LAB | BUILT TO ELEVATE.</p>
</div>
<div class="prog-baseline" id="baselineBox">
<h3>Day 1 baseline vs Week 6 retest</h3>
<p>Same wall, same shoes, same method. Standing reach, then jump reach — your vertical is the difference.</p>
<div class="baseline-grid">
<label>Baseline standing reach (cm)<input type="number" inputmode="numeric" data-baseline="baseStanding" value="${inp.standingReachCm || ''}"></label>
<label>Baseline jump reach (cm)<input type="number" inputmode="numeric" data-baseline="baseJump" value="${inp.jumpReachCm || ''}"></label>
<label>Week 6 standing reach (cm)<input type="number" inputmode="numeric" data-baseline="retestStanding"></label>
<label>Week 6 jump reach (cm)<input type="number" inputmode="numeric" data-baseline="retestJump"></label>
</div>
<p class="baseline-result" id="baselineResult">Fill in Day 1, then come back in Week 6.</p>
</div>
<p><strong>Warm-up (every session):</strong></p><ul>${WARMUP.map(function (s) { return `<li>${escapeHtml(s)}</li>`; }).join('')}</ul>
<p><strong>Landing cues (every jump):</strong> land soft, knees track over toes, hips back, hold the landing for a beat. Never jump through pain.${isYouth ? ' Under-16s: keep loads moderate and technique first — no maximal lifting.' : ''}</p>
<p>${escapeHtml(recoveryNote)}</p>`;
  weeks.forEach(function (wk, wi) {
    html += `<section class="prog-week">
<h2>WEEK ${wk.week} OF 6 | ${escapeHtml(wk.title)}</h2>
<p><strong>This week:</strong> ${escapeHtml(wk.focus)}</p>
${wk.week === 1 ? `<div class="prog-changes"><h3>WHAT WE CHANGED FOR YOU</h3><ul>${wk.changes.map(function (c) { return `<li><strong>${escapeHtml(c.title)}</strong> ${escapeHtml(c.detail)}</li>`; }).join('')}</ul></div>` : ''}`;
    wk.sessions.forEach(function (s) {
      html += `<div class="prog-session" data-week="${wk.week}" data-session="${s.day}">
<h3>Week ${wk.week}, Session ${s.day}: ${escapeHtml(s.title)}</h3>
<table><tr><th>Exercise</th><th>Sets x reps</th><th>Rest</th><th>Contacts</th><th>Coaching focus</th></tr>`;
      s.blocks.forEach(function (b) {
        html += `<tr${b.changed ? ' class="changed"' : ''}><td>${escapeHtml(b.name)}</td><td>${b.sets} x ${escapeHtml(String(b.reps))}</td><td>${escapeHtml(b.rest)}</td><td${b.contacts === '-' ? ' class="contacts-none"' : ''}>${escapeHtml(b.contacts)}</td><td>${escapeHtml(b.cue)}</td></tr>`;
      });
      html += `</table>
<p>Session total: ${s.totalH} H + ${s.totalL} L (H = high-intensity, L = low-intensity) | Highlighted row = changed for you</p>
<div class="prog-stop"><h4>STOP RULES</h4><p>${escapeHtml(s.stopRules)}</p></div>
<div class="session-log-slot" data-week="${wk.week}" data-session="${s.day}"></div>
</div>`;
    });
    html += `<p class="prog-footer">VERT LAB | BUILT TO ELEVATE. Prepared for ${escapeHtml(inp.name)} | Page ${wi + 2}</p></section>`;
  });
  if (inp.addStrength) {
    html += `<section class="prog-week"><h2>STRENGTH ADD-ON</h2><p>${inp.days >= 4 ? 'Your extra strength session is built into every week as Session 4, on top of the strength blocks in your jump sessions.' : 'On a ' + inp.days + '-day week there is no separate extra session — the add-on is the extra set progression on your main strength lift in every strength session.'} The extra set is already included in the printed sets for your main strength lift in Weeks 2, 3 and 5 — add a little load versus the week before if reps stay clean, except deload week 4 where you cut back.</p></section>`;
  }
  if (inp.addNutrition) {
    html += `<section class="prog-week prog-nutrition"><h2>NUTRITION TRACKER</h2>
<p><strong>Protein target:</strong> roughly 1.6–2.2 g per kg of bodyweight per day (70 kg athlete ≈ 110–155 g). No scales? A palm-sized portion of protein at every meal plus a protein snack gets most hoopers there.</p>
<p><strong>Cheap UK session meals:</strong> eggs on toast + a pint of milk after training · tuna pasta with frozen peas · chicken thighs, rice and frozen veg (batch it Sunday) · Greek yoghurt + banana before a session.</p>
<p>Tick each day: protein at every meal · protein target hit · water 6–8 glasses · fruit/veg at every meal · sleep 8+ hours. Five boxes, score out of 5. Ticks save on this device.</p>
<table><tr><th>Day</th><th>Protein every meal</th><th>Protein target</th><th>Water</th><th>Fruit / veg</th><th>Sleep 8h+</th><th>Score /5</th></tr>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return `<tr><td>${d}</td>${['protein', 'target', 'water', 'fruitveg', 'sleep'].map(function (k) { return `<td><input type="checkbox" class="nut-check" data-day="${d}" data-item="${k}" aria-label="${d} ${k}"></td>`; }).join('')}<td class="nut-score" data-day="${d}">0/5</td></tr>`; }).join('')}</table></section>`;
  }
  html += `<p class="prog-disclaimer">Training information only, not medical advice. Share this plan with your doctor or physiotherapist before starting if you have an injury. VERT LAB | BUILT TO ELEVATE. Prepared for ${escapeHtml(inp.name)}</p>
<script type="application/json" id="vertlab-programme-data">${JSON.stringify({ weeks: weeks.map(function (wk) { return { week: wk.week, title: wk.title, focus: wk.focus, sessions: wk.sessions.map(function (s) { return { day: s.day, title: s.title }; }) }; }) }).replace(/</g, '\\u003c')}</script>
</div>`;

  // ---- Plain text (for email) ----
  let text = `VERT LAB — BUILT TO ELEVATE.\nVERTICAL JUMP SYSTEM\n6-week strength and plyometric programme for basketball\n\nPREPARED FOR ${inp.name.toUpperCase()}\n${inp.days} sessions a week | 30-50 min | Built from your answers | ${formatDate(inp.date)}\n\nTraining information only, not medical advice. Individual results vary and are not guaranteed.\n\n${summary}\n\n${recoveryNote}\n\nWARM-UP (every session):\n${WARMUP.map(function (s) { return '- ' + s; }).join('\n')}\n`;
  weeks.forEach(function (wk) {
    text += `\nWEEK ${wk.week} OF 6 | ${wk.title}\nThis week: ${wk.focus}\n` + (wk.week === 1 ? `\nWHAT WE CHANGED FOR YOU\n${wk.changes.map(function (c) { return '- ' + c.title + ' — ' + c.detail; }).join('\n')}\n` : '');
    wk.sessions.forEach(function (s) {
      text += `\n  Week ${wk.week}, Session ${s.day}: ${s.title} (${s.minutes})\n`;
      s.blocks.forEach(function (b) { text += `    - ${b.name}${b.changed ? ' [changed for you]' : ''}: ${b.sets} x ${b.reps}, rest ${b.rest}, contacts ${b.contacts}. ${b.cue}\n`; });
      text += `    Session total: ${s.totalH} H + ${s.totalL} L\n    STOP RULES: ${s.stopRules}\n    ${inp.name.toUpperCase()}'S SESSION LOG — Date: ___ | Box height / load: ___ | Quality (1-5): ___ | Notes: ___\n`;
    });
    text += `\nVERT LAB | BUILT TO ELEVATE. Prepared for ${inp.name} | Page ${wk.week + 1}\n`;
  });
  if (inp.addNutrition) text += '\nNUTRITION TRACKER: protein target 1.6-2.2g/kg/day. Each day tick protein at every meal, protein target hit, water, fruit/veg, sleep 8h+. Score /5 per day. Cheap session meals: eggs on toast + milk; tuna pasta + frozen peas; chicken thighs, rice, frozen veg; Greek yoghurt + banana.\n';
  text += '\nVERT LAB — vertlab.co.uk. Training information only, not medical advice.\n';

  return { title: 'VERT LAB 6-Week Programme', inputs: inp, summary, html, text, weeks, changes, cover };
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

// ---- Free taster: Week 1, Session 1 from the same custom build ----
export function generateTaster(rawInputs) {
  const programme = generateProgramme(rawInputs);
  const inp = programme.inputs;
  const limiter = programme.cover.limiter;
  const session = programme.weeks[0].sessions[0];
  const changes = programme.changes;
  const rows = session.blocks.map(function (b) {
    return `<div style="background:${b.changed ? '#1a2b0d' : '#10140f'};border:1px solid ${b.changed ? '#4d7c0f' : '#263326'};border-radius:16px;padding:16px 18px;margin:10px 0">
<p style="margin:0 0 4px;font-size:17px;font-weight:800;color:#f5f7f2">${escapeHtml(b.name)}${b.changed ? ' <span style="color:#a3e635;font-size:12px;letter-spacing:.08em">CHANGED FOR YOU</span>' : ''}</p>
<p style="margin:0 0 6px;color:#d9f99d;font-weight:700">${b.sets} x ${escapeHtml(String(b.reps))} &middot; Rest ${escapeHtml(b.rest)}${b.contacts !== '-' ? ' &middot; ' + escapeHtml(b.contacts) + ' contacts' : ''}</p>
<p style="margin:0;color:#c9d6c0">${escapeHtml(b.cue)}</p></div>`;
  }).join('');
  const html = `<div style="background:#050705;color:#f5f7f2;border-radius:24px;border:1px solid #263326;padding:30px 22px;font-family:Arial,Helvetica,sans-serif;line-height:1.65;max-width:640px;margin:0 auto">
<p style="color:#a3e635;font-weight:900;letter-spacing:.12em;margin:0">VERT LAB</p>
<p style="color:#a3e635;font-weight:800;letter-spacing:.18em;margin:4px 0 18px">BUILT TO ELEVATE.</p>
<h1 style="margin:0 0 8px;font-size:32px">Your free taster session</h1>
<p style="color:#a7b3a2;margin:0 0 18px">Stop copying generic jump workouts. Get a custom build.</p>
<p style="letter-spacing:.12em;color:#a7b3a2;margin:0">PREPARED FOR</p>
<p style="font-size:30px;font-weight:900;margin:2px 0 10px">${escapeHtml(inp.name.toUpperCase())}</p>
<p style="margin:0 0 4px"><strong>Limiter:</strong> ${escapeHtml(limiter)} · ${escapeHtml(inp.position)} · Age ${escapeHtml(inp.ageBand)}</p>
<p style="margin:0 0 18px"><strong>Equipment:</strong> ${escapeHtml(inp.equipment)} · ${inp.days} days/week${inp.pain !== 'No' ? ' · Pain: ' + escapeHtml(inp.pain) : ''}</p>
<div style="background:#10140f;border:1px solid #365314;border-left:4px solid #a3e635;border-radius:18px;padding:20px;margin:18px 0">
<h2 style="margin:0 0 8px;color:#a3e635">WHAT WE CHANGED FOR YOU</h2>
<ul>${changes.map(function (c) { return `<li><strong>${escapeHtml(c.title)}</strong> — ${escapeHtml(c.detail)}</li>`; }).join('')}</ul>
</div>
<h2>Week 1, Session 1: ${escapeHtml(session.title)}</h2>
<p><strong>Warm-up:</strong> ${WARMUP.map(escapeHtml).join(' · ')}</p>
${rows}
<p>Session total: ${session.totalH} H + ${session.totalL} L contacts.</p>
<div style="background:#10140f;border:1px solid #365314;border-radius:18px;padding:20px;margin:18px 0">
<h3 style="color:#a3e635;margin:0 0 6px">STOP RULES</h3><p style="margin:0">${escapeHtml(session.stopRules)}</p>
</div>
<h2>Your other 5 weeks are ready</h2>
<p>That was one session from your custom build. The full six weeks progress the work, deload in week 4 and peak in week 6.</p>
<p style="font-size:13px;color:#a7b3a2">Training information only, not medical advice. No guaranteed inches. Persistent pain: see a physio.</p>
</div>`;
  const lines = [
    'VERT LAB — BUILT TO ELEVATE.',
    'Your free taster session',
    'Stop copying generic jump workouts. Get a custom build.',
    '',
    'PREPARED FOR ' + inp.name.toUpperCase(),
    'Limiter: ' + limiter + ' | ' + inp.position + ' | Age ' + inp.ageBand,
    'Equipment: ' + inp.equipment + ' | ' + inp.days + ' days/week' + (inp.pain !== 'No' ? ' | Pain: ' + inp.pain : ''),
    '',
    'WHAT WE CHANGED FOR YOU',
    ...changes.map(function (c) { return '- ' + c.title + ' — ' + c.detail; }),
    '',
    'Week 1, Session 1: ' + session.title,
    'Warm-up: ' + WARMUP.join('; '),
    ...session.blocks.map(function (b) { return '- ' + b.name + ': ' + b.sets + ' x ' + b.reps + ', rest ' + b.rest + (b.contacts !== '-' ? ', contacts ' + b.contacts : '') + '. ' + b.cue; }),
    'Session total: ' + session.totalH + ' H + ' + session.totalL + ' L contacts.',
    '',
    'STOP RULES: ' + session.stopRules,
    '',
    'Your other 5 weeks are ready.',
    'Training information only, not medical advice. No guaranteed inches. Persistent pain: see a physio.'
  ];
  return { title: 'VERT LAB Free Taster Session', inputs: inp, limiter, session, changes, html, text: lines.join('\n'), lines };
}

export function foundingBonusHtml(name) {
  return `<div style="background:#050705;color:#f5f7f2;border-radius:24px;border:1px solid #263326;padding:28px 22px;font-family:Arial,Helvetica,sans-serif;line-height:1.65;max-width:640px;margin:20px auto 0">
<p style="color:#a3e635;font-weight:900;letter-spacing:.12em">FOUNDING ATHLETE BONUS</p>
<h2>Starter Guide + one-page warm-up</h2>
<p>Prepared for ${escapeHtml(name)}. Use this before every VERT LAB session.</p>
<h3>Warm-up</h3><ul>${WARMUP.map(function (s) { return `<li>${escapeHtml(s)}</li>`; }).join('')}</ul>
<h3>Starter rules</h3>
<ul><li>Land soft. Knees track over toes. Hold the landing.</li><li>Quality beats volume. Stop the set when jumps get loud or slow.</li><li>Retest the same way, same surface, same shoes.</li><li>Sleep, protein and consistency drive progress. No guaranteed inches.</li><li>Persistent pain: see a physio.</li></ul>
</div>`;
}
