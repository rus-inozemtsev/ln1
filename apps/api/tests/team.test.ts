import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());
const stranger = as(await createUser());

test("a team is created with the default board, renamed and deleted", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Core" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}`;
  const got = (await api("GET", path)).json;
  expect(got).toMatchObject({ title: "Core", issues: [] });
  expect(got.statuses.map((s: { title: string }) => s.title)).toEqual([
    "Backlog",
    "Todo",
    "In Progress",
    "Done",
    "Canceled",
  ]);
  expect((await api("GET", `${path}/status`)).json).toEqual(got.statuses);
  expect((await api("PATCH", path, { title: "Ops" })).json.title).toBe("Ops");
  expect((await stranger("GET", path)).status).toBe(404);
  expect((await api("DELETE", path)).status).toBe(204);
  expect((await api("GET", path)).status).toBe(404);
});
