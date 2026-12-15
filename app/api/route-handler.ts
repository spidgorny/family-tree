import { NextRequest, NextResponse } from "next/server";
import { getMySession, getPageSession } from "../../lib/auth-session";
import { API_ERROR_BODY } from "../../lib/common/api-error";
import invariant from "tiny-invariant";

export async function routeHandler(
	req: NextRequest,
	next: () => Promise<NextResponse>,
) {
	try {
		const startTime = Date.now();
		const session = await getPageSession();
		invariant(session, "No session");
		invariant(session.user, "No User. Please login");
		let res = await next();
		if (res.headers.get("content-type") === "application/json") {
			let originalResponse = await res.json();
			// console.log("response is json", originalResponse);
			const runtime = (Date.now() - startTime) / 1000;
			res = NextResponse.json(
				{ ...originalResponse, runtime },
				{ status: res.status, headers: res.headers },
			);
		}
		return res;
	} catch (err) {
		// Log details server-side only; never leak stacks/messages to clients.
		console.error("API ERROR", err);
		return NextResponse.json(API_ERROR_BODY, { status: 500 });
	}
}
