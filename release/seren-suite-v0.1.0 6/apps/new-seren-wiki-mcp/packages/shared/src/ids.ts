export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function stableId(...parts: string[]): string {
  return parts.map(part => slugify(part)).filter(Boolean).join("__");
}
