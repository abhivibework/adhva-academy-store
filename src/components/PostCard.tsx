import Link from "next/link";
import type { Post } from "@prisma/client";
import { formatPostDate, postCoverUrl, postSummary } from "@/lib/blog";
import { readingMinutes } from "@/lib/markdown";
import { postPath, SECTIONS } from "@/lib/sections";

export function PostCard({ post }: { post: Post }) {
  const cover = postCoverUrl(post);
  const href = postPath(post);

  return (
    <article className="group flex flex-col">
      <Link href={href} className="block">
        <div className="aspect-[16/9] overflow-hidden border border-line bg-[#f4f1ea]">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-6 text-center font-serif text-xl text-foreground/70">
              {post.category || SECTIONS[post.section].label}
            </div>
          )}
        </div>
      </Link>
      <p className="mt-5 text-xs tracking-[0.2em] text-gold-dark uppercase">
        {[post.category, formatPostDate(post.publishedAt)].filter(Boolean).join(" · ")}
      </p>
      <h3 className="mt-2 font-serif text-2xl leading-snug">
        <Link href={href} className="hover:text-gold-dark">
          {post.title}
        </Link>
      </h3>
      <p className="mt-3 text-muted leading-relaxed">{postSummary(post)}</p>
      <p className="mt-4 text-sm text-muted">{readingMinutes(post.body)} min read</p>
    </article>
  );
}

export function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
