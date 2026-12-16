import type { NextApiRequest, NextApiResponse } from "next";
import { handleGet } from "../../../lib/api-handler";
import { getPeopleData } from "../../../lib/people-data";

export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	return handleGet(req, res, async () => {
		const people = await getPeopleData();
		return { people };
	});
}
