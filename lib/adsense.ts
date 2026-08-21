import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { adsenseConnections } from "../db/schema";

export const ADSENSE_SCOPE = "https://www.googleapis.com/auth/adsense.readonly";
export const ADSENSE_OAUTH_COOKIE = "blogpress_adsense_oauth";

type AdsenseEnv = {
  GOOGLE_ADSENSE_CLIENT_ID?: string;
  GOOGLE_ADSENSE_CLIENT_SECRET?: string;
  GOOGLE_ADSENSE_REDIRECT_URI?: string;
  ADSENSE_TOKEN_ENCRYPTION_KEY?: string;
};

export type AdsenseAccount = { name: string; displayName?: string; state?: string; pendingTasks?: string[] };
export type AdsenseAdClient = { name: string; productCode?: string; state?: string; reportingDimensionId?: string };
export type AdsenseAdUnit = { name: string; displayName?: string; state?: string; contentAdsSettings?: { size?: string; type?: string } };

type OAuthState = { state: string; verifier: string; userId: string; expiresAt: number };

async function config() {
  const { env } = await import("cloudflare:workers");
  const values = env as unknown as AdsenseEnv;
  return {
    clientId: values.GOOGLE_ADSENSE_CLIENT_ID?.trim() || "",
    clientSecret: values.GOOGLE_ADSENSE_CLIENT_SECRET?.trim() || "",
    redirectUri: values.GOOGLE_ADSENSE_REDIRECT_URI?.trim() || "",
    encryptionKey: values.ADSENSE_TOKEN_ENCRYPTION_KEY?.trim() || "",
  };
}

export async function adsenseConfiguration() {
  const values = await config();
  return {
    configured: Boolean(values.clientId && values.clientSecret && values.encryptionKey),
    redirectUriConfigured: Boolean(values.redirectUri),
  };
}

function base64UrlEncode(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function encryptionKeyBytes(value: string) {
  if (/^[0-9a-f]{64}$/i.test(value)) {
    return Uint8Array.from(value.match(/.{2}/g) || [], (pair) => Number.parseInt(pair, 16));
  }
  const bytes = base64UrlDecode(value);
  if (bytes.length !== 32) throw new Error("ADSENSE_TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  return bytes;
}

async function aesKey() {
  const value = (await config()).encryptionKey;
  if (!value) throw new Error("AdSense encryption is not configured.");
  return crypto.subtle.importKey("raw", encryptionKeyBytes(value), "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), new TextEncoder().encode(value));
  return `v1.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(cipher))}`;
}

export async function decryptSecret(value: string) {
  const [version, iv, cipher] = value.split(".");
  if (version !== "v1" || !iv || !cipher) throw new Error("Unsupported encrypted token format.");
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: base64UrlDecode(iv) }, await aesKey(), base64UrlDecode(cipher));
  return new TextDecoder().decode(clear);
}

export function randomOAuthValue(byteLength = 32) {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(byteLength)));
}

export async function pkceChallenge(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64UrlEncode(new Uint8Array(digest));
}

export async function sealOAuthState(payload: OAuthState) {
  return encryptSecret(JSON.stringify(payload));
}

export async function openOAuthState(value: string): Promise<OAuthState> {
  const payload = JSON.parse(await decryptSecret(value)) as OAuthState;
  if (!payload.state || !payload.verifier || !payload.userId || payload.expiresAt < Date.now()) {
    throw new Error("OAuth request expired or invalid.");
  }
  return payload;
}

export async function oauthRedirectUri(request: Request) {
  return (await config()).redirectUri || `${new URL(request.url).origin}/api/adsense/callback`;
}

export async function googleAuthorizationUrl(request: Request, state: string, challenge: string) {
  const values = await config();
  if (!values.clientId || !values.clientSecret || !values.encryptionKey) throw new Error("Google AdSense OAuth is not configured.");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", values.clientId);
  url.searchParams.set("redirect_uri", await oauthRedirectUri(request));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", ADSENSE_SCOPE);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url;
}

async function tokenRequest(parameters: URLSearchParams) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: parameters,
  });
  const body = await response.json() as { access_token?: string; refresh_token?: string; scope?: string; error?: string; error_description?: string };
  if (!response.ok || !body.access_token) throw new Error(body.error_description || body.error || "Google token exchange failed.");
  return body;
}

