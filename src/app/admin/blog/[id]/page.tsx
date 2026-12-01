import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeletePostButton } from "@/components/admin/DeletePostButton";
import { PostForm } from "@/components/admin/PostForm";
import { isPublicPost } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import { postPath } from "@/lib/sections";
import { blobConfigured } from "@/lib/storage";

export const metadata: Metadata = {
  title: "Edit article",
};

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) notFound();

  return (
    <div>
      <p className="text-sm">
        <Link href="/admin/blog" className="text-muted hover:text-gold-dark">
          ← Articles
        </Link>
      </p>
      <div className="mt-4 mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Edit article</h1>
          <p className="mt-2 text-muted">
            {isPublicPost(post) ? (
              <Link href={postPath(post)} className="hover:text-gold-dark">
                {postPath(post)} ↗
              </Link>
            ) : (
              `${postPath(post)} · not public yet`
            )}
          </p>
        </div>
        <DeletePostButton postId={post.id} title={post.title} />
      </div>
      <PostForm post={post} useBlob={blobConfigured()} />
    </div>
  );
}
