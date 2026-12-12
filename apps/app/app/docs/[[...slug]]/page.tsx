import defaultMdxComponents from "fumadocs-ui/mdx";
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/docs/page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { source } from "@/lib/docs";
import { getLocale } from "@/lib/get-locale";

async function getPage(props: PageProps<"/docs/[[...slug]]">) {
  const page = source.getPage((await props.params).slug, await getLocale());
  if (!page) notFound();
  return page;
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const page = await getPage(props);
  const { body: MDX, toc } = await page.data.load();
  return (
    <DocsPage toc={toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX components={defaultMdxComponents} />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
  const page = await getPage(props);
  return { title: page.data.title, description: page.data.description };
}
