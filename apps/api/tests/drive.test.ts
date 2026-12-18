import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());

test("team documents stay apart from the organization's and go with the team", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const space = `team-${team.id}`;

  await api("POST", `/drive/${space}/folder`, { title: "Team folder" });
  const doc = (
    await api("POST", `/drive/${space}/document`, { title: "Team doc" })
  ).json;
  await api("POST", `/drive/${ws.id}/document`, { title: "WS doc" });

  const teamDrive = (await api("GET", `/drive/${space}/folder`)).json;
  expect(teamDrive.folders.map((f: { title: string }) => f.title)).toEqual([
    "Team folder",
  ]);
  expect(teamDrive.documents.map((d: { title: string }) => d.title)).toEqual([
    "Team doc",
  ]);
  const wsDrive = (await api("GET", `/drive/${ws.id}/folder`)).json;
  expect(wsDrive.documents.map((d: { title: string }) => d.title)).toEqual([
    "WS doc",
  ]);
  expect((await api("GET", `/drive/${ws.id}/document/${doc.id}`)).status).toBe(
    404
  );
  expect(
    (await api("GET", `/drive/team-${Bun.randomUUIDv7()}/folder`)).status
  ).toBe(404);

  const patched = (
    await api("PATCH", `/organization/${ws.id}/team/${team.id}`, {
      title: " Core ",
      description: "Ships it",
    })
  ).json;
  expect(patched).toMatchObject({ title: "Core", description: "Ships it" });
  expect(
    (
      await api("PATCH", `/organization/${ws.id}/team/${team.id}`, {
        description: "  ",
      })
    ).json.description
  ).toBeNull();

  expect(
    (await api("DELETE", `/organization/${ws.id}/team/${team.id}`)).status
  ).toBe(204);
  expect(
    (await api("GET", `/organization/${ws.id}/team/${team.id}`)).status
  ).toBe(404);
  expect((await api("GET", `/drive/${space}/folder`)).status).toBe(404);
  expect(
    (await api("GET", `/drive/${ws.id}/folder`)).json.documents
  ).toHaveLength(1);
});
