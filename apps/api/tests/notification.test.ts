import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());

test("a new issue notifies the workspace, and reading clears the count", async () => {
  const ws = (await api("POST", "/workspace", { title: "WS" })).json;
  const team = (
    await api("POST", `/workspace/${ws.id}/team`, { title: "Team" })
  ).json;
  await api("POST", `/workspace/${ws.id}/team/${team.id}/issue`, {
    title: "Bug",
  });

  const list = (await api("GET", `/notification?workspaceId=${ws.id}`)).json;
  expect(list).toMatchObject([
    { type: "issue_created", title: "Bug", teamTitle: "Team" },
  ]);
  expect((await api("GET", "/notification/unread")).json).toEqual([
    { workspaceId: ws.id, teamId: team.id, count: 1 },
  ]);
  expect(
    (await api("POST", "/notification/read", { workspaceId: ws.id })).status
  ).toBe(204);
  expect((await api("GET", "/notification/unread")).json).toEqual([]);
});
