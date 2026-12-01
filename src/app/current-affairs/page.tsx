import { PostListPage, sectionMetadata } from "@/components/PostViews";

export const metadata = sectionMetadata("CURRENT_AFFAIRS");

export default async function CurrentAffairsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  return <PostListPage section="CURRENT_AFFAIRS" category={category || undefined} />;
}
