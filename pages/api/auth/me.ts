import { NextApiRequest, NextApiResponse } from "next";
import { getMySession, getPersonByEmail, getPersonById } from "../../../lib/auth-session";

export default async function me(req: NextApiRequest, res: NextApiResponse) {
	const session = await getMySession(req, res);
	// Prefer the stable personId; fall back to email for cookies issued before it existed.
	const user = session.personId
		? await getPersonById(session.personId)
		: session.user
			? await getPersonByEmail(session.user)
			: null;
	if (!user) {
		// Logged-out is a normal state, not a server error.
		return res.status(401).json({ user: null });
	}
	res.status(200).json({ user });
}
