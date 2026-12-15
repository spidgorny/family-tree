import { NextApiRequest, NextApiResponse } from "next";
import { getIronSession } from "iron-session";
import invariant from "tiny-invariant";
import { getDb } from "../../../lib/pg-sql/db-config";
import { cookies } from "next/headers";
import { ServerSession } from "../../../lib/use-client-session.tsx";

export async function getMySession(req: NextApiRequest, res: NextApiResponse) {
	invariant(process.env.IRON_PASSWORD, "IRON_PASSWORD is not defined");
	invariant(process.env.IRON_COOKIE_NAME, "IRON_COOKIE_NAME is not defined");
	const session = await getIronSession<ServerSession>(req, res, {
		password: process.env.IRON_PASSWORD,
		cookieName: process.env.IRON_COOKIE_NAME,
	});
	return session;
}

export async function getPageSession() {
	invariant(process.env.IRON_PASSWORD, "IRON_PASSWORD is not defined");
	invariant(process.env.IRON_COOKIE_NAME, "IRON_COOKIE_NAME is not defined");
	const session = await getIronSession<ServerSession>(await cookies(), {
		password: process.env.IRON_PASSWORD,
		cookieName: process.env.IRON_COOKIE_NAME,
	});
	// console.log("session", session);
	return session;
}

export async function getPersonByEmail(email: string) {
	const db = await getDb();
	return await db.people.selectOne({ email });
}

export async function getPersonById(id: string) {
	const db = await getDb();
	return await db.people.selectOne({ id });
}

const LOGIN_MAX_FAILURES = 5;

type LoginDb = Awaited<ReturnType<typeof getDb>>;

async function isLoginLocked(db: LoginDb, key: string): Promise<boolean> {
	// pg-promise's query() resolves to the rows array for SELECTs.
	const rows = (await db.query(
		'select locked_until from "family-tree".login_attempts where key = $1',
		[key],
	)) as unknown as Array<{ locked_until?: string }>;
	const lockedUntil = rows?.[0]?.locked_until;
	return !!lockedUntil && new Date(lockedUntil) > new Date();
}

async function recordLoginFailure(db: LoginDb, key: string) {
	await db.query(
		`insert into "family-tree".login_attempts (key, attempts, window_start, locked_until)
		 values ($1, 1, now(), null)
		 on conflict (key) do update set
			attempts = case when now() - login_attempts.window_start > interval '15 minutes' then 1 else login_attempts.attempts + 1 end,
			window_start = case when now() - login_attempts.window_start > interval '15 minutes' then now() else login_attempts.window_start end,
			locked_until = case
				when (case when now() - login_attempts.window_start > interval '15 minutes' then 1 else login_attempts.attempts + 1 end) >= $2
				then now() + interval '15 minutes'
				else login_attempts.locked_until end`,
		[key, LOGIN_MAX_FAILURES],
	);
}

async function clearLoginFailures(db: LoginDb, key: string) {
	await db.query('delete from "family-tree".login_attempts where key = $1', [
		key,
	]);
}

export default async function loginHandler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	const session = await getMySession(req, res);
	const emailRaw = req.body?.email;
	const dateOfBirth = req.body?.dateOfBirth;
	const parsedDob =
		typeof dateOfBirth === "string" ? new Date(dateOfBirth) : null;
	if (
		typeof emailRaw !== "string" ||
		!emailRaw.trim() ||
		!parsedDob ||
		isNaN(parsedDob.getTime())
	) {
		return res.status(400).json({ status: "login denied" });
	}
	const email = emailRaw.trim().toLowerCase();
	const dob = parsedDob.toISOString().substring(0, 10);
	const db = await getDb();
	const rateLimitKey = `email:${email}`;
	if (await isLoginLocked(db, rateLimitKey)) {
		return res.status(429).json({ status: "login denied" });
	}
	const rows = (await db.query(
		`select id, email from "family-tree".people
		 where lower(trim(email)) = $1 and bfdate = $2::date and alive = 1 limit 1`,
		[email, dob],
	)) as unknown as Array<{ id: string; email: string }>;
	const person = rows?.[0];
	if (person) {
		await clearLoginFailures(db, rateLimitKey);
		session.user = person.email;
		session.personId = person.id;
		await session.save();
		return res.status(200).json({ status: "ok" });
	}
	await recordLoginFailure(db, rateLimitKey);
	return res.status(400).json({ status: "login denied" });
}
