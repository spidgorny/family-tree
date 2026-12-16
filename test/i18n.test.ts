import { describe, expect, it } from "vitest";
import { createTranslator, detectLocale, messages } from "../lib/i18n";

describe("detectLocale", () => {
	it("prefers the first supported browser language", () => {
		expect(detectLocale(["uk-UA", "en-US"])).toBe("uk");
		expect(detectLocale(["ru-RU", "uk-UA"])).toBe("ru");
		expect(detectLocale(["de-DE", "fr-FR"])).toBe("en");
		expect(detectLocale("en-US")).toBe("en");
		expect(detectLocale(undefined)).toBe("en");
	});
});

describe("createTranslator", () => {
	it("looks up keys and interpolates variables", () => {
		const tEn = createTranslator("en");
		const tRu = createTranslator("ru");
		expect(tEn("header.signOut")).toBe("Sign Out");
		expect(tRu("header.signOut")).toBe("Выйти");
		expect(tRu("person.about", { name: "Яков" })).toContain("Яков");
		expect(tEn("no.such.key")).toBe("no.such.key");
	});
});

describe("dictionaries", () => {
	it("ru and uk have exactly the same keys as en", () => {
		const paths = (obj: unknown, prefix = ""): string[] =>
			typeof obj === "object" && obj !== null
				? Object.entries(obj).flatMap(([k, v]) =>
						paths(v, prefix ? `${prefix}.${k}` : k),
					)
				: [prefix];
		const enPaths = paths(messages.en).sort();
		expect(paths(messages.ru).sort()).toEqual(enPaths);
		expect(paths(messages.uk).sort()).toEqual(enPaths);
	});
});
