// Runs daily (via pg_cron): finds users who have missed 2 check-ins and triggers
// send-missed-checkin-alerts for each. Uses service role to read profiles + contacts.
// SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY are auto-injected by Supabase.
// Deploy: supabase functions deploy run-missed-checkin-alerts --no-verify-jwt

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');

const ALERT_FUNCTION_PATH = '/functions/v1/send-missed-checkin-alerts';

/** Two check-in windows (e.g. 2 days at 24h frequency). */
const MISSED_THRESHOLD_HOURS = 2;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' },
    });
  }
  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!SERVICE_ROLE_KEY) {
    return new Response(
      JSON.stringify({ error: 'Missing SUPABASE_SERVICE_ROLE_KEY' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  try {
    const now = new Date();
    const cutoff = new Date(now.getTime() - MISSED_THRESHOLD_HOURS * 24 * 60 * 60 * 1000);
    const cutoffIso = cutoff.toISOString();

    // Users who: have a last_check_in older than 2 days (2 * 24h), and we haven't already
    // sent an alert for this missed period (last_missed_checkin_alert_sent_at is null or before last_check_in).
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, last_check_in, check_in_frequency_hours, last_missed_checkin_alert_sent_at')
      .not('last_check_in', 'is', null);

    if (profilesError) {
      console.error(profilesError);
      return new Response(
        JSON.stringify({ error: 'profiles_query_failed', message: profilesError.message }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const usersToAlert: typeof profiles = [];
    for (const p of profiles || []) {
      const lastCheckIn = p.last_check_in ? new Date(p.last_check_in) : null;
      if (!lastCheckIn || isNaN(lastCheckIn.getTime())) continue;
      const freqHours = Math.max(1, Number(p.check_in_frequency_hours) || 24);
      const thresholdMs = MISSED_THRESHOLD_HOURS * freqHours * 60 * 60 * 1000;
      if (now.getTime() - lastCheckIn.getTime() < thresholdMs) continue;
      const lastAlert = p.last_missed_checkin_alert_sent_at ? new Date(p.last_missed_checkin_alert_sent_at) : null;
      if (lastAlert && lastAlert.getTime() >= lastCheckIn.getTime()) continue;
      usersToAlert.push(p);
    }

    const results: { userId: string; userDisplayName: string; sent: number; total: number; error?: string }[] = [];
    const alertUrl = `${SUPABASE_URL}${ALERT_FUNCTION_PATH}`;
    const authHeader = ANON_KEY ? { Authorization: `Bearer ${ANON_KEY}` } : {};

    for (const user of usersToAlert) {
      const { data: contacts, error: contactsError } = await supabase
        .from('emergency_contacts')
        .select('name, phone')
        .eq('user_id', user.id)
        .order('contact_order', { ascending: true });

      if (contactsError || !contacts?.length) {
        results.push({
          userId: user.id,
          userDisplayName: user.full_name || user.phone || 'Someone',
          sent: 0,
          total: 0,
          error: contactsError?.message || 'No contacts',
        });
        continue;
      }

      const body = {
        userDisplayName: user.full_name || user.phone || 'Someone you care about',
        contacts: contacts.map((c: { name?: string; phone: string }) => ({ name: c.name, phone: c.phone })),
      };
      const res = await fetch(alertUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader },
        body: JSON.stringify(body),
      });
      const resultData = (await res.json().catch(() => ({}))) as { sent?: number; total?: number; error?: string };
      const sent = resultData.sent ?? 0;
      const total = resultData.total ?? contacts.length;

      if (res.ok && sent > 0) {
        await supabase
          .from('profiles')
          .update({ last_missed_checkin_alert_sent_at: new Date().toISOString() })
          .eq('id', user.id);
      }

      results.push({
        userId: user.id,
        userDisplayName: body.userDisplayName,
        sent,
        total,
        error: res.ok ? undefined : (resultData.error || resultData.message || `HTTP ${res.status}`),
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        checked: profiles?.length ?? 0,
        usersAlerted: usersToAlert.length,
        results,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: 'run_failed', message: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
