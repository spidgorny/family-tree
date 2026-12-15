import { NextRequest, NextResponse } from "next/server";
import { routeHandler } from "../../route-handler.ts";
import { getPerson } from "../../../person/[id]/form-actions";

/**
 * Serves a person's main photo (stored as base64 in person.doc.preview).
 * Keeps multi-KB base64 strings out of page payloads; the chart <img> tags
 * reference this route instead of data: URLs.
 */
export async function GET(
	req: NextRequest,
	props: { params: Promise<{ id: string }> },
) {
	const params = await props.params;
	return routeHandler(req, async () => {
		const person = await getPerson(params.id);
		const preview = person?.doc?.preview;
		if (!preview) {
			return NextResponse.json(
				{ status: "error", message: "No photo" },
				{ status: 404 },
			);
		}
		const bytes = Buffer.from(preview, "base64");
		return new NextResponse(bytes, {
			headers: {
				"content-type": "image/png",
				"content-length": String(bytes.length),
				"cache-control": "private, max-age=86400",
			},
		});
	});
}
