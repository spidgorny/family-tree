import { NextApiRequest, NextApiResponse } from "next";
import { getMySession, getPersonById } from "../../../lib/auth-session";

export default async function me(req: NextApiRequest, res: NextApiResponse) {
	const session = await getMySession(req, res);
	const user = session.personId
		? await getPersonById(session.personId)
		: null;
	if (!user) {
		// Logged-out is a normal state, not a server error.
		return res.status(401).json({ user: null });
	}
	res.status(200).json({ user });
}