export async function exchangeAuthorizationCode(request: Request, code: string, verifier: string) {
  const values = await config();
  return tokenRequest(new URLSearchParams({
    client_id: values.clientId,
    client_secret: values.clientSecret,
    code,
    code_verifier: verifier,
    grant_type: "authorization_code",
    redirect_uri: await oauthRedirectUri(request),
  }));
}

export async function refreshAccessToken(refreshToken: string) {
  const values = await config();
  const token = await tokenRequest(new URLSearchParams({
    client_id: values.clientId,
    client_secret: values.clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  }));
  return token.access_token!;
}

async function googleGet<T>(path: string, accessToken: string) {
  const response = await fetch(`https://adsense.googleapis.com/v2/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
  });
  const body = await response.json() as T & { error?: { message?: string; status?: string } };
  if (!response.ok) throw new Error(body.error?.message || `AdSense API request failed (${response.status}).`);
  return body;
}

export async function fetchAdsenseInventory(accessToken: string) {
  const accountResponse = await googleGet<{ accounts?: AdsenseAccount[] }>("accounts?pageSize=100", accessToken);
  const accounts = accountResponse.accounts || [];
  const account = accounts.find((item) => item.state === "READY") || accounts[0] || null;
  if (!account) return { accounts, account: null, adClients: [], adClient: null, adUnits: [] };

  const adClientResponse = await googleGet<{ adClients?: AdsenseAdClient[] }>(`${account.name}/adclients?pageSize=10000`, accessToken);
  const adClients = adClientResponse.adClients || [];
  const adClient = adClients.find((item) => item.productCode === "AFC" && item.state === "READY")
    || adClients.find((item) => item.productCode === "AFC") || adClients[0] || null;
  if (!adClient) return { accounts, account, adClients, adClient: null, adUnits: [] };

  const adUnitResponse = await googleGet<{ adUnits?: AdsenseAdUnit[] }>(`${adClient.name}/adunits?pageSize=1000`, accessToken);
  const adUnits = (adUnitResponse.adUnits || []).filter((unit) => unit.state === "ACTIVE");
  return { accounts, account, adClients, adClient, adUnits };
}

type ReportResult = {
  headers?: Array<{ name?: string; type?: string; currencyCode?: string }>;
  totals?: { cells?: Array<{ value?: string }> };
  warnings?: string[];
};

export async function fetchEarningsSummary(accountName: string, accessToken: string) {
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 27);
  const url = new URL(`https://adsense.googleapis.com/v2/${accountName}/reports:generate`);
  for (const metric of ["ESTIMATED_EARNINGS", "PAGE_VIEWS", "CLICKS"]) url.searchParams.append("metrics", metric);
  url.searchParams.set("startDate.year", String(start.getUTCFullYear()));
  url.searchParams.set("startDate.month", String(start.getUTCMonth() + 1));
  url.searchParams.set("startDate.day", String(start.getUTCDate()));
  url.searchParams.set("endDate.year", String(end.getUTCFullYear()));
  url.searchParams.set("endDate.month", String(end.getUTCMonth() + 1));
  url.searchParams.set("endDate.day", String(end.getUTCDate()));
  const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" } });
  const report = await response.json() as ReportResult & { error?: { message?: string } };
  if (!response.ok) throw new Error(report.error?.message || "Unable to fetch AdSense earnings.");
  const values = report.totals?.cells || [];
  return {
    estimatedEarnings: values[0]?.value || "0",
    pageViews: values[1]?.value || "0",
    clicks: values[2]?.value || "0",
    currencyCode: report.headers?.[0]?.currencyCode || "",
    period: "Last 28 days",
    warnings: report.warnings || [],
  };
}

export async function fetchAdUnitCode(adUnitName: string, accessToken: string) {
  const result = await googleGet<{ adCode?: string }>(`${adUnitName}/adcode`, accessToken);
  return result.adCode || null;
}

export async function getAuthorAdCode(authorId: string) {
  try {
    const connection = (await getDb().select().from(adsenseConnections).where(eq(adsenseConnections.userId, authorId)).limit(1))[0];
    if (!connection?.automaticInsertion || !connection.selectedAdUnitName || connection.accountState !== "READY" || connection.adClientState !== "READY") return null;
    const refreshToken = await decryptSecret(connection.encryptedRefreshToken);
    const accessToken = await refreshAccessToken(refreshToken);
    return fetchAdUnitCode(connection.selectedAdUnitName, accessToken);
  } catch {
    return null;
  }
}

export async function revokeGoogleToken(refreshToken: string) {
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token: refreshToken }),
  });
}
