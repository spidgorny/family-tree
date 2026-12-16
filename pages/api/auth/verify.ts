import type { NextApiRequest, NextApiResponse } from "next";
import { getMySession, EMAIL_AUTH_VERSION } from "../../../lib/auth-session";
import {
	authOrigin,
	browserCookieValue,
	hashToken,
	isJsonSameOrigin,
} from "../../../lib/magic-link";
import { getDb } from "../../../lib/pg-sql/db-config";

export default async function verifyHandler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	res.setHeader("Cache-Control", "no-store");
	if (req.method !== "POST") {
		res.setHeader("Allow", "POST");
		return res.status(405).json({ status: "method not allowed" });
	}
	const token = req.body?.token;
	if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
		return res.status(400).json({ status: "invalid link" });
	}
	try {
		const origin = authOrigin();
		const browser = browserCookieValue(req, origin);
		if (!isJsonSameOrigin(req, origin) || !browser) {
			return res.status(400).json({ status: "invalid link" });
		}
		const db = await getDb();
		const rows = (await db.query(
			`WITH consumed AS (
			   DELETE FROM "family-tree".auth_tokens
			   WHERE token_hash = $1 AND browser_hash = $2 AND expires_at > now()
			   RETURNING person_id, email
			 )
			 SELECT a.person_id, a.email FROM consumed c
			 JOIN "family-tree".auth_accounts a ON a.person_id = c.person_id AND a.email = c.email AND a.enabled
			 JOIN "family-tree".people p ON p.id = a.person_id AND p.alive = 1`,
			[hashToken(token), hashToken(browser)],
		)) as unknown as Array<{ person_id: string; email: string }>;
		const account = rows[0];
		if (!account) return res.status(400).json({ status: "invalid link" });
		const session = await getMySession(req, res);
		session.user = account.email;
		session.personId = account.person_id;
		session.authVersion = EMAIL_AUTH_VERSION;
		await session.save();
		return res.status(200).json({ status: "ok" });
	} catch (error) {
		console.error("Sign-in verification failed", error);
		return res.status(503).json({ status: "unavailable" });
	}
}
