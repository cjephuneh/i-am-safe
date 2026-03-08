/**
 * M-Pesa callback proxy: receives Daraja POST (no auth), forwards to Supabase with anon key.
 * Deploy to Vercel (no Docker). Set env: SUPABASE_URL, SUPABASE_ANON_KEY.
 * Then set MPESA_CALLBACK_URL in Supabase to: https://YOUR_VERCEL_APP.vercel.app/api/mpesa-callback
 */

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'content-type');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY');
    return res.status(500).json({ error: 'Proxy misconfigured' });
  }

  const callbackUrl = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/mpesa-callback`;
  try {
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const response = await fetch(callbackUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${anonKey}`,
      },
      body,
    });
    const text = await response.text();
    res.status(response.status).setHeader('Content-Type', response.headers.get('content-type') || 'application/json').send(text);
  } catch (err) {
    console.error('Proxy forward error:', err);
    res.status(502).json({ error: 'Failed to forward callback' });
  }
};
