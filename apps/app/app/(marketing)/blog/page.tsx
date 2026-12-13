import type { Metadata } from "next";
import { PostList } from "@/components/post-list";
import { getPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "News and notes from the LN1 team.",
};

export default function BlogPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
        Blog
      </h1>
      <PostList posts={getPosts()} />
    </main>
  );
}
