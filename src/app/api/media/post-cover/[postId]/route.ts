import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isPublicPost } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import { isBlobUrl } from "@/lib/storage";
import { absoluteUploadPath } from "@/lib/uploads";

const TYPES: Record<string, string> = {
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ postId: string }> },
) {
  const { postId } = await context.params;
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post?.coverPath) {
    return NextResponse.json({ error: "No image." }, { status: 404 });
  }

  if (!isPublicPost(post)) {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
  }

  if (isBlobUrl(post.coverPath)) {
    return NextResponse.redirect(post.coverPath);
  }

  const filePath = absoluteUploadPath(post.coverPath);
  const info = await stat(filePath).catch(() => null);
  if (!info) {
    return NextResponse.json({ error: "Image missing." }, { status: 404 });
  }

  const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream<Uint8Array>;
  const ext = post.coverPath.split(".").pop()?.toLowerCase() ?? "";

  return new NextResponse(stream, {
    headers: {
      "Content-Type": TYPES[ext] ?? "image/jpeg",
      "Content-Length": String(info.size),
      "Cache-Control": "public, max-age=86400",
    },
  });
}
