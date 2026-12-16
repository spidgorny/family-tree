"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
	createTranslator,
	detectLocale,
	isLocale,
	LOCALE_COOKIE,
	type Locale,
	type TranslateFn,
} from "./i18n";

interface I18nContextValue {
	locale: Locale;
	setLocale: (locale: Locale) => void;
	t: TranslateFn;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider(props: {
	initialLocale: Locale;
	children: ReactNode;
}) {
	const [locale, setLocaleState] = useState<Locale>(props.initialLocale);
	const router = useRouter();

	const setLocale = useCallback(
		(next: Locale) => {
			setLocaleState(next);
			try {
				localStorage.setItem(LOCALE_COOKIE, next);
			} catch {
				// storage unavailable (private mode); cookie below still works
			}
			document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
			// Re-render server components in the new language.
			router.refresh();
		},
		[router],
	);

	// First visit (no stored choice): auto-detect from browser languages.
	// Deferred to the next frame so first client render matches the
	// server-rendered locale (no hydration mismatch).
	useEffect(() => {
		const raf = requestAnimationFrame(() => {
			let stored: string | null = null;
			try {
				stored = localStorage.getItem(LOCALE_COOKIE);
			} catch {
				// ignore
			}
			if (isLocale(stored)) {
				if (stored !== props.initialLocale) setLocale(stored);
				return;
			}
			const detected = detectLocale(
				typeof navigator !== "undefined" ? navigator.languages : undefined,
			);
			if (detected !== props.initialLocale) {
				setLocale(detected);
			}
		});
		return () => cancelAnimationFrame(raf);
	}, [props.initialLocale, setLocale]);

	const value = useMemo<I18nContextValue>(
		() => ({ locale, setLocale, t: createTranslator(locale) }),
		[locale, setLocale],
	);

	return (
		<I18nContext.Provider value={value}>
			{props.children}
		</I18nContext.Provider>
	);
}

export function useTranslation(): I18nContextValue {
	const ctx = useContext(I18nContext);
	if (!ctx) {
		throw new Error("useTranslation must be used within I18nProvider");
	}
	return ctx;
}
