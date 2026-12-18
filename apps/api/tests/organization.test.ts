import { expect, test } from "bun:test";
import { as, call, createUser } from "@tests/support";

const api = as(await createUser());
const stranger = as(await createUser());

test("an organization is created, listed, renamed and shared", async () => {
  const ws = (await api("POST", "/organization", { title: " Acme " })).json;
  expect(ws.title).toBe("Acme");
  expect((await api("GET", "/organization")).json).toContainEqual(ws);
  expect((await api("GET", `/organization/${ws.id}`)).json).toEqual({
    ...ws,
    description: null,
    teams: [],
  });
  expect(
    (await api("PATCH", `/organization/${ws.id}`, { title: "Beta" })).json.title
  ).toBe("Beta");
  const described = (
    await api("PATCH", `/organization/${ws.id}`, { description: " Our team " })
  ).json;
  expect(described).toEqual({
    id: ws.id,
    title: "Beta",
    description: "Our team",
  });
  expect(
    (await api("PATCH", `/organization/${ws.id}`, { description: "" })).json
      .description
  ).toBeNull();
  expect(
    (await api("PATCH", `/organization/${ws.id}`, { title: "  " })).status
  ).toBe(422);
  expect(
    (await api("GET", `/organization/${ws.id}/membership`)).json
  ).toHaveLength(1);
  expect(
    (
      await api("POST", `/organization/${ws.id}/invite`, {
        email: "not-an-email",
      })
    ).status
  ).toBe(422);
  expect((await api("GET", `/organization/${ws.id}/issue`)).json).toEqual([]);
});

test("only members get in, and only with a session", async () => {
  const ws = (await api("POST", "/organization", { title: "Private" })).json;
  expect((await stranger("GET", `/organization/${ws.id}`)).status).toBe(404);
  expect((await stranger("GET", "/organization/not-a-uuid")).status).toBe(404);
  expect((await call("GET", "/organization")).status).toBe(401);
});

test("only the owner deletes an organization, and its teams go with it", async () => {
  const ws = (await api("POST", "/organization", { title: "Gone" })).json;
  const t = (await api("POST", `/organization/${ws.id}/team`, { title: "T" }))
    .json;
  expect((await stranger("DELETE", `/organization/${ws.id}`)).status).toBe(404);
  expect((await api("DELETE", `/organization/${ws.id}`)).status).toBe(204);
  expect((await api("GET", `/organization/${ws.id}`)).status).toBe(404);
  expect((await api("GET", `/organization/${ws.id}/team/${t.id}`)).status).toBe(
    404
  );
  expect((await api("GET", "/organization")).json).not.toContainEqual(ws);
});
