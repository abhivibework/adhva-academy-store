import type { Metadata } from "next";
import Link from "next/link";
import { PostForm } from "@/components/admin/PostForm";
import { blobConfigured } from "@/lib/storage";

export const metadata: Metadata = {
  title: "New article",
};

export default function NewPostPage() {
  return (
    <div>
      <p className="text-sm">
        <Link href="/admin/blog" className="text-muted hover:text-gold-dark">
          ← Articles
        </Link>
      </p>
      <h1 className="mt-4 mb-10 font-serif text-4xl">New article</h1>
      <PostForm useBlob={blobConfigured()} />
    </div>
  );
}
