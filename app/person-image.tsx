"use client";
import { PersonRowNormalized } from "../test/types.ts";
import Image from "next/image";
import { useFiles } from "./person/[id]/photo/person-images.tsx";
import { placeholderAvatar } from "../lib/common/placeholder-avatar.ts";
import { useTranslation } from "../lib/i18n-client";

export function PersonImage({
	person,
	width,
}: {
	person: PersonRowNormalized;
	width?: number;
}) {
	const { t } = useTranslation();
	const { data: currentPhotos } = useFiles(person.id);

	if (currentPhotos.length > 0) {
		const x =
			currentPhotos.find(
				(f) =>
					person.doc?.defaultS3File &&
					f.key.endsWith(`/${person.doc.defaultS3File}`),
			) ?? currentPhotos[0];
		const [_, folder, fileName] = x?.key?.split("/");
		return (
			<Image
				src={`/api/s3/${folder}/${fileName}`}
				width={width ?? 64}
				height={width ?? 64}
				alt={x.key}
				className="mw-100 h-auto object-fit-contain"
				// /api/s3 is auth-gated; the optimizer fetches without the
				// session cookie and fails, so load directly in the browser.
				unoptimized
			/>
		);
	}

	return (
		<div>
			{person.doc?.preview ? (
				// eslint-disable-next-line @next/next/no-img-element -- data URL; object-fit avoids aspect distortion
				<img
					src={`data:image/png;base64,${person.doc.preview}`}
					width={width ?? 64}
					height={width ?? 64}
					alt={t("photo.face")}
					className="rounded-circle"
					style={{ objectFit: "cover" }}
				/>
			) : (
				<Image
					src={placeholderAvatar(person.sex)}
					width={width ?? 64}
					height={width ?? 64}
					alt={t("photo.noPhoto")}
				/>
			)}
		</div>
	);
}
