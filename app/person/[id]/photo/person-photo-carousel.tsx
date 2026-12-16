"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { PersonRowNormalized } from "../../../../test/types.ts";
import { useFiles } from "./person-images.tsx";
import { isSupportedPhoto, uploadPersonPhotos } from "./upload-photos.ts";
import { placeholderAvatar } from "../../../../lib/common/placeholder-avatar.ts";
import { setDefaultPhoto } from "../form-actions.ts";
import { useRouter } from "next/navigation";
import { useTranslation } from "../../../../lib/i18n-client";

interface Slide {
	key: string;
	kind: "preview" | "s3" | "noface";
	fileName?: string;
	src: string;
	alt: string;
}

export function PersonPhotoCarousel(props: {
	person: PersonRowNormalized;
	width?: number;
	canUpload?: boolean;
}) {
	const { person } = props;
	const { t } = useTranslation();
	const width = props.width ?? 256;
	const { data: s3Files, mutate, isLoading } = useFiles(person.id);
	const [index, setIndex] = useState(0);
	const [dragActive, setDragActive] = useState(false);
	const [uploading, setUploading] = useState(false);
	const [uploadError, setUploadError] = useState<string | null>(null);
	const dragCounter = useRef(0);
	const prevKeysRef = useRef<string[] | null>(null);
	const initializedRef = useRef(false);

	const slides = useMemo<Slide[]>(() => {
		const result: Slide[] = [];
		if (person.doc?.preview) {
			result.push({
				key: `preview:${person.id}`,
				kind: "preview",
				src: `/api/photo/${person.id}`,
				alt: `${person.fullname} photo`,
			});
		}
		for (const x of s3Files) {
			const parts = x.key.split("/");
			const folder = parts[parts.length - 2];
			const fileName = parts[parts.length - 1];
			result.push({
				key: x.key,
				kind: "s3",
				fileName,
				src: `/api/s3/${folder}/${encodeURIComponent(fileName)}`,
				alt: fileName,
			});
		}
		if (result.length === 0) {
			return [
				{
					key: "noface",
					kind: "noface",
					src: placeholderAvatar(person.sex),
					alt: t("photo.noPhoto"),
				},
			];
		}
		// The chosen default photo (♥) is shown first.
		const defaultIdx = result.findIndex(
			(s) => s.kind === "s3" && s.fileName === person.doc?.defaultS3File,
		);
		if (defaultIdx > 0) {
			return [
				result[defaultIdx],
				...result.filter((_, i) => i !== defaultIdx),
			];
		}
		return result;
	}, [person, s3Files, t]);

	// Keep the current slide valid, and jump to a newly uploaded photo.
	// The initial SWR load must not count as "new" photos, so only start
	// jump-tracking once the first fetch has completed.
	useEffect(() => {
		const keys = slides.map((s) => s.key);
		if (!initializedRef.current) {
			if (!isLoading) {
				prevKeysRef.current = keys;
				initializedRef.current = true;
			}
			return;
		}
		const prevKeys = prevKeysRef.current ?? [];
		prevKeysRef.current = keys;
		const newKey = keys.find((k) => !prevKeys.includes(k));
		if (newKey) {
			setIndex(keys.indexOf(newKey));
		} else {
			setIndex((i) => Math.min(i, Math.max(0, slides.length - 1)));
		}
	}, [slides, isLoading]);

	const goTo = (i: number) =>
		setIndex(((i % slides.length) + slides.length) % slides.length);

	const router = useRouter();
	const [settingDefault, setSettingDefault] = useState(false);
	const active = slides[index];
	// Slides are ordered default-first, so slide 0 is the default photo.
	const isDefault = active?.key === slides[0]?.key;
	const heartDisabled =
		settingDefault ||
		active?.kind === "noface" ||
		(active?.kind === "preview" && !person.doc?.defaultS3File);
	const onHeartClick = async () => {
		if (heartDisabled || !active) return;
		setSettingDefault(true);
		try {
			const fileName =
				active.kind === "s3" && !isDefault ? (active.fileName ?? null) : null;
			await setDefaultPhoto(person.id, fileName);
			// The chosen photo becomes slide 0 after refresh; stay on it.
			setIndex(0);
			router.refresh();
		} catch (e) {
			console.error(e);
		} finally {
			setSettingDefault(false);
		}
	};

	const handleFiles = async (fileList: FileList | File[]) => {
		const accepted = [...fileList].filter(isSupportedPhoto);
		if (accepted.length === 0) {
			setUploadError(
				t("photo.onlyImages"),
			);
			return;
		}
		setUploadError(null);
		setUploading(true);
		try {
			await uploadPersonPhotos(person.id, accepted);
			await mutate();
		} catch (e) {
			console.error(e);
			setUploadError(t("photo.uploadFailed"));
		} finally {
			setUploading(false);
		}
	};

	return (
		<div style={{ width, maxWidth: "100%", marginInline: "auto" }}>
			<div
				role="region"
				aria-roledescription="carousel"
				aria-label={`${person.fullname} photos`}
				className="position-relative rounded border bg-light overflow-hidden"
				style={{
					width,
					height: width,
					maxWidth: "100%",
					outline: dragActive ? "3px dashed #0d6efd" : undefined,
					outlineOffset: dragActive ? -6 : undefined,
				}}
				onDragEnter={(e) => {
					if (!props.canUpload) return;
					e.preventDefault();
					dragCounter.current += 1;
					setDragActive(true);
				}}
				onDragLeave={(e) => {
					if (!props.canUpload) return;
					dragCounter.current -= 1;
					if (dragCounter.current <= 0) {
						dragCounter.current = 0;
						setDragActive(false);
					}
				}}
				onDragOver={(e) => {
					if (props.canUpload) e.preventDefault();
				}}
				onDrop={(e) => {
					if (!props.canUpload) return;
					e.preventDefault();
					dragCounter.current = 0;
					setDragActive(false);
					if (e.dataTransfer.files.length > 0) {
						void handleFiles(e.dataTransfer.files);
					}
				}}
			>
				<Image
					src={slides[index].src}
					alt={slides[index].alt}
					width={width}
					height={width}
					className="w-100 h-100 object-fit-contain"
					priority={index === 0}
					// Slides come from auth-gated routes (/api/photo, /api/s3);
					// the image optimizer fetches without the session cookie.
					unoptimized
				/>
				{active?.kind !== "noface" && (
					<button
						type="button"
						className={`btn btn-light border btn-sm position-absolute top-0 end-0 m-2 rounded-circle px-2 ${
							isDefault ? "text-danger" : "text-secondary"
						}`}
						style={{ zIndex: 6 }}
						aria-label={
							isDefault ? t("photo.defaultPhoto") : t("photo.setAsDefault")
						}
						title={isDefault ? t("photo.defaultPhoto") : t("photo.setAsDefault")}
						disabled={heartDisabled}
						onClick={onHeartClick}
					>
						{isDefault ? "♥" : "♡"}
					</button>
				)}
				{dragActive && (
					<div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-75">
						<span className="fw-bold text-primary">
							{t("photo.dropToUpload")}
						</span>
					</div>
				)}
				{uploading && (
					<div className="position-absolute top-0 start-0 p-2">
						<span className="badge bg-primary">{t("photo.uploading")}</span>
					</div>
				)}
				{slides.length > 1 && (
					<>
						<button
							type="button"
							className="btn btn-light border btn-sm position-absolute top-50 start-0 translate-middle-y ms-1 rounded-circle px-2"
							aria-label={t("photo.previousPhoto")}
							onClick={() => goTo(index - 1)}
						>
							‹
						</button>
						<button
							type="button"
							className="btn btn-light border btn-sm position-absolute top-50 end-0 translate-middle-y me-1 rounded-circle px-2"
							aria-label={t("photo.nextPhoto")}
							onClick={() => goTo(index + 1)}
						>
							›
						</button>
						<div className="position-absolute bottom-0 start-50 translate-middle-x d-flex gap-1 pb-1">
							{slides.map((s, i) => (
								<button
									key={s.key}
									type="button"
									className="btn p-0 rounded-circle border"
									style={{
										width: 10,
										height: 10,
										backgroundColor:
											i === index ? "#0d6efd" : "#fff",
									}}
									aria-label={t("photo.goToPhoto", { n: i + 1 })}
									aria-current={i === index || undefined}
									onClick={() => goTo(i)}
								/>
							))}
						</div>
					</>
				)}
			</div>
			{uploadError && (
				<div className="alert alert-danger py-1 px-2 mt-2 mb-0 small" role="alert">
					{uploadError}
				</div>
			)}
		</div>
	);
}
