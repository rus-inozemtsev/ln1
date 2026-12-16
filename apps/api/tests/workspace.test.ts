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
    description: null,
    teams: [],
  });
  expect(
    (await api("PATCH", `/workspace/${ws.id}`, { title: "Beta" })).json.title
  ).toBe("Beta");
  const described = (
    await api("PATCH", `/workspace/${ws.id}`, { description: " Our team " })
  ).json;
  expect(described).toEqual({
    id: ws.id,
    title: "Beta",
    description: "Our team",
  });
  expect(
    (await api("PATCH", `/workspace/${ws.id}`, { description: "" })).json
      .description
  ).toBeNull();
  expect(
    (await api("PATCH", `/workspace/${ws.id}`, { title: "  " })).status
  ).toBe(422);
  expect(
    (await api("GET", `/workspace/${ws.id}/membership`)).json
  ).toHaveLength(1);
  expect(
    (await api("POST", `/workspace/${ws.id}/invite`, { email: "not-an-email" }))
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

test("only the owner deletes a workspace, and its teams go with it", async () => {
  const ws = (await api("POST", "/workspace", { title: "Gone" })).json;
  const t = (await api("POST", `/workspace/${ws.id}/team`, { title: "T" }))
    .json;
  expect((await stranger("DELETE", `/workspace/${ws.id}`)).status).toBe(404);
  expect((await api("DELETE", `/workspace/${ws.id}`)).status).toBe(204);
  expect((await api("GET", `/workspace/${ws.id}`)).status).toBe(404);
  expect((await api("GET", `/workspace/${ws.id}/team/${t.id}`)).status).toBe(
    404
  );
  expect((await api("GET", "/workspace")).json).not.toContainEqual(ws);
});
