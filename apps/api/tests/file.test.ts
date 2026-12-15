import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";
import { FileService } from "@/modules/file/service";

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

test("an upload still linked from an issue or a comment is kept", async () => {
  const ws = (await api("POST", "/workspace", { title: "WS" })).json;
  const team = (
    await api("POST", `/workspace/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/workspace/${ws.id}/team/${team.id}/issue`;
  const issue = (await api("POST", path, { title: "Bug" })).json;
  const inIssue = Bun.randomUUIDv7();
  const inComment = Bun.randomUUIDv7();
  await api("PATCH", `${path}/${issue.id}`, {
    description: `![](/api/workspace/${ws.id}/file/${inIssue}#annotation=x)`,
  });
  await api("POST", `${path}/${issue.id}/comment`, {
    body: `![](/api/workspace/${ws.id}/file/${inComment})`,
  });
  expect(await FileService.deleteIfUnlinked(ws.id, inIssue)).toBe(false);
  expect(await FileService.deleteIfUnlinked(ws.id, inComment)).toBe(false);
});
