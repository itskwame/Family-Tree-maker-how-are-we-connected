// Auth may append its own fragment to a redirect that already carries an invite.
// Save only a well-formed invitation; leave identity verification to Supabase.
export function restoreInvitationCallback(location, history, storage) {
  const match = /^#(invite|family)=([a-f0-9]{64})#(.+)$/.exec(location.hash);
  if (!match) return false;
  const auth = new URLSearchParams(match[3]);
  if (!(auth.has('access_token') && auth.has('refresh_token')) && !auth.has('error')) return false;
  storage.setItem(match[1] === 'invite' ? 'phase6-invitation' : 'familyconnect-group-invitation', match[2]);
  history.replaceState(history.state, '', location.pathname + location.search + '#' + match[3]);
  return true;
}
