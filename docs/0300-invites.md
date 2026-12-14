# Invites

Schema: [invite.ts](../apps/api/src/db/schema/invite.ts).

- Any member invites on `/{workspaceId}/settings`, Members.
- Typing 2+ characters of an email or name lists matching users who are not members yet.
- Any email can be invited, with or without an account.
- Has a verified account: notification + email, both link to `/invite/{inviteId}`.
- No account: email links to `/signup?next=/invite/{inviteId}`.
- The invite binds to an account only once its email is verified; before that the page says to confirm the email.
- `/invite/{inviteId}` shows the workspace, who invited, member count, Decline and Accept.
- Only the invitee can open it; others get 404.
- Signed out: sign in or sign up, then back to the invite.
- Accept: `admin` membership, invite deleted.
- Decline: invite deleted.
- A user with no workspace and a pending invite joins it right away, no "create workspace" step.
- One pending invite per email and workspace.

## Removing members

- Owners and admins remove any member but the owner, after a confirmation.
- Any member can remove themselves.
