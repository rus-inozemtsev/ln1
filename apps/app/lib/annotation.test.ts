import { expect, test } from "bun:test";
import { parseImageUrl } from "@/lib/annotation";

const ws = "0193f1a2-0000-7000-8000-000000000001";
const file = "0193f1a2-0000-7000-8000-000000000002";
const ann = "0193f1a2-0000-7000-8000-000000000003";

test("parseImageUrl reads this app's uploads and their annotation", () => {
  expect(parseImageUrl(`/api/workspace/${ws}/file/${file}`)).toEqual({
    workspaceId: ws,
    fileId: file,
    annotationId: null,
  });
  expect(
    parseImageUrl(`/api/workspace/${ws}/file/${file}#annotation=${ann}`)
  ).toEqual({ workspaceId: ws, fileId: file, annotationId: ann });
});

test("parseImageUrl refuses other images", () => {
  expect(parseImageUrl("https://example.com/a.png")).toBeNull();
  expect(parseImageUrl(`/api/workspace/${ws}/file/not-an-id`)).toBeNull();
  expect(parseImageUrl(`/api/workspace/${ws}/file/${file}/x`)).toBeNull();
  expect(
    parseImageUrl(`/api/workspace/${ws}/file/${file}#annotation=x`)
  ).toBeNull();
});
