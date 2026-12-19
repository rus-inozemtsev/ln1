// Optional text fields of a body: undefined (left out of a PATCH) stays undefined, blank becomes null.

/** Plain text, such as a description typed in a form: trimmed. */
export function textOrNull(value: string | undefined) {
  return value === undefined ? undefined : value.trim() || null;
}

/** An editor's content, kept as typed: trimming an autosave would take back what the user just typed. */
export function contentOrNull(value: string | undefined) {
  if (value === undefined) {
    return;
  }
  return value.trim() ? value : null;
}
