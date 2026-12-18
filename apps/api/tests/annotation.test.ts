import { expect, test } from "bun:test";
import { as, createUser } from "@tests/support";

const api = as(await createUser());
const stranger = as(await createUser());

const data = {
  v: 1,
  shapes: [
    {
      type: "arrow",
      id: "a",
      x1: 0.1,
      y1: 0.1,
      x2: 0.5,
      y2: 0.5,
      color: "red",
      width: 0.005,
    },
    {
      type: "text",
      id: "b",
      x: 0.2,
      y: 0.2,
      text: "Here",
      color: "blue",
      size: 0.03,
    },
  ],
};

test("an annotation is created, read and edited in place", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const base = `/organization/${ws.id}/annotation`;
  const fileId = Bun.randomUUIDv7();

  const created = await api("POST", base, { fileId, data });
  expect(created.status).toBe(200);
  const { id } = created.json;
  expect((await api("GET", `${base}/${id}`)).json).toEqual({
    id,
    fileId,
    data,
  });

  const edited = { v: 1, shapes: [data.shapes[0]] };
  expect((await api("PUT", `${base}/${id}`, { data: edited })).status).toBe(
    204
  );
  expect((await api("GET", `${base}/${id}`)).json.data).toEqual(edited);
});

test("annotations are only for the organization's members", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const base = `/organization/${ws.id}/annotation`;
  const { id } = (await api("POST", base, { fileId: Bun.randomUUIDv7(), data }))
    .json;

  expect((await stranger("GET", `${base}/${id}`)).status).toBe(404);
  expect((await stranger("PUT", `${base}/${id}`, { data })).status).toBe(404);
  expect(
    (await stranger("POST", base, { fileId: Bun.randomUUIDv7(), data })).status
  ).toBe(404);
  expect((await api("GET", `${base}/not-a-uuid`)).status).toBe(404);
});

test("malformed shapes and file ids are refused", async () => {
  const ws = (await api("POST", "/organization", { title: "WS" })).json;
  const base = `/organization/${ws.id}/annotation`;
  const fileId = Bun.randomUUIDv7();

  const bad = { v: 1, shapes: [{ type: "arrow", color: "pink" }] };
  expect((await api("POST", base, { fileId, data: bad })).status).toBe(422);
  expect((await api("POST", base, { fileId: "x", data })).status).toBe(422);
});
