import type { Metadata } from "next";
import {
  PostArticlePage,
  PostListPage,
  postMetadata,
  sectionMetadata,
} from "@/components/PostViews";
import { resourceTypeBySlug } from "@/lib/sections";

type Props = { params: Promise<{ slug: string }> };

// /resources/mcqs, /resources/pyqs, … are listing pages (same URLs as the .in
// site). Any other slug is a single resource article.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const type = resourceTypeBySlug(slug);
  return type ? sectionMetadata("RESOURCES", type.label) : postMetadata(slug);
}

export default async function ResourcePage({ params }: Props) {
  const { slug } = await params;
  const type = resourceTypeBySlug(slug);
  if (type) return <PostListPage section="RESOURCES" category={type.label} />;
  return <PostArticlePage section="RESOURCES" slug={slug} />;
}
