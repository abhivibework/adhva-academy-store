import { PostListPage, sectionMetadata } from "@/components/PostViews";

export const metadata = sectionMetadata("BLOG");

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  return <PostListPage section="BLOG" category={category || undefined} />;
}
