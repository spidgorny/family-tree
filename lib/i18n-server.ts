import { cookies } from "next/headers";
import { createTranslator, isLocale, LOCALE_COOKIE, type Locale } from "./i18n";

/** Locale chosen by the client (cookie), English before first detection. */
export async function getServerLocale(): Promise<Locale> {
	const value = (await cookies()).get(LOCALE_COOKIE)?.value;
	return isLocale(value) ? value : "en";
}

export async function getTranslator() {
	return createTranslator(await getServerLocale());
}
