// Sends "not alive" SMS to emergency contacts when a user has missed 2 check-ins.
// Invoke with POST body: { userDisplayName: string, contacts: { name?: string, phone: string }[] }
// Set secrets: VONAGE_API_KEY, VONAGE_API_SECRET
// Deploy: supabase functions deploy send-missed-checkin-alerts --no-verify-jwt

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const APP_DOWNLOAD_LINK = 'https://play.google.com/store/apps/details?id=com.safecheckinkenya.app';

function getNotAliveSmsText(contactName: string, userDisplayName: string): string {
  const who = (contactName || '').trim() || 'there';
  const name = (userDisplayName || 'Someone you care about').trim();
  return (
    `Hello ${who}, urgent — you need to check on ${name} right now. They may need you. ` +
    `They haven't checked in to the Still Alive? app and we can't reach them. Please reach out. ` +
    `You can use the app too — download here: ${APP_DOWNLOAD_LINK}`
  );
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return '254' + digits.slice(1);
  if (digits.length === 9) return '254' + digits;
  return digits;
}

async function sendVonageSms(to: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const apiKey = Deno.env.get('VONAGE_API_KEY');
  const apiSecret = Deno.env.get('VONAGE_API_SECRET');
  if (!apiKey || !apiSecret) return { ok: false, error: 'Missing Vonage credentials' };

  const toNum = normalizePhone(to);
  const formBody = new URLSearchParams({
    api_key: apiKey,
    api_secret: apiSecret,
    to: toNum,
    from: 'StillAlive',
    text,
  }).toString();

  const res = await fetch('https://rest.nexmo.com/sms/json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
    body: formBody,
  });
  const data = await res.json();
  if (data.messages?.[0]?.status === '0') return { ok: true };
  return { ok: false, error: data.messages?.[0]?.['error-text'] || 'Send failed' };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' } });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const body = await req.json();
    const userDisplayName = body?.userDisplayName ?? body?.user_name ?? 'Someone you care about';
    const contacts = Array.isArray(body?.contacts) ? body.contacts : [];
    if (contacts.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0, message: 'No contacts to notify' }), { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }

    let sent = 0;
    const errors: string[] = [];
    for (const c of contacts) {
      const phone = c?.phone || c?.PhoneNumber;
      if (!phone) continue;
      const contactName = c?.name || c?.Name || '';
      const text = getNotAliveSmsText(contactName, userDisplayName);
      const result = await sendVonageSms(phone, text);
      if (result.ok) sent++;
      else errors.push(`${phone}: ${result.error}`);
    }

    return new Response(
      JSON.stringify({ success: true, sent, total: contacts.length, errors: errors.length ? errors : undefined }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: 'send_failed', message: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  }
});
