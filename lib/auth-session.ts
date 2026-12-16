import { NextApiRequest, NextApiResponse } from "next";
import { getIronSession, type IronSession } from "iron-session";
import invariant from "tiny-invariant";
import { cookies } from "next/headers";
import { getDb } from "./pg-sql/db-config";
import { ServerSession } from "./use-client-session.tsx";

export const EMAIL_AUTH_VERSION = 2;

function discardLegacyIdentity(session: IronSession<ServerSession>) {
	if (session.authVersion !== EMAIL_AUTH_VERSION || !session.user || !session.personId) {
		delete session.user;
		delete session.personId;
	}
	return session;
}

export async function getMySession(req: NextApiRequest, res: NextApiResponse) {
	invariant(process.env.IRON_PASSWORD, "IRON_PASSWORD is not defined");
	invariant(process.env.IRON_COOKIE_NAME, "IRON_COOKIE_NAME is not defined");
	const session = await getIronSession<ServerSession>(req, res, {
		password: process.env.IRON_PASSWORD,
		cookieName: process.env.IRON_COOKIE_NAME,
	});
	return discardLegacyIdentity(session);
}

export async function getPageSession() {
	invariant(process.env.IRON_PASSWORD, "IRON_PASSWORD is not defined");
	invariant(process.env.IRON_COOKIE_NAME, "IRON_COOKIE_NAME is not defined");
	const session = await getIronSession<ServerSession>(await cookies(), {
		password: process.env.IRON_PASSWORD,
		cookieName: process.env.IRON_COOKIE_NAME,
	});
	return discardLegacyIdentity(session);
}

export async function getPersonById(id: string) {
	const db = await getDb();
	return await db.people.selectOne({ id });
}

export async function getSessionPerson(session: ServerSession) {
	if (session.personId) {
		return getPersonById(session.personId);
	}
	return null;
}
