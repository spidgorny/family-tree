import { authCheck } from "./auth-check";
import { NextApiRequest, NextApiResponse } from "next";
import chalk from "chalk";
import { API_ERROR_BODY } from "./common/api-error";

export async function handleGet(
	req: NextApiRequest,
	res: NextApiResponse,
	code: (
		req: NextApiRequest,
		res: NextApiResponse,
	) => Promise<unknown> | unknown,
) {
	try {
		await authCheck(req, res);
		const output = await code(req, res);
		return res.json(output);
	} catch (e) {
		// Log details server-side only; never leak stacks/messages to clients.
		console.error(chalk.red('API ERROR'), e);
		res.status(500).json(API_ERROR_BODY);
	}
}
