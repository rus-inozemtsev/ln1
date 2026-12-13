import { expect, test } from "bun:test";
import { nextPath } from "@/lib/next-path";
const at = (search: string) => { (globalThis as any).window = { location: { search } }; return nextPath(); };
test("nextPath", () => {
  expect(at("?next=%2Fa%2Fb%3Fx%3D1")).toBe("/a/b?x=1");
  expect(at("")).toBe("/");
  expect(at("?next=%2F%2Fevil.com")).toBe("/");
  expect(at("?next=%2F%5Cevil.com")).toBe("/");
  expect(at("?next=https%3A%2F%2Fevil.com")).toBe("/");
});
