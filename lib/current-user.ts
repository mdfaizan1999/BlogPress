import { eq } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { getChatGPTUser, type ChatGPTUser } from "../app/chatgpt-auth";
import { getDb } from "../db";
import { users } from "../db/schema";

function handleFromEmail(email: string) {
  const base = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "writer";
  return `${base}-${crypto.randomUUID().slice(0, 5)}`;
}

function isConfiguredAdmin(email: string) {
  const value = (env as unknown as { ADMIN_EMAILS?: string }).ADMIN_EMAILS || "";
  return value.split(",").map((item) => item.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}

export async function requireApiUser() {
  const identity = await getChatGPTUser();
  if (!identity) return null;
  return ensureUser(identity);
}

export async function ensureUser(identity: ChatGPTUser) {
  const db = getDb();
  const existing = await db.select().from(users).where(eq(users.email, identity.email)).limit(1);
  if (existing[0]) {
    const role = isConfiguredAdmin(identity.email) ? "admin" as const : existing[0].role;
    if (existing[0].displayName !== identity.displayName || existing[0].role !== role) {
      await db.update(users).set({ displayName: identity.displayName, role, updatedAt: new Date().toISOString() }).where(eq(users.id, existing[0].id));
      return { ...existing[0], displayName: identity.displayName, role };
    }
    return existing[0];
  }

  const created = {
    id: crypto.randomUUID(),
    email: identity.email,
    displayName: identity.displayName,
    handle: handleFromEmail(identity.email),
    role: isConfiguredAdmin(identity.email) ? "admin" as const : "member" as const,
  };
  await db.insert(users).values(created);
  return (await db.select().from(users).where(eq(users.id, created.id)).limit(1))[0];
}
