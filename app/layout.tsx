import { PropsWithChildren } from "react";
import type { Metadata } from "next";
import "../styles/globals.css";
import "bootstrap/dist/css/bootstrap.css";
import { PeopleList } from "./people-list";
import { LoginGuard, MainHeader } from "./header";
import { SearchContextProvider } from "./search-context";

export const metadata: Metadata = {
	title: {
		default: "Family Tree",
		template: "%s | Family Tree",
	},
	description:
		"The Pidgornyy/Sigayeva family tree — ancestors and descendants, photos, and family history.",
	applicationName: "Family Tree",
	icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const CURRENT_YEAR = new Date().getFullYear();

export default function RootLayout(props: PropsWithChildren) {
	return (
		<html lang="en" data-bs-theme="light">
			<body>
				<SearchContextProvider>
					<div
						className="d-flex flex-column app-shell"
						style={{ minHeight: "100dvh" }}
					>
						<MainHeader />
						<div
							className="container-fluid d-flex flex-column flex-grow-1"
							style={{ minHeight: 0 }}
						>
							<LoginGuard>
								<div className="row flex-grow-1" style={{ minHeight: 0 }}>
									<PeopleList />
									<div className="col-12 col-md-9 app-content-col">
										{props.children}
									</div>
								</div>
							</LoginGuard>
						</div>
					<footer className="border-top mt-4 py-3">
						<div className="container-fluid d-flex flex-wrap justify-content-between align-items-center gap-2">
							<span className="text-muted small">
								© {CURRENT_YEAR} Family Tree — Pidgornyy/Sigayeva family
								history
							</span>
							<a
								href="https://github.com/spidgorny/family-tree"
								target="_blank"
								rel="noopener noreferrer"
								className="text-muted text-decoration-none small"
							>
								GitHub ↗
							</a>
						</div>
						</footer>
					</div>
				</SearchContextProvider>
			</body>
		</html>
	);
}
