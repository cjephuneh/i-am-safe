curl -X POST "https://uixdgeszjjzpbxkjrwwg.supabase.co/functions/v1/mpesa-callback" \
  -H "Content-Type: application/json" \
  -d '{"Body":{"stkCallback":{"ResultCode":0,"ResultDesc":"Test"}}}'