const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** When an invite sent now expires: in 7 days. */
export function inviteExpiry() {
  return new Date(Date.now() + INVITE_TTL_MS);
}
