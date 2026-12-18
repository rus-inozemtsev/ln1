import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const me = await createUser("Me");
const api = as(me);

test("an issue is created, edited, moved on the board and commented", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/issue`;
  const [todo] = (
    await api("GET", `/organization/${ws.id}/team/${team.id}/status`)
  ).json;

  const issue = (await api("POST", path, { title: "Bug" })).json;
  expect(issue).toMatchObject({ title: "Bug", assigneeId: me, statusId: null });
  expect(
    (await api("POST", path, { title: "X", statusId: "nope" })).status
  ).toBe(422);
  expect(
    (await api("POST", path, { title: "X", assigneeId: "nobody" })).status
  ).toBe(422);

  const edited = (
    await api("PATCH", `${path}/${issue.id}`, { description: "Steps" })
  ).json;
  expect(edited.description).toBe("Steps");
  expect(
    (await api("PUT", `${path}/order`, { statusId: todo.id, ids: [issue.id] }))
      .status
  ).toBe(204);
  expect((await api("GET", `${path}/${issue.id}`)).json.statusId).toBe(todo.id);

  const comment = (
    await api("POST", `${path}/${issue.id}/comment`, { body: "On it" })
  ).json;
  expect(comment).toMatchObject({ body: "On it", userId: me, userName: "Me" });
  expect((await api("GET", `${path}/${issue.id}/comment`)).json).toHaveLength(
    1
  );
  expect((await api("GET", `${path}/${Bun.randomUUIDv7()}`)).status).toBe(404);
});

// Storage is not reached: every case here stops before it.
test("attachments are listed and removed only within the issue", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/issue`;
  const issue = (await api("POST", path, { title: "Bug" })).json;
  const attachments = `${path}/${issue.id}/attachment`;

  expect((await api("GET", attachments)).json).toEqual([]);
  expect((await as(await createUser())("GET", attachments)).status).toBe(404);
  expect(
    (await api("DELETE", `${attachments}/${Bun.randomUUIDv7()}`)).status
  ).toBe(404);
  expect((await api("POST", attachments)).status).toBe(422);
});
