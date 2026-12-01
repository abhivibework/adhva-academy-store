import { upload } from "@vercel/blob/client";
import { CHUNK_SIZE_BYTES } from "@/lib/upload-limits";

function newUploadId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function postChunk(
  file: File,
  kind: "covers" | "files",
  uploadId: string,
  chunkIndex: number,
  chunkCount: number,
  blob: Blob,
) {
  const params = new URLSearchParams({
    kind,
    uploadId,
    chunkIndex: String(chunkIndex),
    chunkCount: String(chunkCount),
    fileName: file.name,
    fileType: file.type,
    totalSize: String(file.size),
  });

  let lastError = "Could not upload file.";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`/api/admin/uploads?${params}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/octet-stream" },
      body: blob,
    });
    const payload = (await response.json().catch(() => null)) as
      | { relative?: string; originalName?: string; error?: string; done?: boolean }
      | null;
    if (response.ok) return payload;
    lastError = payload?.error ?? lastError;
  }
  throw new Error(lastError);
}

export async function uploadAdminFile(
  file: File,
  kind: "covers" | "files",
  onProgress: (label: string) => void,
  useBlob: boolean,
) {
  const label = kind === "covers" ? "cover" : "file";
  if (useBlob) {
    onProgress(`Uploading ${label}…`);
    const blob = await upload(`${kind}/${file.name}`, file, {
      access: kind === "covers" ? "public" : "private",
      handleUploadUrl: "/api/admin/blob",
      clientPayload: JSON.stringify({ kind }),
      multipart: file.size > 8 * 1024 * 1024,
      onUploadProgress({ percentage }) {
        onProgress(`Uploading ${label} ${Math.min(99, Math.round(percentage))}%…`);
      },
    });
    return { relative: blob.url, originalName: file.name };
  }

  const uploadId = newUploadId();
  const chunkCount = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));
  let saved: { relative?: string; originalName?: string } | null = null;

  for (let index = 0; index < chunkCount; index += 1) {
    onProgress(
      chunkCount === 1
        ? `Uploading ${label}…`
        : `Uploading ${label} ${index + 1}/${chunkCount}…`,
    );
    const blob = file.slice(index * CHUNK_SIZE_BYTES, Math.min(file.size, (index + 1) * CHUNK_SIZE_BYTES));
    saved = await postChunk(file, kind, uploadId, index, chunkCount, blob);
  }

  if (!saved?.relative) {
    throw new Error("Upload did not finish. Try again.");
  }
  return { relative: saved.relative, originalName: saved.originalName ?? file.name };
}
