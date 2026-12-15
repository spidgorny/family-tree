import { useState } from "react";
import axios from "axios";
import { FileUploader } from "react-drag-drop-files";

export function DropArea(props: { prefix: string }) {
	const fileTypes = ["JPG", "PNG", "GIF"];
	const [files, setFiles] = useState<File | File[] | null>(null);

	const handleChange = (file: File | File[]) => {
		setFiles(file);
	};

	const onDrop = async (files: File | File[]) => {
		const aFiles = files instanceof File ? [files] : Array.from(files);
		let formData = new FormData();
		formData.append("prefix", props.prefix);
		aFiles.forEach((file) => {
			formData.append("file", file);
		});
		const res = await axios.post(`/api/s3/upload`, formData, {
			headers: {
				"Content-Type": "multipart/form-data"
			}
		});
	};

	return (
		<div className="bg-light py-3">
			<FileUploader
				classes="mx-auto"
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
