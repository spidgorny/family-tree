import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Page not found",
};

export default function NotFound() {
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
					<h4 className="card-title mb-2">404 — Page not found</h4>
					<p className="text-muted">
						The page you&apos;re looking for doesn&apos;t exist or has moved.
					</p>
					<Link href="/" className="btn btn-primary">
						Go to home
					</Link>
				</div>
			</div>
		</main>
	);
}
