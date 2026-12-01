import { cache } from "react";
import type { Post, PostSection } from "@prisma/client";
import { markdownToPlainText } from "@/lib/markdown";
import { prisma } from "@/lib/prisma";

export function isPublicPost(post: Pick<Post, "isPublished" | "publishedAt">) {
  return post.isPublished && Boolean(post.publishedAt) && post.publishedAt! <= new Date();
}

export async function listPublishedPosts({
  section,
  category,
  take,
}: { section?: PostSection; category?: string; take?: number } = {}) {
  try {
    return await prisma.post.findMany({
      where: {
        isPublished: true,
        publishedAt: { lte: new Date() },
        ...(section ? { section } : {}),
        ...(category ? { category } : {}),
      },
      orderBy: { publishedAt: "desc" },
      take,
    });
  } catch {
    return [];
  }
}

export async function listCategories(section: PostSection) {
  try {
    const rows = await prisma.post.findMany({
      where: { section, isPublished: true, publishedAt: { lte: new Date() }, NOT: { category: "" } },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    });
    return rows.map((row) => row.category);
  } catch {
    return [];
  }
}

export const getPublishedPost = cache(async (slug: string) => {
  const post = await prisma.post.findUnique({ where: { slug } });
  return post && isPublicPost(post) ? post : null;
});

export function postSummary(post: Pick<Post, "excerpt" | "body">, length = 180) {
  if (post.excerpt.trim()) return post.excerpt.trim();
  const text = markdownToPlainText(post.body);
  return text.length > length ? `${text.slice(0, length).replace(/\s+\S*$/, "")}…` : text;
}

export function postCoverUrl(post: Pick<Post, "id" | "coverPath">) {
  return post.coverPath ? `/api/media/post-cover/${post.id}` : null;
}

export function formatPostDate(date: Date | null) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}
