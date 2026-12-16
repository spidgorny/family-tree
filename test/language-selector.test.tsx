import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	locale: "en",
	user: undefined as { id: string } | undefined,
	setLocale: vi.fn(),
}));

vi.mock("../lib/i18n-client", () => ({
	useTranslation: () => ({
		locale: mocks.locale,
		setLocale: mocks.setLocale,
		t: (key: string) => key,
	}),
}));
vi.mock("../lib/use-client-session", () => ({
	useClientSession: () => ({ user: mocks.user, mutate: vi.fn() }),
}));
vi.mock("usehooks-ts", () => ({ useMediaQuery: () => true }));

import { MainHeader } from "../app/header";

describe("language selection", () => {
	beforeEach(() => {
		mocks.locale = "en";
		mocks.user = undefined;
	});

	it.each([false, true])(
		"shows three accessible flag buttons when signed in: %s",
		(signedIn) => {
			mocks.user = signedIn ? { id: "p1" } : undefined;
			mocks.locale = "uk";
			const html = renderToStaticMarkup(<MainHeader />);

			expect(html).not.toContain("<select");
			expect(html).toContain('aria-label="English" aria-pressed="false"');
			expect(html).toContain('aria-label="Русский" aria-pressed="false"');
			expect(html).toContain('aria-label="Українська" aria-pressed="true"');
			expect(html).toContain("🇬🇧");
			expect(html).toContain("🇷🇺");
			expect(html).toContain("🇺🇦");
		},
	);
});
