import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { invite, user } from "@/db/tables";
import { InviteService } from "@/modules/invite/service";

async function emailOf(id: string) {
  const [row] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, id));
  return row?.email ?? "";
}

const ownerId = await createUser("Owner");
const inviteeId = await createUser("Invitee");
const owner = as(ownerId);
const invitee = as(inviteeId);
const stranger = as(await createUser());

test("an invite is found, notified, accepted as admin, then removed", async () => {
  const ws = (await owner("POST", "/organization", { title: "Acme" })).json;
  const email = await emailOf(inviteeId);

  const found = (
    await owner("GET", `/organization/${ws.id}/user?query=${email}`)
  ).json;
  expect(found).toEqual([{ userId: inviteeId, name: "Invitee", email }]);
  expect(
    (await owner("GET", `/organization/${ws.id}/user?query=a`)).json
  ).toEqual([]);

  const created = (
    await owner("POST", `/organization/${ws.id}/invite`, { email })
  ).json;
  expect(
    (await owner("POST", `/organization/${ws.id}/invite`, { email })).status
  ).toBe(409);

  const notifications = (await invitee("GET", "/notification")).json;
  expect(notifications[0]).toMatchObject({
    type: "invite_created",
    title: "Acme",
    url: `/invite/${created.id}`,
  });
  expect((await invitee("GET", "/invite")).json).toEqual([
    { id: created.id, organizationId: ws.id },
  ]);
  expect((await stranger("GET", `/invite/${created.id}`)).status).toBe(404);
  expect((await invitee("GET", `/invite/${created.id}`)).json).toMatchObject({
    organizationTitle: "Acme",
    invitedByName: "Owner",
    memberCount: 1,
  });

  expect((await invitee("POST", `/invite/${created.id}/accept`)).json).toEqual({
    organizationId: ws.id,
  });
  expect((await invitee("GET", `/invite/${created.id}`)).status).toBe(404);
  const members = (await owner("GET", `/organization/${ws.id}/membership`))
    .json;
  expect(
    members.find((m: { userId: string }) => m.userId === inviteeId).role
  ).toBe("admin");
  expect(
    (await owner("POST", `/organization/${ws.id}/invite`, { email })).status
  ).toBe(409);

  expect(
    (await invitee("DELETE", `/organization/${ws.id}/membership/${ownerId}`))
      .status
  ).toBe(409);
  expect(
    (await owner("DELETE", `/organization/${ws.id}/membership/${inviteeId}`))
      .status
  ).toBe(204);
  expect((await invitee("GET", `/organization/${ws.id}`)).status).toBe(404);
});

test("a declined invite is gone and adds no member", async () => {
  const ws = (await owner("POST", "/organization", { title: "Beta" })).json;
  const created = (
    await owner("POST", `/organization/${ws.id}/invite`, {
      email: await emailOf(inviteeId),
    })
  ).json;
  expect((await invitee("POST", `/invite/${created.id}/decline`)).status).toBe(
    204
  );
  expect((await invitee("POST", `/invite/${created.id}/accept`)).status).toBe(
    404
  );
  expect((await invitee("GET", `/organization/${ws.id}`)).status).toBe(404);
});

