import axios from "axios";

/**
 * Uploads photos for a person via POST /api/s3/upload.
 * Returns the S3 keys of successfully stored files.
 * Throws when the server rejects the upload (e.g. validation errors).
 */
export async function uploadPersonPhotos(
	prefix: string,
	files: File[],
): Promise<string[]> {
	const formData = new FormData();
	formData.append("prefix", prefix);
	files.forEach((file) => formData.append("file", file));
	const res = await axios.post(`/api/s3/upload`, formData, {
		headers: {
			"Content-Type": "multipart/form-data",
		},
	});
	return (res.data?.results ?? []) as string[];
}

export function isSupportedPhoto(file: File): boolean {
	return (
		["image/jpeg", "image/png", "image/gif"].includes(file.type) ||
		/\.(jpe?g|png|gif)$/i.test(file.name)
	);
}
