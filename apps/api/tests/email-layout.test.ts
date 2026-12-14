import { expect, test } from "bun:test";
import { emailLayout } from "@/lib/email-layout";

test("user text and links are escaped", () => {
  const html = emailLayout({
    heading: "Hi",
    paragraphs: ["<script>alert(1)</script>"],
    button: { label: "Go", url: 'https://ln1.one/?a="b' },
  });
  expect(html).not.toContain("<script>");
  expect(html).toContain("&lt;script&gt;");
  expect(html).toContain("https://ln1.one/?a=&quot;b");
});
