import { expect, test } from "bun:test";
import { as, call, createUser } from "@tests/support";

const api = as(await createUser());
const stranger = as(await createUser());

test("a workspace is created, listed, renamed and shared", async () => {
  const ws = (await api("POST", "/workspace", { title: " Acme " })).json;
  expect(ws.title).toBe("Acme");
  expect((await api("GET", "/workspace")).json).toContainEqual(ws);
  expect((await api("GET", `/workspace/${ws.id}`)).json).toEqual({
    ...ws,
    teams: [],
  });
  expect(
    (await api("PATCH", `/workspace/${ws.id}`, { title: "Beta" })).json.title
  ).toBe("Beta");
  expect(
    (await api("PATCH", `/workspace/${ws.id}`, { title: "  " })).status
  ).toBe(422);
  expect(
    (await api("GET", `/workspace/${ws.id}/membership`)).json
  ).toHaveLength(1);
  expect(
    (await api("POST", `/workspace/${ws.id}/membership`, { email: "no@one" }))
      .status
  ).toBe(422);
  expect((await api("GET", `/workspace/${ws.id}/issue`)).json).toEqual([]);
});

test("only members get in, and only with a session", async () => {
  const ws = (await api("POST", "/workspace", { title: "Private" })).json;
  expect((await stranger("GET", `/workspace/${ws.id}`)).status).toBe(404);
  expect((await stranger("GET", "/workspace/not-a-uuid")).status).toBe(404);
  expect((await call("GET", "/workspace")).status).toBe(401);
});
