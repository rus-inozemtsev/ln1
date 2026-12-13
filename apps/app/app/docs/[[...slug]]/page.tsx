import defaultMdxComponents from "fumadocs-ui/mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { source } from "@/lib/docs";
import { getLocale } from "@/lib/get-locale";

async function getPage(props: PageProps<"/docs/[[...slug]]">) {
  const page = source.getPage((await props.params).slug, await getLocale());
  if (!page) {
    notFound();
  }
  return page;
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const page = await getPage(props);
  const { body: MDX } = await page.data.load();
  // shortcut: no table of contents, the pages are short; bring back Fumadocs' TOC when they grow.
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-2 py-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        {page.data.title}
      </h1>
      {page.data.description ? (
        <p className="text-muted-foreground text-lg">{page.data.description}</p>
      ) : null}
      <div className="prose mt-6 max-w-none">
        <MDX components={defaultMdxComponents} />
      </div>
    </article>
  );
}

export async function generateMetadata(
  props: PageProps<"/docs/[[...slug]]">
): Promise<Metadata> {
  const page = await getPage(props);
  return { title: page.data.title, description: page.data.description };
}
