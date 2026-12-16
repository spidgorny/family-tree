import type { NextApiRequest, NextApiResponse } from "next";
import { getDb } from "../../../lib/pg-sql/db-config";
import {
	authConfig,
	browserCookieName,
	browserCookieValue,
	hashToken,
	isJsonSameOrigin,
	newLoginToken,
	requestAddress,
	sendLoginEmail,
	withinRequestLimit,
} from "../../../lib/magic-link";

export default async function loginHandler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	res.setHeader("Cache-Control", "no-store");
	if (req.method !== "POST") {
		res.setHeader("Allow", "POST");
		return res.status(405).json({ status: "method not allowed" });
	}
	const email =
		typeof req.body?.email === "string"
			? req.body.email.trim().toLowerCase()
			: "";
	if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		return res.status(400).json({ status: "invalid request" });
	}

	try {
		const config = authConfig();
		if (!isJsonSameOrigin(req, config.origin)) {
			return res.status(403).json({ status: "invalid request" });
		}
		const address = requestAddress(req);
		const db = await getDb();
		await db.query(
			`DELETE FROM "family-tree".auth_request_limits WHERE window_start < now() - interval '1 day'`,
		);
		await db.query(
			`DELETE FROM "family-tree".auth_tokens WHERE expires_at < now() - interval '1 day'`,
		);
		if (!(await withinRequestLimit(db, `ip:${address}`, 30))) {
			return res.status(429).json({ status: "rate limited" });
		}
		const browser = browserCookieValue(req, config.origin) ?? newLoginToken();
		const secure = config.origin.startsWith("https:") ? "; Secure" : "";
		res.setHeader(
			"Set-Cookie",
			`${browserCookieName(config.origin)}=${browser}; HttpOnly; SameSite=Lax; Path=/; Max-Age=900${secure}`,
		);
		if (await withinRequestLimit(db, `email:${email}`, 3)) {
			const rows = (await db.query(
				`SELECT a.person_id, a.email FROM "family-tree".auth_accounts a
				 JOIN "family-tree".people p ON p.id = a.person_id
				 WHERE a.email = $1 AND a.enabled AND p.alive = 1`,
				[email],
			)) as unknown as Array<{ person_id: string; email: string }>;
			const account = rows[0];
			if (account) {
				const token = newLoginToken();
				await db.query(
					`INSERT INTO "family-tree".auth_tokens (token_hash, person_id, email, browser_hash, expires_at)
					 VALUES ($1, $2, $3, $4, now() + interval '15 minutes')`,
					[
						hashToken(token),
						account.person_id,
						account.email,
						hashToken(browser),
					],
				);
				try {
					await sendLoginEmail(config, account.email, token, req.body?.locale);
				} catch (error) {
					console.error("Failed to send sign-in email", error);
				}
			}
		}
		return res.status(202).json({ status: "accepted" });
	} catch (error) {
		console.error("Sign-in request failed", error);
		return res.status(503).json({ status: "unavailable" });
	}
}
