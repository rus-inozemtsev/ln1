import defaultMdxComponents from "fumadocs-ui/mdx";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blog, formatDate } from "@/lib/blog";

async function getPost(props: PageProps<"/blog/[slug]">) {
  const post = blog.getPage([(await props.params).slug]);
  if (!post) notFound();
  return post;
}

export default async function PostPage(props: PageProps<"/blog/[slug]">) {
  const post = await getPost(props);
  const { body: MDX } = await post.data.load();
  return (
    <main className="mx-auto flex w-full flex-1 max-w-3xl flex-col gap-6 px-6 py-12">
      <Link href="/blog" className="text-sm text-stone-500 hover:text-stone-900">
        ← Blog
      </Link>
      <header className="flex flex-col gap-2">
        <time className="text-sm text-stone-500">{formatDate(post.data.date)}</time>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{post.data.title}</h1>
        {post.data.description && <p className="text-lg text-stone-600">{post.data.description}</p>}
      </header>
      <article className="prose">
        <MDX components={defaultMdxComponents} />
      </article>
    </main>
  );
}

export function generateStaticParams() {
  return blog.getPages().map((post) => ({ slug: post.slugs[0] }));
}

export async function generateMetadata(props: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost(props);
  return { title: post.data.title, description: post.data.description };
}
