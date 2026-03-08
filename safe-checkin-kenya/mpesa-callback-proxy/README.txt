OPTION 3: M-Pesa callback proxy (no Dashboard toggle, no Docker)
================================================================

Daraja calls this proxy (no auth). The proxy adds your Supabase anon key and forwards the request to your Supabase mpesa-callback function (which then returns 200 to Daraja).

Step 1 — Deploy to Vercel (free)
--------------------------------
1. Sign up / log in at https://vercel.com
2. Install Vercel CLI: npm i -g vercel
3. In terminal:
   cd mpesa-callback-proxy
   vercel
   (follow prompts; link to a new or existing project)

Step 2 — Set environment variables in Vercel
---------------------------------------------
In Vercel Dashboard → your project → Settings → Environment Variables, add:

  SUPABASE_URL     = https://uixdgeszjjzpbxkjrwwg.supabase.co
  SUPABASE_ANON_KEY = your Supabase anon key (long eyJ... from Dashboard → Settings → API)

Redeploy after adding (Deployments → ... → Redeploy).

Step 3 — Get your proxy URL
---------------------------
After deploy, your URL is like:
  https://your-project-name.vercel.app/api/mpesa-callback

Step 4 — Point M-Pesa to the proxy
----------------------------------
In Supabase Dashboard → Project Settings → Edge Functions → Secrets, set:

  MPESA_CALLBACK_URL = https://your-project-name.vercel.app/api/mpesa-callback

(Use the exact URL from Step 3.)

For production (live Daraja): give this proxy URL to Safaricom for callback whitelisting instead of the Supabase URL.

Step 5 — Test
-------------
  curl -X POST "https://your-project-name.vercel.app/api/mpesa-callback" \
    -H "Content-Type: application/json" \
    -d '{"Body":{"stkCallback":{"ResultCode":0,"ResultDesc":"Test"}}}'

You should get HTTP 200 and a JSON body with ResultCode: 0.
