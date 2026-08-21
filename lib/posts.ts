export function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function makeSlug(title: string) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 72) || "story";
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export function taxonomySlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60) || "ideas";
}

export function normalizeTags(value: unknown) {
  const source = Array.isArray(value) ? value.map(String) : typeof value === "string" ? value.split(",") : [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const item of source) {
    const name = item.trim().replace(/^#/, "").replace(/\s+/g, " ").slice(0, 30);
    const slug = taxonomySlug(name);
    if (!name || seen.has(slug)) continue;
    seen.add(slug); names.push(name);
    if (names.length === 5) break;
  }
  const slugs = names.map(taxonomySlug);
  return { names, slugs, display: names.join(", "), encoded: slugs.length ? `|${slugs.join("|")}|` : "" };
}

export function parseTags(value?: string | null) {
  return normalizeTags(value || "").names;
}

export function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

export function cleanExternalUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error("Enter a valid website URL, including https://"); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error("Only http:// or https:// website links are allowed");
  return url.toString().slice(0, 2048);
}

export function readingTime(wordCount: number) {
  return `${Math.max(1, Math.ceil(wordCount / 220))} min read`;
}
