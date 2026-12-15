import { NextRequest, NextResponse } from "next/server";
import { getS3Storage } from "../../../../lib/S3Storage.ts";
import path from "path";
import { revalidatePath } from "next/cache";
import { routeHandler } from "../../route-handler.ts";
import { getPerson } from "../../../person/[id]/form-actions";
import { logChange } from "../../../../lib/change-log";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".gif"]);
const ALLOWED_MIME_TYPES = new Set([
	"image/jpeg",
	"image/png",
	"image/gif",
]);

export async function POST(req: NextRequest) {
	return routeHandler(req, async () => {
		const formData = await req.formData();
		const files = formData.getAll("file") as File[];
		const prefix = formData.get("prefix") as string;

		// Uploads must target a real person (prefix is the person id).
		const person = prefix ? await getPerson(prefix) : null;
		if (!person) {
			return NextResponse.json(
				{ status: "error", message: "Invalid person" },
				{ status: 400 },
			);
		}

		const storageFolder = process.env.STORAGE_FOLDER;
		const s3 = getS3Storage();

		const results = [] as string[];
		const errors = [] as string[];
		for (let file of files) {
			const basename = path.basename(file.name);
			try {
				const extension = path.extname(basename).toLowerCase();
				if (
					!ALLOWED_EXTENSIONS.has(extension) ||
					!ALLOWED_MIME_TYPES.has(file.type)
				) {
					errors.push(`${basename}: unsupported file type`);
					continue;
				}
				if (file.size > MAX_FILE_SIZE) {
					errors.push(
						`${basename}: file too large (max ${MAX_FILE_SIZE / 1024 / 1024}MB)`,
					);
					continue;
				}
				let Key = `${storageFolder}/${prefix}/${basename}`;
				await s3.put(Key, Buffer.from(await file.arrayBuffer()), file.type);
				results.push(Key);
				await logChange({
					personId: prefix,
					personName: person.fullname,
					action: "photo_upload",
					field: "photo",
					newValue: basename,
				});
			} catch (err) {
				console.error(err);
				errors.push(`${basename}: upload failed`);
			}
		}
		revalidatePath(`/person/${prefix}`);
		const hasErrors = errors.length > 0;
		return NextResponse.json(
			{
				status: hasErrors && results.length === 0 ? "error" : "ok",
				results,
				errors,
			},
			{ status: hasErrors && results.length === 0 ? 400 : 200 },
		);
	});
}
