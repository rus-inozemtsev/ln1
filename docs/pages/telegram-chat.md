# Telegram chat

One page with two addresses: `/[workspaceId]/settings/telegram` for the workspace chat and `/[workspaceId]/[teamId]/settings/telegram` for a team chat. It is opened from [workspace settings](workspace-settings.md) or [team settings](team-settings.md). Entity: [Telegram chat](../0100-enteties.md#telegram-chat).

Only workspace owners and admins see the controls. Other members see the linked chat's title, or "No chat linked", and the text "Only workspace admins can change this".

## Linking

When no chat is linked, the page shows the text and a "Link Telegram chat" button:

> Link a Telegram group so the ln1 bot can work in it. Telegram will ask which group to add the bot to.

The button opens `https://t.me/<bot>?startgroup=<code>` in a new tab. Telegram asks the user to pick a group, or to create one, and adds the bot to it. The bot then links the group to the workspace or team and writes in the chat:

> This chat is now linked to <workspace or team title> in ln1.

The page checks every few seconds and shows the linked chat without a reload.

- The code is new for each click, works once and expires after 15 minutes. The bot answers an expired or used code in the chat: "This link has expired. Open the settings in ln1 and try again."
- If the group is already linked elsewhere, the bot says "This chat is already linked to <title>. Unlink it there first." and does not move it.
- If the workspace or team got another chat linked while the code was waiting, the newer link wins and the bot leaves the old chat.

## New issues

When an issue is created in a team whose chat is linked, the bot posts to that chat:

> New issue: <issue title>
> https://app.ln1.one/<workspaceId>/<teamId>/<issueId>

The link has no preview. The workspace chat gets no issue messages. Creating the issue never waits for Telegram: if the message fails, the issue is still created.

## Linked

When a chat is linked, the page shows its title and an "Unlink" button. Unlinking asks for confirmation, removes the link and makes the bot leave the group.

The link is also removed when the bot is removed from the group in Telegram. When Telegram turns a group into a supergroup, the link moves to the new group without anyone doing anything.
