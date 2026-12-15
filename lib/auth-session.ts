import { NextApiRequest, NextApiResponse } from "next";
import { getIronSession } from "iron-session";
import invariant from "tiny-invariant";
import { cookies } from "next/headers";
import { getDb } from "./pg-sql/db-config";
import { ServerSession } from "./use-client-session.tsx";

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

/** Resolve the signed-in person from a session (by personId, legacy email fallback). */
export async function getSessionPerson(session: ServerSession) {
	if (session.personId) {
		return getPersonById(session.personId);
	}
	if (session.user) {
		return getPersonByEmail(session.user);
	}
	return null;
}
