import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostGrid } from "@/components/PostCard";
import { ShopContainer } from "@/components/ShopFrame";
import {
  formatPostDate,
  getPublishedPost,
  listPublishedPosts,
  postCoverUrl,
  postSummary,
} from "@/lib/blog";
import { Markdown, readingMinutes } from "@/lib/markdown";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Not found" };
  const description = postSummary(post, 160);
  const cover = postCoverUrl(post);
  return {
    title: post.title,
    description,
    openGraph: {
      type: "article",
      title: post.title,
      description,
      publishedTime: post.publishedAt?.toISOString(),
      ...(cover ? { images: [cover] } : {}),
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const cover = postCoverUrl(post);
  const more = (await listPublishedPosts(4)).filter((item) => item.id !== post.id).slice(0, 3);

  return (
    <ShopContainer>
      <article className="mx-auto max-w-3xl">
        <p className="mb-10 text-sm text-muted">
          <Link href="/blog" className="hover:text-gold-dark">
            Blog
          </Link>
          {post.category ? (
            <>
              <span className="mx-2">/</span>
              <Link
                href={`/blog?category=${encodeURIComponent(post.category)}`}
                className="hover:text-gold-dark"
              >
                {post.category}
              </Link>
            </>
          ) : null}
        </p>

        <header>
          <h1 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-5 text-xl leading-relaxed text-muted">{post.excerpt}</p>
          ) : null}
          <p className="mt-6 text-sm text-muted">
            {[post.authorName, formatPostDate(post.publishedAt), `${readingMinutes(post.body)} min read`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-8 h-px w-16 bg-gold" />
        </header>

        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="mt-10 w-full border border-line" />
        ) : null}

        <div className="mt-10">
          <Markdown source={post.body} />
        </div>

        <aside className="mt-16 border border-line bg-paper px-6 py-8 text-center">
          <p className="text-xs tracking-[0.2em] text-gold-dark uppercase">Adhva Academy</p>
          <p className="mt-3 font-serif text-2xl">Prepare with our courses and books</p>
          <Link
            href="/catalog"
            className="mt-6 inline-block border border-foreground px-6 py-3 text-sm tracking-wide hover:border-gold hover:text-gold-dark"
          >
            View catalogue
          </Link>
        </aside>
      </article>

      {more.length ? (
        <section className="mt-24">
          <div className="mb-10 flex items-end justify-between gap-6">
            <h2 className="font-serif text-3xl">More from the blog</h2>
            <Link href="/blog" className="text-sm text-muted hover:text-gold-dark">
              All articles
            </Link>
          </div>
          <PostGrid posts={more} />
        </section>
      ) : null}
    </ShopContainer>
  );
}
