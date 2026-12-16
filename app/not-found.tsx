import Link from "next/link";
import type { Metadata } from "next";
import { getTranslator } from "../lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslator();
	return { title: t("notFound.metaTitle") };
}

export default async function NotFound() {
	const t = await getTranslator();
	return (
		<main
			className="d-flex justify-content-center align-items-center px-3 py-5"
			style={{ minHeight: "60vh" }}
		>
			<div
				className="card shadow-sm text-center"
				style={{ maxWidth: 420, width: "100%" }}
			>
				<div className="card-body p-4 p-sm-5">
					<div style={{ fontSize: "2.5rem" }} aria-hidden="true">
						🌲
					</div>
					<h4 className="card-title mb-2">{t("notFound.title")}</h4>
					<p className="text-muted">
						{t("notFound.message")}
					</p>
					<Link href="/" className="btn btn-primary">
						{t("notFound.goHome")}
					</Link>
				</div>
			</div>
		</main>
	);
}
