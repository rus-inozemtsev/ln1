"use client";

import type { FocusEvent, KeyboardEvent } from "react";
import { useCallback } from "react";
import { useT } from "@/lib/i18n";

function blurOnEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === "Enter") {
    e.currentTarget.blur();
  }
}

/** A page's big title, edited in place: `onSave` gets the changed title on blur or Enter; cleared, it goes back. */
export function TitleInput({
  value,
  onSave,
}: {
  value: string;
  onSave: (title: string) => void;
}) {
  const t = useT();
  const onBlur = useCallback(
    (e: FocusEvent<HTMLInputElement>) => {
      const title = e.currentTarget.value.trim();
      if (!title) {
        e.currentTarget.value = value;
      } else if (title !== value) {
        onSave(title);
      }
    },
    [onSave, value]
  );
  return (
    <input
      aria-label={t("Title")}
      className="hover:bg-muted focus-visible:ring-ring -mx-1 rounded-md bg-transparent px-1 text-2xl font-semibold outline-none focus-visible:ring-2"
      defaultValue={value}
      onBlur={onBlur}
      onKeyDown={blurOnEnter}
    />
  );
}
