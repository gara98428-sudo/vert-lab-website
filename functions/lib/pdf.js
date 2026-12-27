// Minimal dependency-free PDF generator for the free taster attachment.
// Dark lime cover page, then readable session pages. Text is wrapped and
// paginated; content streams are uncompressed for reliability in Workers.
function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, function (c) { return c === '—' || c === '–' ? '-' : c === '×' ? 'x' : c === '•' ? '\\225' : ''; });
}
function wrap(line, width) {
  const words = String(line).split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const out = [];
  let cur = '';
  words.forEach(function (w) {
    if ((cur + ' ' + w).trim().length > width) { out.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  });
  if (cur) out.push(cur);
  return out;
}
function text(x, y, size, value, rgb) {
  return `BT /F1 ${size} Tf ${rgb} rg ${x} ${y} Td (${esc(value)}) Tj ET\n`;
}
export function tasterPdfBase64(taster) {
  const inp = taster.inputs;
  const cover = [
    '0.02 0.03 0.02 rg 0 0 595 842 re f\n',
    '0.64 0.90 0.21 RG 3 w 48 300 m 200 470 395 470 547 300 c S\n',
    '0.85 0.98 0.62 rg 292 432 12 12 re f\n',
    text(48, 748, 28, 'VERT LAB', '0.64 0.90 0.21'),
    text(48, 718, 13, 'BUILT TO ELEVATE.', '0.64 0.90 0.21'),
    text(48, 650, 38, 'Your free taster session', '0.95 0.96 0.94'),
    text(48, 616, 15, 'Stop copying generic jump workouts.', '0.71 0.77 0.69'),
    text(48, 592, 15, 'Get a custom build.', '0.71 0.77 0.69'),
    text(48, 510, 12, 'PREPARED FOR', '0.71 0.77 0.69'),
    text(48, 472, inp.name.length > 16 ? 22 : inp.name.length > 11 ? 27 : 32, inp.name.toUpperCase(), '0.95 0.96 0.94'),
    text(48, 428, 14, 'Limiter: ' + taster.limiter, '0.95 0.96 0.94'),
    text(48, 402, 14, inp.position + ' | Age ' + inp.ageBand + ' | ' + inp.equipment, '0.95 0.96 0.94'),
    text(48, 120, 11, 'Your other 5 weeks are ready at vertlab.co.uk/build', '0.64 0.90 0.21'),
    text(48, 92, 10, 'Training information only, not medical advice. No guaranteed inches.', '0.71 0.77 0.69'),
  ].join('');
  const bodyLines = [];
  taster.lines.slice(8).forEach(function (line) { wrap(line, 92).forEach(function (l) { bodyLines.push(l); }); });
  const pages = [cover];
  for (let i = 0; i < bodyLines.length; i += 42) {
    let y = 790;
    let stream = '1 1 1 rg 0 0 595 842 re f\n' + text(48, y, 18, 'VERT LAB — Free taster', '0.04 0.06 0.04');
    y -= 34;
    bodyLines.slice(i, i + 42).forEach(function (line) {
      const heading = /^[A-Z][A-Z ]{4,}$/.test(line) || line.indexOf('Week 1') === 0;
      stream += text(48, y, heading ? 13 : 10.5, line, heading ? '0.40 0.64 0.04' : '0.07 0.07 0.07');
      y -= heading ? 20 : 16;
    });
    stream += text(48, 42, 9, 'VERT LAB - BUILT TO ELEVATE.  Page ' + (pages.length + 1), '0.45 0.50 0.44');
    pages.push(stream);
  }
  const objects = [];
  const add = function (body) { objects.push(body); return objects.length; };
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const pageIds = [];
  const contentIds = pages.map(function (stream) {
    return add('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream');
  });
  const pagesIdPlaceholder = objects.length + pages.length + 1;
  pages.forEach(function (_, i) {
    pageIds.push(add(`<< /Type /Page /Parent ${pagesIdPlaceholder} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`));
  });
  const pagesId = add(`<< /Type /Pages /Kids [${pageIds.map(function (id) { return id + ' 0 R'; }).join(' ')}] /Count ${pageIds.length} >>`);
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach(function (body, i) {
    offsets.push(pdf.length);
    pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
  });
  const xref = pdf.length;
  pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return btoa(pdf);
}

// ---- Full programme PDF v2: dark cover + numbers, changes, week pages ----
function buildPdf(pages) {
  const objects = [];
  const add = function (body) { objects.push(body); return objects.length; };
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const contentIds = pages.map(function (stream) { return add('<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream'); });
  const pagesIdPlaceholder = objects.length + pages.length + 1;
  const pageIds = pages.map(function (_, i) {
    return add(`<< /Type /Page /Parent ${pagesIdPlaceholder} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`);
  });
  const pagesId = add(`<< /Type /Pages /Kids [${pageIds.map(function (id) { return id + ' 0 R'; }).join(' ')}] /Count ${pageIds.length} >>`);
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach(function (body, i) { offsets.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n'; });
  const xref = pdf.length;
  pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return btoa(pdf);
}
const INK = '0.07 0.07 0.07', GREEN = '0.40 0.64 0.04', GREY = '0.45 0.50 0.44', LIME = '0.64 0.90 0.21', PAPER = '0.95 0.96 0.94', MIST = '0.71 0.77 0.69';
// Items: {h: heading} or {t: text}. Wrapped to visual lines first, then
// paginated so text never runs into the footer or off the page.
function lightPages(title, items, startPageNo) {
  const visual = [];
  items.forEach(function (l) {
    if (l.h) wrap(l.h, 62).forEach(function (w, k) { visual.push({ t: w, size: 13, color: GREEN, dy: k === 0 ? 21 : 16 }); });
    else { const indent = /^\s+/.test(l.t) ? '      ' : ''; wrap(l.t, indent ? 78 : 84).forEach(function (w) { visual.push({ t: indent + w, size: 10, color: INK, dy: 12.8 }); }); }
  });
  const pages = [];
  let y = 0, stream = '';
  function newPage() {
    y = 790;
    stream = '1 1 1 rg 0 0 595 842 re f\n' + text(48, y, 19, title, INK);
    y -= 16;
    stream += '0.64 0.90 0.21 rg 48 ' + y + ' 90 4 re f\n';
    y -= 14;
  }
  newPage();
  visual.forEach(function (v) {
    if (y - v.dy < 56) { pages.push(stream); newPage(); }
    y -= v.dy;
    stream += text(48, y, v.size, v.t, v.color);
  });
  pages.push(stream);
  return pages.map(function (st, k) {
    return st + text(48, 42, 9, 'VERT LAB - BUILT TO ELEVATE.  Page ' + (startPageNo + k), GREY);
  });
}
export function programmePdfBase64(programme) {
  const inp = programme.inputs, cover = programme.cover;
  const vert = inp.standingReachCm && inp.jumpReachCm ? inp.jumpReachCm - inp.standingReachCm : null;
  const gap = inp.jumpReachCm ? Math.max(0, 305 - inp.jumpReachCm) : null;
  let c = '0.02 0.03 0.02 rg 0 0 595 842 re f\n'
    + '0.64 0.90 0.21 RG 3 w 48 250 m 200 430 395 430 547 250 c S\n'
    + text(48, 760, 28, 'VERT LAB', LIME) + text(48, 732, 12, 'BUILT TO ELEVATE.', LIME)
    + text(48, 660, 13, 'PREPARED FOR', MIST) + text(48, 622, inp.name.length > 16 ? 24 : inp.name.length > 11 ? 30 : 36, inp.name.toUpperCase(), PAPER)
    + text(48, 588, 15, cover.position + '  |  ' + cover.limiter + ' limiter' + (inp.goal ? '  |  Goal: ' + inp.goal : ''), PAPER)
    + text(48, 562, 13, cover.days + ' sessions a week  |  30-50 min  |  ' + cover.date, MIST);
  if (vert !== null) {
    c += text(48, 500, 44, String(vert), LIME) + text(48, 472, 11, 'CM VERTICAL', MIST)
      + text(210, 500, 44, String(inp.jumpReachCm), PAPER) + text(210, 472, 11, 'CM JUMP REACH', MIST)
      + text(390, 500, 44, String(gap), LIME) + text(390, 472, 11, 'CM TO RIM', MIST);
  }
  c += text(48, 120, 11, 'Interactive version + session log: use the private link in your email.', LIME)
    + text(48, 92, 10, 'Training information only, not medical advice. No guaranteed inches.', MIST);
  const pages = [c];
  pages.push(...lightPages('What we changed for you', [
    ...programme.changes.flatMap(function (ch) { return [{ h: ch.title }, { t: ch.detail }]; }),
    { h: 'Before every session - warm-up' },
    { t: '5 min easy movement (jog / skip / bike). Leg swings 10 each way, hip circles 10 each way. Bodyweight squats x 10, lunges x 6 each leg. 3 easy sub-max jumps, landing soft.' },
    { h: 'Starter rules' },
    { t: 'Land soft, knees track over toes, hold the landing. Quality beats volume - stop the set when jumps get loud or slow. Retest the same way, same surface, same shoes. Sleep, protein and consistency drive progress. Persistent pain: see a physio.' },
  ], 2));
  programme.weeks.forEach(function (wk) {
    const lines = [{ t: wk.focus }];
    wk.sessions.forEach(function (s) {
      lines.push({ h: 'Session ' + s.day + ': ' + s.title + '  (' + s.minutes + ')' });
      s.blocks.forEach(function (b) {
        lines.push({ t: '• ' + b.name + '  -  ' + b.sets + ' x ' + b.reps + '  |  rest ' + b.rest + (b.contacts !== '-' ? '  |  ' + b.contacts + ' contacts' : '') + (b.changed ? '  [changed for you]' : '') });
        lines.push({ t: '      ' + b.cue });
      });
      if (s.day === 1) lines.push({ t: 'Stop rules: ' + s.stopRules + ' Strength sessions: end the set if form breaks.' });
    });
    pages.push(...lightPages('Week ' + wk.week + ' of 6 - ' + wk.title, lines, pages.length + 1));
  });
  if (inp.addStrength) {
    pages.push(...lightPages('Strength add-on', [
      { t: inp.days >= 4 ? 'Your extra strength session is built into every week as Session 4, on top of the strength blocks in your jump sessions.' : 'On a ' + inp.days + '-day week there is no separate extra session - the add-on is the extra set progression on your main strength lift in every strength session.' },
      { h: 'How to progress it' },
      { t: 'The extra set is already included in the printed sets for your main strength lift in Weeks 2, 3 and 5. Add a little load versus the week before if reps stay clean, except deload week 4 where you cut back. Keep 2 reps in the tank and stop the set if form breaks.' },
    ], pages.length + 1));
  }
  if (inp.addNutrition) {
    pages.push(...lightPages('Nutrition Tracker', [
      { t: 'Protein target: roughly 1.6-2.2g per kg of bodyweight per day (70kg athlete = about 110-155g). No scales? A palm-sized portion of protein at every meal plus a protein snack.' },
      { h: 'Cheap UK session meals' },
      { t: 'Eggs on toast + a pint of milk after training. Tuna pasta with frozen peas. Chicken thighs, rice and frozen veg. Greek yoghurt + banana before a session.' },
      { t: 'Each day, tick off: protein at every meal, protein target hit, water (6-8 glasses), fruit/veg at every meal, sleep 8+ hours. Five boxes, score out of 5.' },
      { h: 'Daily score' },
      { t: 'Look for the pattern across the week. Consistency beats perfection.' },
      ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return { t: d + ':  Protein [ ]  Target [ ]  Water [ ]  Fruit/veg [ ]  Sleep [ ]  Score /5: ___' }; }),
    ], pages.length + 1));
  }
  return buildPdf(pages);
}
