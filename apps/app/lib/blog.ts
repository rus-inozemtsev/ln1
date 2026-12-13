import { loader } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { defineCollections } from "fumadocs-mdx/macro";
import { z } from "zod";

// shortcut: English only, no locale in the URL; per-language blogs come later, chosen by domain.
const posts = defineCollections({
  type: "doc",
  dir: "content/blog",
  schema: pageSchema.extend({ date: z.coerce.date() }),
});

export const blog = loader({
  baseUrl: "/blog",
  source: posts.toFumadocsSource(),
});

/** Newest first. */
export function getPosts() {
  return blog
    .getPages()
    .toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
