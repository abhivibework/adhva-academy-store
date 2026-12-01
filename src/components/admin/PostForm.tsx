"use client";

import { useActionState, useRef, useState } from "react";
import type { Post, PostSection } from "@prisma/client";
import {
  createPostAction,
  updatePostAction,
  type PostFormState,
} from "@/app/actions/admin-posts";
import { uploadAdminFile } from "@/lib/admin-upload-client";
import { Markdown, readingMinutes } from "@/lib/markdown";
import { RESOURCE_TYPES, SECTION_ORDER, SECTIONS } from "@/lib/sections";
import { COVER_MAX_BYTES, formatMaxSize } from "@/lib/upload-limits";

const fieldClass =
  "mt-2 w-full border border-line bg-paper px-3 py-2.5 outline-none focus:border-gold";
const labelClass = "text-xs tracking-[0.16em] text-muted uppercase";

type Tool = { label: string; title: string; before: string; after?: string; line?: boolean };

const tools: Tool[] = [
  { label: "H2", title: "Section heading", before: "## ", line: true },
  { label: "H3", title: "Sub-heading", before: "### ", line: true },
  { label: "B", title: "Bold", before: "**", after: "**" },
  { label: "I", title: "Italic", before: "*", after: "*" },
  { label: "• List", title: "Bulleted list", before: "- ", line: true },
  { label: "1. List", title: "Numbered list", before: "1. ", line: true },
  { label: "“ Quote", title: "Quote", before: "> ", line: true },
  { label: "Link", title: "Link", before: "[", after: "](https://)" },
  { label: "Image", title: "Image from a URL", before: "![Caption](https://", after: ")", line: true },
];

function toDateInput(date: Date | null | undefined) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
}

