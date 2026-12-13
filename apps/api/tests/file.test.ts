import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());
const stranger = as(await createUser());

// Storage is not reached: every case here stops before it.
test("files are only for the workspace's members", async () => {
  const ws = (await api("POST", "/workspace", { title: "WS" })).json;
  expect((await api("GET", `/workspace/${ws.id}/file/not-a-uuid`)).status).toBe(
    404
  );
  expect(
    (await stranger("GET", `/workspace/${ws.id}/file/${Bun.randomUUIDv7()}`))
      .status
  ).toBe(404);
  expect(
    (await stranger("DELETE", `/workspace/${ws.id}/file/${Bun.randomUUIDv7()}`))
      .status
  ).toBe(404);
});
