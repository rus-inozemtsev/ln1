import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const me = await createUser("Me");
const api = as(me);

test("a task is created, edited, moved on the board and commented", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/task`;
  const [todo] = (
    await api("GET", `/organization/${ws.id}/team/${team.id}/status`)
  ).json;

  const task = (await api("POST", path, { title: "Bug" })).json;
  expect(task).toMatchObject({ title: "Bug", assigneeId: me, statusId: null });
  expect(
    (await api("POST", path, { title: "X", statusId: "nope" })).status
  ).toBe(422);
  expect(
    (await api("POST", path, { title: "X", assigneeId: "nobody" })).status
  ).toBe(422);

  const edited = (
    await api("PATCH", `${path}/${task.id}`, { description: "Steps" })
  ).json;
  expect(edited.description).toBe("Steps");
  expect(
    (await api("PUT", `${path}/order`, { statusId: todo.id, ids: [task.id] }))
      .status
  ).toBe(204);
  expect((await api("GET", `${path}/${task.id}`)).json.statusId).toBe(todo.id);

  const comment = (
    await api("POST", `${path}/${task.id}/comment`, { body: "On it" })
  ).json;
  expect(comment).toMatchObject({ body: "On it", userId: me, userName: "Me" });
  expect((await api("GET", `${path}/${task.id}/comment`)).json).toHaveLength(1);
  expect((await api("GET", `${path}/${Bun.randomUUIDv7()}`)).status).toBe(404);
});

// Storage is not reached: every case here stops before it.
test("attachments are listed and removed only within the task", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/task`;
  const task = (await api("POST", path, { title: "Bug" })).json;
  const attachments = `${path}/${task.id}/attachment`;

  expect((await api("GET", attachments)).json).toEqual([]);
  expect((await as(await createUser())("GET", attachments)).status).toBe(404);
  expect(
    (await api("DELETE", `${attachments}/${Bun.randomUUIDv7()}`)).status
  ).toBe(404);
  expect((await api("POST", attachments)).status).toBe(422);
});

test("a personal task is only its creator's until moved into a team", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const task = (await api("POST", "/personal/task", { title: "Mine" })).json;
  expect(task).toMatchObject({ organizationId: null, teamId: null });
  expect((await as(await createUser())("GET", "/personal/task")).json).toEqual(
    []
  );
  const path = `/personal/task/${task.id}`;
  expect(
    (await api("PATCH", path, { title: "Mine!", description: "Notes" })).json
  ).toMatchObject({ title: "Mine!", description: "Notes", assigneeId: me });
  expect((await api("GET", path)).json.title).toBe("Mine!");
  expect((await api("PATCH", path, { teamId: team.id })).status).toBe(422);
  expect(
    (await api("PATCH", path, { organizationId: Bun.randomUUIDv7() })).status
  ).toBe(404);

  await api("PATCH", path, { organizationId: ws.id });
  expect((await api("GET", "/personal/task")).json).toMatchObject([
    { id: task.id, organizationTitle: "WS" },
  ]);
  expect((await api("PATCH", path, { teamId: team.id })).json.teamId).toBe(
    team.id
  );
  expect((await api("GET", "/personal/task")).json).toEqual([]);
  expect(
    (await api("GET", `/organization/${ws.id}/team/${team.id}/task/${task.id}`))
      .json.assigneeId
  ).toBe(me);
});

test("deleting the picked organization keeps the personal task", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const task = (await api("POST", "/personal/task", { title: "Keep" })).json;
  await api("PATCH", `/personal/task/${task.id}`, { organizationId: ws.id });
  await api("DELETE", `/organization/${ws.id}`);
  expect((await api("GET", "/personal/task")).json).toContainEqual(
    expect.objectContaining({ id: task.id, organizationId: null })
  );
});

test("dead ends and findings are saved and found by full-text search", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/task`;
  const task = (await api("POST", path, { title: "Deploy" })).json;
  await api("POST", path, { title: "Unrelated" });

  const closed = (
    await api("PATCH", `${path}/${task.id}`, {
      deadEnds: "Миграции падали на старом Postgres",
      findings: "Drizzle migrations need a clean snapshot",
    })
  ).json;
  expect(closed).toMatchObject({
    deadEnds: "Миграции падали на старом Postgres",
    findings: "Drizzle migrations need a clean snapshot",
  });

  const search = (q: string) =>
    api("GET", `/organization/${ws.id}/task/search?q=${encodeURIComponent(q)}`);
  // Other word forms match, in Russian and in English.
  expect(
    (await search("миграция")).json.map((t: { id: string }) => t.id)
  ).toEqual([task.id]);
  expect((await search("migration snapshots")).json).toHaveLength(1);
  expect((await search("kubernetes")).json).toEqual([]);
  expect((await search("kubernetes or миграция")).json).toHaveLength(1);
  expect(
    (
      await as(await createUser())(
        "GET",
        `/organization/${ws.id}/task/search?q=deploy`
      )
    ).status
  ).toBe(404);

  // Empty text clears the field and drops it from the index.
  await api("PATCH", `${path}/${task.id}`, { deadEnds: " " });
  expect((await api("GET", `${path}/${task.id}`)).json.deadEnds).toBeNull();
  expect((await search("Postgres")).json).toEqual([]);
});
