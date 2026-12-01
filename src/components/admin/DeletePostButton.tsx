"use client";

import { deletePostAction } from "@/app/actions/admin-posts";
import { SubmitButton } from "@/components/admin/SubmitButton";

export function DeletePostButton({ postId, title }: { postId: string; title: string }) {
  return (
    <form
      action={deletePostAction.bind(null, postId)}
      onSubmit={(event) => {
        if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <SubmitButton pendingLabel="Deleting…">Delete</SubmitButton>
    </form>
  );
}
