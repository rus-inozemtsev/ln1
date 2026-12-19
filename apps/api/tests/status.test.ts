import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());

test("statuses are added, reordered, renamed and deleted", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/status`;
  const added = (await api("POST", path, { title: "Review" })).json;
  const ids = (await api("GET", path)).json.map((s: { id: string }) => s.id);
  expect(ids.at(-1)).toBe(added.id);

  expect(
    (await api("PUT", `${path}/order`, { ids: ids.slice(1) })).status
  ).toBe(422);
  expect(
    (await api("PUT", `${path}/order`, { ids: ids.toReversed() })).status
  ).toBe(204);
  expect((await api("GET", path)).json[0].id).toBe(added.id);

  expect(added.color).toBe("gray-500");
  expect(
    (
      await api("PATCH", `${path}/${added.id}`, {
        title: "QA",
        color: "teal-300",
      })
    ).json
  ).toMatchObject({ title: "QA", color: "teal-300" });
  expect(
    (await api("PATCH", `${path}/${added.id}`, { title: "QA", color: "pink" }))
      .status
  ).toBe(422);
  expect((await api("DELETE", `${path}/${added.id}`)).status).toBe(200);
  expect((await api("DELETE", `${path}/${added.id}`)).status).toBe(404);
});
