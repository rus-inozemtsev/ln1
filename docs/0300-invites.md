# Invites

Schema: [invite.ts](../apps/api/src/db/schema/invite.ts).

- Any member invites from the organization settings, Members section.
- Typing 2+ characters of an email or name lists matching users who are not members yet.
- Any email can be invited, with or without an account.
- Has a verified account: notification + email.
- No account: the email leads to sign-up, then back to the invite.
- The email link carries a secret token: whoever opens it takes the invite, with any account (email, Google, GitHub).
- Without the token, an invite binds to an account only once that account's email is verified.
- The invite page shows the organization, who invited, member count, Decline and Accept.
- Only the invitee or the token holder can open it; others see nothing.
- Signed out: sign in or sign up, then back to the invite.
- Accept: `admin` membership, invite deleted.
- Decline: invite deleted.
- A user with no organization and a pending invite joins it right away, no "create organization" step.
- One live invite per email and organization; inviting over an expired one replaces it.
- An invite expires 7 days after its last email; expired ones cannot be opened or accepted.
- Members see pending invites under the form.
- Resend: sends the same invite email again and renews it for 7 days, at most once a minute per invite.
- A failed email lifts the wait.
- Revoke: after a confirmation.
- Revoking deletes the invite and its notification; the link stops working.

## Removing members

- Owners and admins remove any member but the owner, after a confirmation.
- Any member can remove themselves.
