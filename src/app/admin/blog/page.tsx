import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { formatPostDate, isPublicPost } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import { postPath, SECTIONS } from "@/lib/sections";

export const metadata: Metadata = {
  title: "Blog",
};

function statusLabel(post: { isPublished: boolean; publishedAt: Date | null }) {
  if (!post.isPublished) return "Draft";
  if (!isPublicPost(post)) return `Scheduled · ${formatPostDate(post.publishedAt)}`;
  return `Published · ${formatPostDate(post.publishedAt)}`;
}

export default async function AdminBlogPage() {
  const posts = await prisma.post.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Articles</h1>
          <p className="mt-2 max-w-xl text-muted">
            Blog posts, current affairs, and resources. Drafts stay private until you
            publish them.
          </p>
        </div>
        <Link
          href="/admin/blog/new"
          className="bg-foreground px-5 py-2.5 text-sm tracking-wide text-paper hover:bg-gold-dark"
        >
          New article
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No articles yet"
            body="Write your first article. It appears on the site once published."
          />
        </div>
      ) : (
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs tracking-[0.16em] text-muted uppercase">
                <th className="py-3 pr-4 font-normal">Article</th>
                <th className="py-3 pr-4 font-normal">Section</th>
                <th className="py-3 pr-4 font-normal">Category</th>
                <th className="py-3 pr-4 font-normal">Status</th>
                <th className="py-3 font-normal"> </th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-b border-line align-top">
                  <td className="py-4 pr-4">
                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="font-serif text-lg hover:text-gold-dark"
                    >
                      {post.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted">{postPath(post)}</p>
                  </td>
                  <td className="py-4 pr-4">{SECTIONS[post.section].label}</td>
                  <td className="py-4 pr-4 text-muted">{post.category || "—"}</td>
                  <td className="py-4 pr-4">
                    <span className={isPublicPost(post) ? "text-gold-dark" : "text-muted"}>
                      {statusLabel(post)}
                    </span>
                  </td>
                  <td className="py-4">
                    <div className="flex flex-col items-end gap-2">
                      <Link href={`/admin/blog/${post.id}`} className="hover:text-gold-dark">
                        Edit
                      </Link>
                      {isPublicPost(post) ? (
                        <Link
                          href={postPath(post)}
                          className="text-muted hover:text-gold-dark"
                        >
                          View
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
