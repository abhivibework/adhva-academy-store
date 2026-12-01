import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { PostSection } from "@prisma/client";
import { EmptyState } from "@/components/EmptyState";
import { PostGrid } from "@/components/PostCard";
import { PageHeader, ShopContainer } from "@/components/ShopFrame";
import {
  formatPostDate,
  getPublishedPost,
  listCategories,
  listPublishedPosts,
  postCoverUrl,
  postSummary,
} from "@/lib/blog";
import { Markdown, readingMinutes } from "@/lib/markdown";
import { postPath, RESOURCE_TYPES, SECTIONS } from "@/lib/sections";

type Filter = { label: string; href: string; active: boolean };

function filtersFor(section: PostSection, categories: string[], active?: string): Filter[] {
  const base = SECTIONS[section].path;
  if (section === "RESOURCES") {
    return [
      { label: "All", href: base, active: !active },
      ...RESOURCE_TYPES.map((type) => ({
        label: type.label,
        href: `${base}/${type.slug}`,
        active: active === type.label,
      })),
    ];
  }
  if (categories.length < 2) return [];
  return [
    { label: "All", href: base, active: !active },
    ...categories.map((category) => ({
      label: category,
      href: `${base}?category=${encodeURIComponent(category)}`,
      active: active === category,
    })),
  ];
}

export function sectionMetadata(section: PostSection, category?: string): Metadata {
  const info = SECTIONS[section];
  return {
    title: category ? `${category} · ${info.label}` : info.label,
    description: info.description,
  };
}

export async function PostListPage({
  section,
  category,
}: {
  section: PostSection;
  category?: string;
}) {
  const info = SECTIONS[section];
  const [posts, categories] = await Promise.all([
    listPublishedPosts({ section, category }),
    section === "RESOURCES" ? Promise.resolve([]) : listCategories(section),
  ]);
  const filters = filtersFor(section, categories, category);

  return (
    <ShopContainer>
      <PageHeader
        eyebrow={category ? info.label : info.eyebrow}
        title={category ?? info.label}
        description={info.description}
      />

      {filters.length ? (
        <nav className="-mt-4 mb-12 flex flex-wrap gap-2 text-sm" aria-label="Filter">
          {filters.map((filter) => (
            <Link
              key={filter.href}
              href={filter.href}
              aria-current={filter.active ? "page" : undefined}
              className={`border px-3 py-1.5 ${
                filter.active
                  ? "border-foreground bg-foreground text-paper"
                  : "border-line hover:border-gold hover:text-gold-dark"
              }`}
            >
              {filter.label}
            </Link>
          ))}
        </nav>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          body="New articles from the institute will appear here soon."
        />
      ) : (
        <PostGrid posts={posts} />
      )}
    </ShopContainer>
  );
}

/** Loads a public article and makes sure it is shown under its own section's URL. */
async function loadPost(section: PostSection, slug: string) {
  const post = await getPublishedPost(slug);
  if (!post) notFound();
  if (post.section !== section) permanentRedirect(postPath(post));
  return post;
}

export async function postMetadata(slug: string): Promise<Metadata> {
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Not found" };
  const description = postSummary(post, 160);
  const cover = postCoverUrl(post);
  return {
    title: post.title,
    description,
    alternates: { canonical: postPath(post) },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      publishedTime: post.publishedAt?.toISOString(),
      ...(cover ? { images: [cover] } : {}),
    },
  };
}

export async function PostArticlePage({ section, slug }: { section: PostSection; slug: string }) {
  const post = await loadPost(section, slug);
  const info = SECTIONS[section];
  const cover = postCoverUrl(post);
  const more = (await listPublishedPosts({ section, take: 4 }))
    .filter((item) => item.id !== post.id)
    .slice(0, 3);
  const categoryHref =
    section === "RESOURCES"
      ? (() => {
          const type = RESOURCE_TYPES.find((item) => item.label === post.category);
          return type ? `${info.path}/${type.slug}` : null;
        })()
      : `${info.path}?category=${encodeURIComponent(post.category)}`;

  return (
    <ShopContainer>
      <article className="mx-auto max-w-3xl">
        <p className="mb-10 text-sm text-muted">
          <Link href={info.path} className="hover:text-gold-dark">
            {info.label}
          </Link>
          {post.category ? (
            <>
              <span className="mx-2">/</span>
              {categoryHref ? (
                <Link href={categoryHref} className="hover:text-gold-dark">
                  {post.category}
                </Link>
              ) : (
                <span>{post.category}</span>
              )}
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
            <h2 className="font-serif text-3xl">More in {info.label.toLowerCase()}</h2>
            <Link href={info.path} className="text-sm text-muted hover:text-gold-dark">
              View all
            </Link>
          </div>
          <PostGrid posts={more} />
        </section>
      ) : null}
    </ShopContainer>
  );
}