export function PostForm({ post, useBlob = false }: { post?: Post; useBlob?: boolean }) {
  const action = post ? updatePostAction.bind(null, post.id) : createPostAction;
  const [state, formAction, pending] = useActionState<PostFormState, FormData>(action, null);
  const [body, setBody] = useState(post?.body ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [section, setSection] = useState<PostSection>(post?.section ?? "BLOG");
  const [uploading, setUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState("Uploading image…");
  const [clientError, setClientError] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const busy = pending || uploading;

  function applyTool(tool: Tool) {
    const el = textarea.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end);
    const needsNewline = tool.line && start > 0 && body[start - 1] !== "\n";
    const prefix = `${needsNewline ? "\n" : ""}${tool.before}`;
    const insert = `${prefix}${selected}${tool.after ?? ""}`;
    const next = body.slice(0, start) + insert + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      // With a selection, jump past the closing marker; otherwise type inside it.
      const cursor =
        start + prefix.length + selected.length + (selected ? (tool.after?.length ?? 0) : 0);
      el.setSelectionRange(cursor, cursor);
    });
  }

  async function submit(formData: FormData) {
    setClientError(null);
    const cover = formData.get("cover");
    if (cover instanceof File && cover.size > COVER_MAX_BYTES) {
      setClientError(`Images must be ${formatMaxSize(COVER_MAX_BYTES)} or smaller.`);
      return;
    }
    if (cover instanceof File && cover.size > 0) {
      setUploading(true);
      try {
        const saved = await uploadAdminFile(cover, "covers", setUploadLabel, useBlob);
        formData.set("uploadedCover", saved.relative);
      } catch (error) {
        setClientError(error instanceof Error ? error.message : "Could not upload image.");
        setUploading(false);
        return;
      }
      setUploading(false);
    }
    formData.delete("cover");
    formAction(formData);
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <form action={submit} className="max-w-3xl space-y-6">
      <fieldset>
        <legend className={labelClass}>Section</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SECTION_ORDER.map((value) => (
            <label
              key={value}
              className={`cursor-pointer border px-4 py-2 text-sm ${
                section === value
                  ? "border-foreground bg-foreground text-paper"
                  : "border-line bg-paper hover:border-gold"
              }`}
            >
              <input
                type="radio"
                name="section"
                value={value}
                checked={section === value}
                onChange={() => setSection(value)}
                className="sr-only"
              />
              {SECTIONS[value].label}
            </label>
          ))}
        </div>
        <p className="mt-1 text-sm text-muted">
          Appears under {SECTIONS[section].path} on the site.
        </p>
      </fieldset>

      <label className="block">
        <span className={labelClass}>Title</span>
        <input
          name="title"
          required
          defaultValue={post?.title}
          placeholder="e.g. How to plan your KAS preparation in 6 months"
          className={`${fieldClass} font-serif text-xl`}
        />
      </label>

      <label className="block">
        <span className={labelClass}>Summary</span>
        <textarea
          name="excerpt"
          rows={2}
          maxLength={400}
          defaultValue={post?.excerpt}
          placeholder="One or two sentences shown on the blog list and in Google results. Taken from the article if left blank."
          className={fieldClass}
        />
      </label>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <span className={labelClass}>Article</span>
          <div className="flex text-sm">
            {(["write", "preview"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                aria-pressed={tab === value}
                className={`border border-line px-4 py-1.5 capitalize ${
                  tab === value ? "bg-foreground text-paper" : "bg-paper hover:text-gold-dark"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <div className={tab === "write" ? "" : "hidden"}>
          <div className="mt-2 flex flex-wrap gap-1 border border-b-0 border-line bg-[#f7f4ec] p-1.5">
            {tools.map((tool) => (
              <button
                key={tool.label}
                type="button"
                title={tool.title}
                onClick={() => applyTool(tool)}
                className="px-2.5 py-1 text-sm text-foreground/80 hover:bg-paper hover:text-gold-dark"
              >
                {tool.label}
              </button>
            ))}
          </div>
          <textarea
            ref={textarea}
            name="body"
            required
            rows={22}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={"Start writing…\n\n## A section heading\n\nA paragraph of text. Leave a blank line between paragraphs.\n\n- A bullet point\n- Another point"}
            className="w-full border border-line bg-paper px-4 py-3 font-mono text-sm leading-relaxed outline-none focus:border-gold"
          />
        </div>

        {tab === "preview" ? (
          <div className="mt-2 min-h-[24rem] border border-line bg-paper px-6 py-8">
            {body.trim() ? (
              <Markdown source={body} />
            ) : (
              <p className="text-muted">Nothing to preview yet.</p>
            )}
          </div>
        ) : null}

        <p className="mt-2 text-sm text-muted">
          {words} words · about {readingMinutes(body)} min read. Use{" "}
          <code>##</code> for headings, <code>**bold**</code>, <code>*italic*</code>,{" "}
          <code>- </code> for lists, <code>&gt; </code> for quotes and{" "}
          <code>[text](https://link)</code> for links.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {section === "RESOURCES" ? (
          <label className="block">
            <span className={labelClass}>Resource type</span>
            <select
              key="resource-type"
              name="category"
              defaultValue={
                RESOURCE_TYPES.some((type) => type.label === post?.category) ? post?.category : ""
              }
              className={fieldClass}
            >
              <option value="">General</option>
              {RESOURCE_TYPES.map((type) => (
                <option key={type.slug} value={type.label}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block">
            <span className={labelClass}>Category</span>
            <input
              key="category"
              name="category"
              defaultValue={post?.category}
              placeholder={
                section === "CURRENT_AFFAIRS"
                  ? "e.g. Karnataka, Economy, Monthly compilation"
                  : "e.g. KPSC, Study tips"
              }
              className={fieldClass}
            />
          </label>
        )}
        <label className="block">
          <span className={labelClass}>Author</span>
          <input
            name="authorName"
            defaultValue={post?.authorName}
            placeholder="Shown under the title (optional)"
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Slug</span>
          <input
            name="slug"
            defaultValue={post?.slug}
            placeholder="Generated from title if blank"
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Publish date</span>
          <input
            name="publishedAt"
            type="date"
            defaultValue={toDateInput(post?.publishedAt)}
            className={fieldClass}
          />
          <span className="mt-1 block text-sm text-muted">
            Blank means today when published. A future date schedules it.
          </span>
        </label>
      </div>

      <label className="block">
        <span className={labelClass}>Cover image</span>
        <input name="cover" type="file" accept="image/*" className="mt-2 w-full text-sm" />
        <p className="mt-1 text-sm text-muted">
          Optional. JPEG, PNG, WebP, or GIF. Maximum {formatMaxSize(COVER_MAX_BYTES)}.
        </p>
        {post?.coverPath ? (
          <div className="mt-3 flex items-end gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/media/post-cover/${post.id}`} alt="" className="h-28 w-44 object-cover" />
            <label className="flex items-center gap-2 text-sm">
              <input name="removeCover" type="checkbox" /> Remove image
            </label>
          </div>
        ) : null}
      </label>

      {clientError || state?.error ? (
        <p className="text-sm text-red-700">{clientError ?? state?.error}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <button
          type="submit"
          name="intent"
          value="publish"
          disabled={busy}
          className="bg-foreground px-6 py-3 text-sm tracking-wide text-paper hover:bg-gold-dark disabled:opacity-60"
        >
          {uploading ? uploadLabel : pending ? "Saving…" : post?.isPublished ? "Update article" : "Publish"}
        </button>
        <button
          type="submit"
          name="intent"
          value="draft"
          disabled={busy}
          className="border border-foreground px-6 py-3 text-sm tracking-wide hover:border-gold hover:text-gold-dark disabled:opacity-60"
        >
          {post?.isPublished ? "Unpublish (save as draft)" : "Save draft"}
        </button>
      </div>
    </form>
  );
}
