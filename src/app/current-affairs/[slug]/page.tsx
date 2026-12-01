import type { Metadata } from "next";
import { PostArticlePage, postMetadata } from "@/components/PostViews";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return postMetadata((await params).slug);
}

export default async function CurrentAffairsPostPage({ params }: Props) {
  return <PostArticlePage section="CURRENT_AFFAIRS" slug={(await params).slug} />;
}
