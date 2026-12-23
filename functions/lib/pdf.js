// Minimal dependency-free PDF generator for the free taster attachment.
// Dark lime cover page, then readable session pages. Text is wrapped and
// paginated; content streams are uncompressed for reliability in Workers.
function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, function (c) { return c === '—' || c === '–' ? '-' : c === '×' ? 'x' : ''; });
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
    text(48, 472, 32, inp.name.toUpperCase(), '0.95 0.96 0.94'),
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
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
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
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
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
function lightPage(title, lines, pageNo) {
  let y = 790, s = '1 1 1 rg 0 0 595 842 re f\n' + text(48, y, 19, title, INK); y -= 16;
  s += '0.64 0.90 0.21 rg 48 ' + y + ' 90 4 re f\n'; y -= 30;
  lines.forEach(function (l) {
    if (l.h) { y -= 8; s += text(48, y, 13, l.h, GREEN); y -= 20; }
    else wrap(l.t, 88).forEach(function (w) { s += text(48, y, 10.5, w, INK); y -= 16; });
  });
  s += text(48, 42, 9, 'VERT LAB - BUILT TO ELEVATE.  Page ' + pageNo, GREY);
  return s;
}
export function programmePdfBase64(programme) {
  const inp = programme.inputs, cover = programme.cover;
  const vert = inp.standingReachCm && inp.jumpReachCm ? inp.jumpReachCm - inp.standingReachCm : null;
  const gap = inp.jumpReachCm ? Math.max(0, 305 - inp.jumpReachCm) : null;
  let c = '0.02 0.03 0.02 rg 0 0 595 842 re f\n'
    + '0.64 0.90 0.21 RG 3 w 48 250 m 200 430 395 430 547 250 c S\n'
    + text(48, 760, 28, 'VERT LAB', LIME) + text(48, 732, 12, 'BUILT TO ELEVATE.', LIME)
    + text(48, 660, 13, 'PREPARED FOR', MIST) + text(48, 622, 36, inp.name.toUpperCase(), PAPER)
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
  pages.push(lightPage('What we changed for you',
    programme.changes.flatMap(function (ch) { return [{ h: ch.title }, { t: ch.detail }]; }), 2));
  programme.weeks.forEach(function (wk) {
    const lines = [{ t: wk.focus }];
    wk.sessions.forEach(function (s) {
      lines.push({ h: 'Session ' + s.day + ': ' + s.title + '  (' + s.minutes + ')' });
      s.blocks.forEach(function (b) { lines.push({ t: b.name + '  -  ' + b.sets + ' x ' + b.reps + '  |  rest ' + b.rest + (b.contacts !== '-' ? '  |  ' + b.contacts + ' contacts' : '') }); lines.push({ t: '    ' + b.cue }); });
      lines.push({ t: 'Stop rules: ' + s.stopRules });
    });
    // split long weeks across pages at ~44 lines
    for (let i = 0; i < lines.length; i += 40) {
      pages.push(lightPage('Week ' + wk.week + ' of 6 - ' + wk.title, lines.slice(i, i + 40), pages.length + 1));
    }
  });
  return buildPdf(pages);
}
