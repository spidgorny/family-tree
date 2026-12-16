import { PropsWithChildren } from "react";
import type { Metadata } from "next";
import "../styles/globals.css";
import "bootstrap/dist/css/bootstrap.css";
import { PeopleList } from "./people-list";
import { LoginGuard, MainHeader } from "./header";
import { SearchContextProvider } from "./search-context";
import { I18nProvider } from "../lib/i18n-client";
import { createTranslator } from "../lib/i18n";
import { getServerLocale } from "../lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
	const t = createTranslator(await getServerLocale());
	return {
		title: {
			default: "Family Tree",
			template: "%s | Family Tree",
		},
		description: t("layout.siteDescription"),
		applicationName: "Family Tree",
		icons: [{ rel: "icon", url: "/favicon.ico" }],
	};
}

const CURRENT_YEAR = new Date().getFullYear();

export default async function RootLayout(props: PropsWithChildren) {
	const locale = await getServerLocale();
	const t = createTranslator(locale);
	return (
		<html lang={locale} data-bs-theme="light">
			<body>
				<I18nProvider initialLocale={locale}>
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
								{t("footer.copyright", { year: CURRENT_YEAR })}
							</span>
							<a
								href="https://github.com/spidgorny/family-tree"
								target="_blank"
								rel="noopener noreferrer"
								className="text-muted text-decoration-none small"
							>
								{t("footer.github")}
							</a>
						</div>
						</footer>
					</div>
				</SearchContextProvider>
				</I18nProvider>
			</body>
		</html>
	);
}
