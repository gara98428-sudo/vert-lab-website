// GET /api/programme?data=... — regenerate programme HTML server-side
// from the base64url-encoded inputs (same encoding the webhook email uses).
// No database: the link itself carries the inputs, and the generator is
// deterministic, so the programme is identical to the emailed one.
import { generateProgramme, decodeInputs } from '../lib/programme.js';

export async function onRequestGet(context) {
  const data = new URL(context.request.url).searchParams.get('data') || '';
  const inputs = decodeInputs(data);
  if (!inputs) {
    return new Response('<h1>Programme not found</h1><p>This programme link could not be read.</p>', { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  const programme = generateProgramme(inputs);
  return new Response(programme.html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, max-age=0' } });
}
