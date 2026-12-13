import { expect, test } from "bun:test";
import { nextPath } from "@/lib/next-path";

/** `nextPath()` for a page opened with this query string. */
function at(search: string) {
  Object.assign(globalThis, { window: { location: { search } } });
  return nextPath();
}

test("returns the `next` path", () => {
  expect(at("?next=%2Fa%2Fb%3Fx%3D1")).toBe("/a/b?x=1");
});

test("falls back to / without `next`", () => {
  expect(at("")).toBe("/");
});

test("refuses links to other sites", () => {
  expect(at("?next=%2F%2Fevil.com")).toBe("/");
  expect(at("?next=%2F%5Cevil.com")).toBe("/");
  expect(at("?next=https%3A%2F%2Fevil.com")).toBe("/");
});
