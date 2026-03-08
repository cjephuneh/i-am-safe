// M-Pesa Daraja STK Push (live)
// Deploy: supabase functions deploy mpesa-stk --no-verify-jwt  (avoids "Invalid JWT" if anon key is not a JWT)
// Set secrets: MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const DARAJA_OAUTH_URL = 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
const DARAJA_STK_URL = 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest';

function getTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  return `${y}${m}${d}${h}${min}${s}`;
}

async function getAccessToken(): Promise<string> {
  const consumerKey = Deno.env.get('MPESA_CONSUMER_KEY');
  const consumerSecret = Deno.env.get('MPESA_CONSUMER_SECRET');
  if (!consumerKey || !consumerSecret) {
    throw new Error('MPESA_CONSUMER_KEY or MPESA_CONSUMER_SECRET not set');
  }
  const auth = btoa(`${consumerKey}:${consumerSecret}`);
  const res = await fetch(DARAJA_OAUTH_URL, {
    method: 'GET',
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Daraja OAuth failed: ${res.status} ${t}`);
  }
  const data = await res.json();
  if (!data.access_token) throw new Error('No access_token in Daraja response');
  return data.access_token;
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return '254' + digits.slice(1);
  if (digits.length === 9) return '254' + digits;
  return digits;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, content-type' } });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const body = await req.json();
    const phone = body?.phone;
    const amount = Number(body?.amount) || 100;
    const accountRef = (body?.account_reference && String(body.account_reference).trim()) || 'StillAlive Premium';
    const txnDesc = body?.account_reference === 'Coffee' ? 'Buy me a coffee' : 'Premium subscription';
    if (!phone || typeof phone !== 'string') {
      return new Response(JSON.stringify({ error: 'phone required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const shortcode = Deno.env.get('MPESA_SHORTCODE');
    const passkey = Deno.env.get('MPESA_PASSKEY');
    if (!shortcode || !passkey) {
      throw new Error('MPESA_SHORTCODE or MPESA_PASSKEY not set');
    }

    const accessToken = await getAccessToken();
    const timestamp = getTimestamp();
    const password = btoa(`${shortcode}${passkey}${timestamp}`);
    const party = normalizePhone(phone);

    // Daraja must POST to this URL from the internet. For production, set MPESA_CALLBACK_URL in
    // Supabase secrets (Dashboard → Project Settings → Edge Functions → Secrets) to your exact URL
    // and ensure this URL is whitelisted with Safaricom (go-live / callback URL registration).
    let callbackUrl = Deno.env.get('MPESA_CALLBACK_URL');
    if (!callbackUrl || !callbackUrl.startsWith('https://')) {
      const base = Deno.env.get('SUPABASE_URL') || new URL(req.url).origin;
      callbackUrl = `${base.replace(/\/$/, '')}/functions/v1/mpesa-callback`;
    }
    console.log('Callback URL sent to Daraja:', callbackUrl);
    const stkBody = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(amount),
      PartyA: party,
      PartyB: shortcode,
      PhoneNumber: party,
      CallBackURL: callbackUrl,
      AccountReference: accountRef,
      TransactionDesc: txnDesc,
    };

    const stkRes = await fetch(DARAJA_STK_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(stkBody),
    });

    const stkData = await stkRes.json();
    if (!stkRes.ok) {
      return new Response(JSON.stringify({ error: 'STK request failed', details: stkData }), { status: 502, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }

    const checkId = stkData?.CheckoutRequestID || stkData?.MerchantRequestID;
    return new Response(
      JSON.stringify({ success: true, message: 'STK push sent', CheckoutRequestID: checkId }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: 'mpesa_stk_failed', message }),
      { status: 500, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  }
});
