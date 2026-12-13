const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

/** Whether `value` can be a row id, so a malformed id is a 404 instead of a database error. */
export function isUuid(value: string) {
  return UUID_RE.test(value);
}
