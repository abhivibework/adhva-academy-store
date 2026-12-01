"use server";

import { access } from "fs/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PostSection } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { postPath, RESERVED_SLUGS, resourceTypeByLabel, SECTIONS } from "@/lib/sections";
import { uniqueSlug } from "@/lib/slug";
import { isBlobUrl, isStoredUpload, removeStoredUpload } from "@/lib/storage";
import { absoluteUploadPath } from "@/lib/uploads";

const postSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200),
  slug: z.string().trim().max(120).optional(),
  excerpt: z.string().trim().max(400, "Keep the summary under 400 characters."),
  body: z.string().trim().min(1, "Write the article before saving."),
  section: z.enum(PostSection),
  category: z.string().trim().max(60),
  authorName: z.string().trim().max(80),
  publishedAt: z.string().trim().optional(),
});

export type PostFormState = { error?: string } | null;

function parsePublishDate(value: string | undefined) {
  if (!value) return null;
  // The form sends a date (YYYY-MM-DD). Treat it as that day in India.
  const date = new Date(`${value}T09:00:00+05:30`);
  if (Number.isNaN(date.getTime())) throw new Error("Publish date is not valid.");
  return date;
}

function parsePostForm(formData: FormData) {
  const parsed = postSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") || undefined,
    excerpt: formData.get("excerpt") ?? "",
    body: formData.get("body"),
    section: formData.get("section") || "BLOG",
    category: formData.get("category") ?? "",
    authorName: formData.get("authorName") ?? "",
    publishedAt: formData.get("publishedAt") || undefined,
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Check the form.");
  }
  if (
    parsed.data.section === "RESOURCES" &&
    parsed.data.category &&
    !resourceTypeByLabel(parsed.data.category)
  ) {
    throw new Error("Choose a resource type.");
  }
  return {
    ...parsed.data,
    publishedAt: parsePublishDate(parsed.data.publishedAt),
    isPublished: formData.get("intent") === "publish",
  };
}

async function readCover(formData: FormData) {
  const value = String(formData.get("uploadedCover") ?? "").trim();
  if (!value) return null;
  if (!isStoredUpload(value, "covers")) throw new Error("Invalid upload.");
  if (isBlobUrl(value)) return value;
  try {
    await access(absoluteUploadPath(value));
  } catch {
    throw new Error("Uploaded image is missing. Try again.");
  }
  return value;
}

function revalidateBlog(post?: { section: PostSection; slug: string }) {
  revalidatePath("/admin");
  revalidatePath("/admin/blog");
  revalidatePath("/");
  for (const info of Object.values(SECTIONS)) revalidatePath(info.path, "layout");
  if (post) revalidatePath(postPath(post));
}

async function slugTaken(candidate: string, exceptId?: string) {
  if (RESERVED_SLUGS.has(candidate)) return true;
  const found = await prisma.post.findUnique({ where: { slug: candidate } });
  return Boolean(found && found.id !== exceptId);
}

export async function createPostAction(
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  await requireAdmin();
  let saved: { section: PostSection; slug: string };

  try {
    const data = parsePostForm(formData);
    const coverPath = await readCover(formData);
    const slug = await uniqueSlug(data.slug || data.title, (candidate) => slugTaken(candidate));
    saved = { section: data.section, slug };

    await prisma.post.create({
      data: {
        title: data.title,
        slug,
        excerpt: data.excerpt,
        body: data.body,
        section: data.section,
        category: data.category,
        authorName: data.authorName,
        coverPath,
        isPublished: data.isPublished,
        publishedAt: data.publishedAt ?? (data.isPublished ? new Date() : null),
      },
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save article." };
  }

  revalidateBlog(saved);
  redirect("/admin/blog");
}

export async function updatePostAction(
  postId: string,
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  await requireAdmin();
  const existing = await prisma.post.findUnique({ where: { id: postId } });
  if (!existing) return { error: "Article not found." };
  let saved: { section: PostSection; slug: string } = existing;

  try {
    const data = parsePostForm(formData);
    const coverPath = await readCover(formData);
    const removeCover = formData.get("removeCover") === "on";

    let slug = existing.slug;
    const requested = (data.slug || data.title).trim();
    if (requested && requested !== existing.slug) {
      slug = await uniqueSlug(requested, (candidate) => slugTaken(candidate, postId));
    }
    saved = { section: data.section, slug };

    const publishedAt =
      data.publishedAt ??
      (data.isPublished ? (existing.publishedAt ?? new Date()) : existing.publishedAt);

    await prisma.post.update({
      where: { id: postId },
      data: {
        title: data.title,
        slug,
        excerpt: data.excerpt,
        body: data.body,
        section: data.section,
        category: data.category,
        authorName: data.authorName,
        coverPath: coverPath ?? (removeCover ? null : existing.coverPath),
        isPublished: data.isPublished,
        publishedAt,
      },
    });

    if ((coverPath || removeCover) && existing.coverPath) {
      await removeStoredUpload(existing.coverPath);
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update article." };
  }

  revalidateBlog(existing);
  revalidateBlog(saved);
  redirect("/admin/blog");
}

export async function deletePostAction(postId: string) {
  await requireAdmin();
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return;
  await prisma.post.delete({ where: { id: postId } });
  if (post.coverPath) await removeStoredUpload(post.coverPath);
  revalidateBlog(post);
  redirect("/admin/blog");
}
