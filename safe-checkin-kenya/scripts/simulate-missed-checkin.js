// Simple script to reason about missed check-ins over 2 days.
// This does NOT send SMS; it just prints when an alert should trigger.

const HOURS = 60 * 60 * 1000;

function shouldAlertAfterMissedCheckins(lastCheckInIso, frequencyHours, missedCount, threshold = 2) {
  if (!lastCheckInIso) return false;
  const last = new Date(lastCheckInIso);
  const now = new Date();
  const diffHours = (now.getTime() - last.getTime()) / HOURS;
  const cyclesMissed = Math.floor(diffHours / frequencyHours);
  return cyclesMissed >= threshold || missedCount >= threshold;
}

function main() {
  const frequencyHours = 24;
  const twoDaysAgo = new Date(Date.now() - 48 * HOURS).toISOString();

  const shouldAlert = shouldAlertAfterMissedCheckins(twoDaysAgo, frequencyHours, 2);

  console.log('Last check-in at:', twoDaysAgo);
  console.log('Frequency (hours):', frequencyHours);
  console.log('Missed count:', 2);
  console.log('Should send \"Still alive?\" SMS to contacts:', shouldAlert);
}

main();

