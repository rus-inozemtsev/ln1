import { expect, test } from "bun:test";

// A throwaway database, set before the db module migrates on import.
process.env.DB_FILE_NAME = `${process.env.TMPDIR ?? "/tmp"}/ln1-team-drive-${Bun.randomUUIDv7()}.db`;
const { db } = await import("@/db");
const { user } = await import("@/db/schema/user");
const { internalUser } = await import("@/lib/internal-user");
const { workspaceRoutes } = await import("@/routes/workspace-routes");

const [me] = await db
  .insert(user)
  .values({
    id: Bun.randomUUIDv7(),
    name: "Me",
    email: "me@example.com",
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  .returning();

// Responses are checked by the expectations, so their shape stays loose here.
async function api(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; json: any }> {
  const request = new Request(`http://localhost${path}`, {
    method,
    headers: body ? { "content-type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  internalUser.set(request, { id: me!.id });
  const res = await workspaceRoutes.handle(request);
  return {
    status: res.status,
    json: res.status === 204 ? null : await res.json().catch(() => null),
  };
}

test("team documents stay apart from the workspace's and go with the team", async () => {
  const ws = (await api("POST", "/workspace", { title: "WS" })).json;
  const team = (await api("POST", `/workspace/${ws.id}/team`, { title: "Team" })).json;
  const space = `team-${team.id}`;

  await api("POST", `/drive/${space}/folder`, { title: "Team folder" });
  const doc = (await api("POST", `/drive/${space}/document`, { title: "Team doc" })).json;
  await api("POST", `/drive/${ws.id}/document`, { title: "WS doc" });

  const teamDrive = (await api("GET", `/drive/${space}/folder`)).json;
  expect(teamDrive.folders.map((f: { title: string }) => f.title)).toEqual(["Team folder"]);
  expect(teamDrive.documents.map((d: { title: string }) => d.title)).toEqual(["Team doc"]);
  const wsDrive = (await api("GET", `/drive/${ws.id}/folder`)).json;
  expect(wsDrive.documents.map((d: { title: string }) => d.title)).toEqual(["WS doc"]);
  expect((await api("GET", `/drive/${ws.id}/document/${doc.id}`)).status).toBe(404);
  expect((await api("GET", `/drive/team-${Bun.randomUUIDv7()}/folder`)).status).toBe(404);

  const patched = (
    await api("PATCH", `/workspace/${ws.id}/team/${team.id}`, {
      title: " Core ",
      description: "Ships it",
    })
  ).json;
  expect(patched).toMatchObject({ title: "Core", description: "Ships it" });
  expect(
    (await api("PATCH", `/workspace/${ws.id}/team/${team.id}`, { description: "  " })).json
      .description,
  ).toBeNull();

  expect((await api("DELETE", `/workspace/${ws.id}/team/${team.id}`)).status).toBe(204);
  expect((await api("GET", `/workspace/${ws.id}/team/${team.id}`)).status).toBe(404);
  expect((await api("GET", `/drive/${space}/folder`)).status).toBe(404);
  expect((await api("GET", `/drive/${ws.id}/folder`)).json.documents).toHaveLength(1);
});