test("an email without an account waits for a verified sign-up", async () => {
  const ws = (await owner("POST", "/organization", { title: "Gamma" })).json;
  const email = `${Bun.randomUUIDv7()}@example.com`;
  const created = (
    await owner("POST", `/organization/${ws.id}/invite`, { email })
  ).json;
  expect(created.userId).toBeNull();
  expect((await owner("GET", `/organization/${ws.id}/invite`)).json).toEqual([
    expect.objectContaining({ id: created.id, email, invitedByName: "Owner" }),
  ]);

  const now = new Date();
  const account = {
    id: Bun.randomUUIDv7(),
    name: "New",
    email,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(user).values(account);
  const newcomer = as(account.id);
  await InviteService.claim(account);
  expect((await newcomer("GET", `/invite/${created.id}`)).status).toBe(404);

  await InviteService.claim({ ...account, emailVerified: true });
  expect((await newcomer("GET", "/notification")).json[0]).toMatchObject({
    type: "invite_created",
    url: `/invite/${created.id}`,
  });
  expect((await newcomer("POST", `/invite/${created.id}/accept`)).json).toEqual(
    { organizationId: ws.id }
  );
});

test("the emailed token lets an account with another email take the invite", async () => {
  const ws = (await owner("POST", "/organization", { title: "Delta" })).json;
  const created = (
    await owner("POST", `/organization/${ws.id}/invite`, {
      email: `${Bun.randomUUIDv7()}@example.com`,
    })
  ).json;
  const [row] = await db
    .select({ token: invite.token })
    .from(invite)
    .where(eq(invite.id, created.id));
  const other = as(await createUser("Other"));
  expect((await other("GET", `/invite/${created.id}`)).status).toBe(404);
  expect((await other("GET", `/invite/${created.id}?token=wrong`)).status).toBe(
    404
  );
  expect(
    (await other("POST", `/invite/${created.id}/accept?token=${row?.token}`))
      .json
  ).toEqual({ organizationId: ws.id });
});

test("a member resends and revokes an invite", async () => {
  const ws = (await owner("POST", "/organization", { title: "Epsilon" })).json;
  const created = (
    await owner("POST", `/organization/${ws.id}/invite`, {
      email: await emailOf(inviteeId),
    })
  ).json;
  expect(
    (await stranger("DELETE", `/organization/${ws.id}/invite/${created.id}`))
      .status
  ).toBe(404);
  expect(
    (
      await stranger(
        "POST",
        `/organization/${ws.id}/invite/${created.id}/resend`
      )
    ).status
  ).toBe(404);
  const resend = () =>
    owner("POST", `/organization/${ws.id}/invite/${created.id}/resend`);
  expect((await resend()).status).toBe(429);
  await db
    .update(invite)
    .set({ sentAt: new Date(Date.now() - 61_000) })
    .where(eq(invite.id, created.id));
  expect((await resend()).status).toBe(204);
  expect((await resend()).status).toBe(429);
  expect(
    (await owner("DELETE", `/organization/${ws.id}/invite/${created.id}`))
      .status
  ).toBe(204);
  expect(
    (await owner("POST", `/organization/${ws.id}/invite/${created.id}/resend`))
      .status
  ).toBe(404);
  expect((await owner("GET", `/organization/${ws.id}/invite`)).json).toEqual(
    []
  );
  expect((await invitee("GET", `/invite/${created.id}`)).status).toBe(404);
  const urls = (await invitee("GET", "/notification")).json.map(
    (n: { url: string }) => n.url
  );
  expect(urls).not.toContain(`/invite/${created.id}`);
});

test("an expired invite can be sent anew or renewed by a resend", async () => {
  const ws = (await owner("POST", "/organization", { title: "Zeta" })).json;
  const created = (
    await owner("POST", `/organization/${ws.id}/invite`, {
      email: await emailOf(inviteeId),
    })
  ).json;
  const past = new Date(Date.now() - 1000);
  await db
    .update(invite)
    .set({ expiresAt: past, sentAt: new Date(0) })
    .where(eq(invite.id, created.id));
  expect((await invitee("GET", `/invite/${created.id}`)).status).toBe(404);
  expect((await invitee("POST", `/invite/${created.id}/accept`)).status).toBe(
    404
  );
  expect(
    (await invitee("GET", "/invite")).json.map((i: { id: string }) => i.id)
  ).not.toContain(created.id);

  const again = (
    await owner("POST", `/organization/${ws.id}/invite`, {
      email: await emailOf(inviteeId),
    })
  ).json;
  expect(again.id).not.toBe(created.id);
  expect(
    (
      await owner("POST", `/organization/${ws.id}/invite`, {
        email: await emailOf(inviteeId),
      })
    ).status
  ).toBe(409);
  const urls = (await invitee("GET", "/notification")).json.map(
    (n: { url: string }) => n.url
  );
  expect(urls).not.toContain(`/invite/${created.id}`);
  await db
    .update(invite)
    .set({ expiresAt: past, sentAt: new Date(0) })
    .where(eq(invite.id, again.id));
  expect(
    (await owner("POST", `/organization/${ws.id}/invite/${again.id}/resend`))
      .status
  ).toBe(204);
  const opened = (await invitee("GET", `/invite/${again.id}`)).json;
  expect(new Date(opened.expiresAt).getTime()).toBeGreaterThan(
    Date.now() + 6 * 24 * 60 * 60 * 1000
  );
});
