import { generateTaster, decodeInputs } from '../lib/programme.js';

export async function onRequestGet(context) {
  const data = new URL(context.request.url).searchParams.get('data') || '';
  const inputs = decodeInputs(data);
  if (!inputs) return Response.json({ ok: false, error: 'Taster link could not be read.' }, { status: 400 });
  const taster = generateTaster(inputs);
  return Response.json({ ok: true, html: taster.html, limiter: taster.limiter, name: inputs.name }, {
    headers: { 'Cache-Control': 'private, max-age=0' },
  });
}
