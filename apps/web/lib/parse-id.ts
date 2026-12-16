const MAX_INT = 2 ** 31 - 1;

/** Parses a database id from a URL. Returns null instead of letting the query fail. */
export function parseId(value: string) {
  const id = /^\d+$/.test(value) ? Number(value) : 0;
  return id > 0 && id <= MAX_INT ? id : null;
}
