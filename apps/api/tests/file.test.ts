import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { job } from "@/db/tables";
import { FileService } from "@/modules/file/service";
import { JobService } from "@/modules/job/service";

const api = as(await createUser());
const stranger = as(await createUser());

// Storage is not reached: every case here stops before it.
test("files are only for the organization's members", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  expect(
    (await api("GET", `/organization/${ws.id}/file/not-a-uuid`)).status
  ).toBe(404);
  expect(
    (await stranger("GET", `/organization/${ws.id}/file/${Bun.randomUUIDv7()}`))
      .status
  ).toBe(404);
  expect(
    (
      await stranger(
        "DELETE",
        `/organization/${ws.id}/file/${Bun.randomUUIDv7()}`
      )
    ).status
  ).toBe(404);
});

test("an upload unlinked from an issue is queued, and kept while a comment links it", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const team = (
    await api("POST", `/organization/${ws.id}/team`, { title: "Team" })
  ).json;
  const path = `/organization/${ws.id}/team/${team.id}/issue`;
  const issue = (await api("POST", path, { title: "Bug" })).json;
  const fileId = Bun.randomUUIDv7();
  const link = `![](/api/organization/${ws.id}/file/${fileId}#annotation=x)`;
  await api("PATCH", `${path}/${issue.id}`, { description: link });
  await api("POST", `${path}/${issue.id}/comment`, { body: link });
  await api("PATCH", `${path}/${issue.id}`, { description: "gone" });

  const queued = () =>
    db.select().from(job).where(sql`${job.payload}->>'fileId' = ${fileId}`);
  expect(await queued()).toHaveLength(1);
  expect(await JobService.runDue()).toBe(0);
  expect(await FileService.deleteIfUnlinked(ws.id, fileId)).toBe(false);
  await JobService.runDue(new Date(Date.now() + 2 * 60 * 60 * 1000));
  expect(await queued()).toHaveLength(0);
});
