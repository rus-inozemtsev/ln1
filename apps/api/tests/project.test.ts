import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const me = await createUser();
const api = as(me);

test("a project spans teams and lists their issues", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/project`;

  expect(
    (await api("POST", path, { title: "P", teamIds: [Bun.randomUUIDv7()] }))
      .status
  ).toBe(422);
  const project = (
    await api("POST", path, { title: "Launch", teamIds: [team.id] })
  ).json;
  expect(project).toMatchObject({
    title: "Launch",
    leadId: me,
    teams: [{ id: team.id }],
  });
  expect((await api("GET", path)).json).toHaveLength(1);

  await api("POST", `/organization/${ws.id}/team/${team.id}/issue`, {
    title: "Ship",
    projectId: project.id,
  });
  expect((await api("GET", `${path}/${project.id}`)).json.issues).toHaveLength(
    1
  );
  expect(
    (await api("PATCH", `${path}/${project.id}`, { leadId: null })).json.leadId
  ).toBeNull();
});
