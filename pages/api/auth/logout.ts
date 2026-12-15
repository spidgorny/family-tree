import { NextApiRequest, NextApiResponse } from "next";
import { getMySession } from "../../../lib/auth-session";

export default async function logoutHandler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	const session = await getMySession(req, res);
	session.destroy();
	res.status(200).json({ status: "ok" });
}
