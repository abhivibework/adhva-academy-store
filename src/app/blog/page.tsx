import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { PostGrid } from "@/components/PostCard";
import { PageHeader, ShopContainer } from "@/components/ShopFrame";
import { listPublishedPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Articles, exam strategy, and study guides from Adhva Academy.",
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const all = await listPublishedPosts();
  const categories = [...new Set(all.map((post) => post.category).filter(Boolean))].sort();
  const posts = category ? all.filter((post) => post.category === category) : all;

  return (
    <ShopContainer>
      <PageHeader
        eyebrow="Journal"
        title="Blog"
        description="Exam strategy, study guides, and notes from the Adhva Academy faculty."
      />

      {categories.length > 1 ? (
        <nav className="-mt-4 mb-12 flex flex-wrap gap-2 text-sm" aria-label="Categories">
          {[undefined, ...categories].map((value) => {
            const active = value === category || (!value && !category);
            return (
              <Link
                key={value ?? "all"}
                href={value ? `/blog?category=${encodeURIComponent(value)}` : "/blog"}
                aria-current={active ? "page" : undefined}
                className={`border px-3 py-1.5 ${
                  active
                    ? "border-foreground bg-foreground text-paper"
                    : "border-line hover:border-gold hover:text-gold-dark"
                }`}
              >
                {value ?? "All"}
              </Link>
            );
          })}
        </nav>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState
          title="No articles yet"
          body="New articles from the institute will appear here soon."
        />
      ) : (
        <PostGrid posts={posts} />
      )}
    </ShopContainer>
  );
}
