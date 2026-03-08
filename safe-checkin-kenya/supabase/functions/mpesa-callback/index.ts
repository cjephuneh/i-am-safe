// M-Pesa Daraja callback — Safaricom POSTs STK result here.
// IMPORTANT: This URL is called by Daraja WITHOUT an Authorization header. You must disable JWT
// verification or the gateway returns 401 before this code runs:
//   • Dashboard: Edge Functions → mpesa-callback → turn OFF "Enforce JWT verification"
//   • Or deploy with: supabase functions deploy mpesa-callback --no-verify-jwt
// Also set MPESA_CALLBACK_URL in mpesa-stk secrets; whitelist this URL with Safaricom for production.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
};

// Response body Safaricom expects (acknowledge receipt)
const SUCCESS_BODY = JSON.stringify({
  ResultCode: 0,
  ResultDesc: 'The service request is processed successfully.',
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // Respond 200 immediately so Daraja does not retry; then parse/log in background
  if (req.method === 'POST') {
    req.text()
      .then((text) => {
        if (!text) return;
        try {
          const body = JSON.parse(text);
          const stk = body?.Body?.stkCallback;
          const resultCode = stk?.ResultCode;
          const resultDesc = stk?.ResultDesc ?? '';
          console.log('M-Pesa callback:', resultCode, resultDesc, stk ? 'has metadata' : '');
          if (resultCode === 0 && stk?.CallbackMetadata?.Item) {
            const items = stk.CallbackMetadata.Item;
            const get = (name: string) => items.find((i: { Name: string }) => i.Name === name)?.Value;
            console.log('Payment success:', { Amount: get('Amount'), MpesaReceiptNumber: get('MpesaReceiptNumber'), PhoneNumber: get('PhoneNumber') });
          }
        } catch (e) {
          console.error('M-Pesa callback parse error:', e);
        }
      })
      .catch(() => {});
  }

  return new Response(SUCCESS_BODY, { status: 200, headers: CORS_HEADERS });
});
