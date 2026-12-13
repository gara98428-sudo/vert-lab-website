import { getOffer } from '../lib/offer.js';

export async function onRequestGet(context) {
  const offer = await getOffer(context.env);
  return Response.json(offer, { headers: { 'Cache-Control': 'no-store' } });
}
