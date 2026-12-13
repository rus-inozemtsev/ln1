import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());
const stranger = as(await createUser());

test("a team is created with the default board, renamed and deleted", async () => {
  const ws = (await api("POST", "/workspace", { title: "WS" })).json;
  const team = (
    await api("POST", `/workspace/${ws.id}/team`, { title: "Core" })
  ).json;
  const path = `/workspace/${ws.id}/team/${team.id}`;
  expect((await api("GET", path)).json).toMatchObject({
    title: "Core",
    issues: [],
  });
  expect((await api("GET", `${path}/status`)).json).toHaveLength(5);
  expect((await api("PATCH", path, { title: "Ops" })).json.title).toBe("Ops");
  expect((await stranger("GET", path)).status).toBe(404);
  expect((await api("DELETE", path)).status).toBe(204);
  expect((await api("GET", path)).status).toBe(404);
});
