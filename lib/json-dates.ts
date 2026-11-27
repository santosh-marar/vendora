/**
 * JSON.stringify turns Date objects into ISO strings. This reviver turns them
 * back into Dates so code on both sides of the REST API keeps working with real
 * Date objects (the job superjson used to do with tRPC).
 */
const ISO_DATE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export function reviveDates(_key: string, value: unknown) {
  if (typeof value === "string" && ISO_DATE.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return value;
}
