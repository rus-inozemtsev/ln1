import Link from "next/link";
import type { getPosts } from "@/lib/blog";
import { formatDate } from "@/lib/blog";

export function PostList({ posts }: { posts: ReturnType<typeof getPosts> }) {
  return (
    <ul className="grid w-full gap-4 md:grid-cols-3">
      {posts.map((post) => (
        <li key={post.url}>
          <Link
            className="flex h-full flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-left hover:border-orange-300"
            href={post.url}
          >
            <time className="text-xs text-stone-500">
              {formatDate(post.data.date)}
            </time>
            <span className="font-medium text-stone-900">
              {post.data.title}
            </span>
            {post.data.description ? (
              <span className="text-sm text-stone-600">
                {post.data.description}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
