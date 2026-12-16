"use client";
import { useState } from "react";
import { FileUploader } from "react-drag-drop-files";
import { useFiles } from "./person-images.tsx";
import { uploadPersonPhotos } from "./upload-photos.ts";
import { useTranslation } from "../../../../lib/i18n-client";

export function DropArea(props: { prefix: string }) {
	const fileTypes = ["JPG", "PNG", "GIF"];
	const [files, setFiles] = useState<File | File[] | null>(null);
	const { mutate } = useFiles(props.prefix);
	const { t } = useTranslation();

	const handleChange = (file: File | File[]) => {
		setFiles(file);
	};

	const onDrop = async (files: File | File[]) => {
		const aFiles = files instanceof File ? [files] : Array.from(files);
		try {
			await uploadPersonPhotos(props.prefix, aFiles);
			await mutate();
		} catch (e) {
			console.error(e);
		}
	};

	return (
		<div className="bg-light py-3">
			<FileUploader
				classes="mx-auto"
				label={t("photo.uploadOrDrop")}
				uploadedLabel={t("photo.uploadedAnother")}
				hoverTitle={t("photo.dropToUpload")}
				handleChange={handleChange}
				name="file"
				types={fileTypes}
				multiple={true}
				onDrop={onDrop}
				onSelect={onDrop}
			/>
		</div>
	);
}
