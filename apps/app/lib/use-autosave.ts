"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Debounced save of editor Markdown: `onChange` goes to the editor, `ref` to its wrapper. Saves a second
 * after typing stops or when focus leaves the wrapper; untouched content is never saved.
 */
export function useAutosave(save: (markdown: string) => void) {
  const ref = useRef<HTMLDivElement>(null);
  // Unsaved Markdown; null when nothing is pending.
  const draft = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const markdown = draft.current;
    draft.current = null;
    if (markdown !== null) {
      save(markdown);
    }
  }, [save]);

  // A focusout listener rather than onBlur: the wrapper div is not itself interactive.
  useEffect(() => {
    const box = ref.current;
    const onFocusOut = (e: FocusEvent) => {
      if (
        !(e.relatedTarget instanceof Node && box?.contains(e.relatedTarget))
      ) {
        flush();
      }
    };
    box?.addEventListener("focusout", onFocusOut);
    return () => box?.removeEventListener("focusout", onFocusOut);
  }, [flush]);

  const onChange = useCallback(
    (markdown: string) => {
      draft.current = markdown;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 1000);
    },
    [flush]
  );

  return { ref, onChange };
}
