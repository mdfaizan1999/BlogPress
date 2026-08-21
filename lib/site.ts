export const SITE_URL = "https://blogpress.blog";
export const SITE_NAME = "BlogPress";

export function absoluteUrl(path = "/") {
  return new URL(path, SITE_URL).toString();
}

export function escapeXml(value: string) {
  return value.replace(/[<>&'\"]/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[character]!);
}
