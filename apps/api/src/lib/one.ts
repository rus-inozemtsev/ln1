/** The single row a query must return, e.g. from `insert().returning()`; throws when there is none. */
export function one<T>(rows: T[]): T {
  const [row] = rows;
  if (row === undefined) {
    throw new Error("Expected a row");
  }
  return row;
}
