import { createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import type { NextApiRequest } from "next";
import invariant from "tiny-invariant";
import { createTranslator, isLocale } from "./i18n";
import { getDb } from "./pg-sql/db-config";

type AuthDb = Awaited<ReturnType<typeof getDb>>;

export function hashToken(token: string): string {
	return createHash("sha256").update(token).digest("hex");
}

export function newLoginToken(): string {
	return randomBytes(32).toString("base64url");
}

export function authOrigin() {
	const appUrl = process.env.AUTH_APP_URL;
	invariant(appUrl, "AUTH_APP_URL is not defined");
	const parsed = new URL(appUrl);
	invariant(
		parsed.protocol === "https:" ||
			(parsed.protocol === "http:" &&
				["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)),
		"AUTH_APP_URL must use HTTPS except on localhost",
	);
	invariant(
		!parsed.username &&
			!parsed.password &&
			parsed.pathname === "/" &&
			!parsed.search &&
			!parsed.hash,
		"AUTH_APP_URL must be an origin",
	);
	return parsed.origin;
}

export function authConfig() {
	const apiKey = process.env.RESEND_API_KEY;
	const from = process.env.AUTH_FROM_EMAIL;
	invariant(apiKey, "RESEND_API_KEY is not defined");
	invariant(from, "AUTH_FROM_EMAIL is not defined");
	return { apiKey, from, origin: authOrigin() };
}

export function browserCookieName(origin: string): string {
	return origin.startsWith("https:")
		? "__Host-family-tree-auth"
		: "family-tree-auth-local";
}

export function browserCookieValue(
	req: NextApiRequest,
	origin: string,
): string | undefined {
	const value = req.cookies[browserCookieName(origin)];
	return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value)
		? value
		: undefined;
}

export function isJsonSameOrigin(req: NextApiRequest, origin: string): boolean {
	const contentType = req.headers["content-type"]
		?.split(";")[0]
		.trim()
		.toLowerCase();
	return (
		contentType === "application/json" &&
		(!req.headers.origin || req.headers.origin === origin) &&
		req.headers["sec-fetch-site"] !== "cross-site"
	);
}

export function requestAddress(req: NextApiRequest): string {
	const forwarded =
		process.env.VERCEL === "1"
			? req.headers["x-vercel-forwarded-for"]
			: undefined;
	const address =
		(typeof forwarded === "string"
			? forwarded.split(",")[0].trim()
			: undefined) ?? req.socket.remoteAddress;
	invariant(address && isIP(address), "Cannot determine request IP address");
	return address;
}

export async function withinRequestLimit(
	db: AuthDb,
	key: string,
	maximum: number,
): Promise<boolean> {
	const hashedKey = hashToken(key);
	const rows = (await db.query(
		`INSERT INTO "family-tree".auth_request_limits (key, attempts, window_start)
		 VALUES ($1, 1, now())
		 ON CONFLICT (key) DO UPDATE SET
		   attempts = CASE WHEN auth_request_limits.window_start <= now() - interval '15 minutes'
		     THEN 1 ELSE auth_request_limits.attempts + 1 END,
		   window_start = CASE WHEN auth_request_limits.window_start <= now() - interval '15 minutes'
		     THEN now() ELSE auth_request_limits.window_start END
		 RETURNING attempts`,
		[hashedKey],
	)) as unknown as Array<{ attempts: number }>;
	return rows[0].attempts <= maximum;
}

export async function sendLoginEmail(
	config: ReturnType<typeof authConfig>,
	email: string,
	token: string,
	locale: unknown,
): Promise<void> {
	const t = createTranslator(isLocale(locale) ? locale : "en");
	const url = `${config.origin}/#sign-in=${token}`;
	const response = await fetch("https://api.resend.com/emails", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${config.apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			from: config.from,
			to: [email],
			subject: t("auth.emailSubject"),
			text: t("auth.emailBody", { url }),
		}),
	});
	if (!response.ok) {
		throw new Error(`Resend request failed with status ${response.status}`);
	}
}
