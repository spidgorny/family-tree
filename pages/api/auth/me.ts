import { NextApiRequest, NextApiResponse } from "next";
import { getMySession, getPersonByEmail, getPersonById } from "./login";
import invariant from "tiny-invariant";

export default async function me(req: NextApiRequest, res: NextApiResponse) {
	const session = await getMySession(req, res);
	invariant(session, "Access denied. No session.");
	// Prefer the stable personId; fall back to email for cookies issued before it existed.
	const user = session.personId
		? await getPersonById(session.personId)
		: session.user
			? await getPersonByEmail(session.user)
			: null;
	invariant(user, "Access denied. No user.");
	res.status(200).json({ user });
}
