// After First Day, offer a guest the existing sign-in so the home and Bones stay with an account.
// Dismissible. Never blocks play. Does not create an account system and never sees a key or a seed phrase.

export function shouldNudge(s, signedIn) {
  const f = s?.firstDay;
  if (!f || f.v !== 1 || !f.done || f.skipped) return false;
  if (s.accountNudge?.dismissed) return false;
  if (signedIn) return false;
  return true;
}

export function dismissNudge(s) {
  if (!s) return null;
  s.accountNudge = { v: 1, dismissed: true };
  return s.accountNudge;
}
