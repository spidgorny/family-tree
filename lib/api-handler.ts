import { authCheck } from "./auth-check";
import { NextApiRequest, NextApiResponse } from "next";
import chalk from "chalk";

export async function handleGet(
	req: NextApiRequest,
	res: NextApiResponse,
	code: Function
) {
	try {
		await authCheck(req, res);
		const output = await code(req, res);
		return res.json(output);
	} catch (e) {
		// Log details server-side only; never leak stacks/messages to clients.
		console.error(chalk.red('API ERROR'), e);
		res.status(500).json({
			status: "error",
			message: "Internal server error",
		});
	}
}
