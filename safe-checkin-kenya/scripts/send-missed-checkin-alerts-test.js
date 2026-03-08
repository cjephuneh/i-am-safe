/**
 * Test script: fetches your emergency contacts from Supabase and triggers the
 * "not alive" SMS to each via the send-missed-checkin-alerts Edge Function.
 *
 * Usage (from project root):
 *   node scripts/send-missed-checkin-alerts-test.js
 *
 * Optional env override:
 *   USER_ID=your-uuid node scripts/send-missed-checkin-alerts-test.js
 *
 * Requires: .env with SUPABASE_URL, SUPABASE_ANON_KEY.
 * Edge Function must be deployed and have VONAGE_API_KEY, VONAGE_API_SECRET set.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://uixdgeszjjzpbxkjrwwg.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const PLACEHOLDER_USER_ID = process.env.USER_ID || 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

async function main() {
  if (!SUPABASE_ANON_KEY) {
    console.error('Missing SUPABASE_ANON_KEY in .env');
    process.exit(1);
  }

  console.log('Fetching profile and emergency contacts from Supabase...');
  const profileRes = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${PLACEHOLDER_USER_ID}&select=full_name,phone`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  if (!profileRes.ok) {
    console.error('Profile fetch failed:', profileRes.status, await profileRes.text());
    process.exit(1);
  }
  const profiles = await profileRes.json();
  const profile = profiles?.[0];
  const userDisplayName = profile?.full_name || profile?.phone || 'Someone you care about';

  const contactsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/emergency_contacts?user_id=eq.${PLACEHOLDER_USER_ID}&select=name,phone&order=contact_order.asc`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  if (!contactsRes.ok) {
    console.error('Contacts fetch failed:', contactsRes.status, await contactsRes.text());
    process.exit(1);
  }
  const contacts = await contactsRes.json();
  if (!contacts?.length) {
    console.error('No emergency contacts found for user', PLACEHOLDER_USER_ID);
    process.exit(1);
  }

  console.log('User display name:', userDisplayName);
  console.log('Contacts to notify:', contacts.length);
  contacts.forEach((c, i) => console.log(`  ${i + 1}. ${c.name} ${c.phone}`));

  const functionUrl = `${SUPABASE_URL}/functions/v1/send-missed-checkin-alerts`;
  console.log('\nCalling Edge Function:', functionUrl);
  const body = {
    userDisplayName,
    contacts: contacts.map((c) => ({ name: c.name, phone: c.phone })),
  };
  const fnRes = await fetch(functionUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const result = await fnRes.json().catch(() => ({}));

  if (!fnRes.ok) {
    console.error('Edge Function error:', fnRes.status, result);
    process.exit(1);
  }
  console.log('\nResult:', result);
  if (result.sent !== undefined) {
    console.log(`SMS sent to ${result.sent} of ${result.total} contacts.`);
    if (result.errors?.length) console.log('Errors:', result.errors);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
