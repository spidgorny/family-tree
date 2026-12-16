"use client";
import axios from "axios";
import {
	PropsWithChildren,
	useEffect,
	useId,
	useState,
	type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClientSession } from "../lib/use-client-session";
import { useMediaQuery } from "usehooks-ts";
import { useTranslation } from "../lib/i18n-client";
import type { Locale } from "../lib/i18n";

function LanguageSelect() {
	const { locale, setLocale, t } = useTranslation();
	const languages: { code: Locale; label: string; flag: string }[] = [
		{ code: "en", label: "English", flag: "🇬🇧" },
		{ code: "ru", label: "Русский", flag: "🇷🇺" },
		{ code: "uk", label: "Українська", flag: "🇺🇦" },
	];
	return (
		<div
			role="group"
			aria-label={t("header.language")}
			className="d-flex align-items-center gap-1"
		>
			{languages.map(({ code, label, flag }) => (
				<button
					key={code}
					type="button"
					className={`btn btn-sm ${locale === code ? "btn-light" : "btn-outline-secondary"}`}
					aria-label={label}
					aria-pressed={locale === code}
					title={label}
					onClick={() => setLocale(code)}
				>
					<span aria-hidden="true">{flag}</span>
				</button>
			))}
		</div>
	);
}

export function MainHeader() {
	const isSSR = typeof window === "undefined";
	const isLargeScreen = useMediaQuery("(min-width: 768px)") || isSSR;
	return (
		<header className="bg-dark p-2 d-flex flex-wrap justify-content-between gap-2 pe-2">
			{!isLargeScreen && (
				<h4 className="fs-6 text-nowrap mb-0">
					<Link
						href="/"
						className="text-decoration-none text-white d-inline-block py-2"
					>
						🌲 Family Tree
					</Link>
				</h4>
			)}
			{isLargeScreen && (
				<h4 className="fs-4 text-nowrap mb-0">
					<Link
						href="/"
						className="text-decoration-none text-white d-inline-block py-2"
					>
						🌲 Family Tree
					</Link>
				</h4>
			)}
			<SignInOrOut />
		</header>
	);
}

function SignInOrOut() {
	const session = useClientSession();
	const { t } = useTranslation();

	if (session.user) {
		return (
			<div className="d-flex flex-wrap gap-3 align-items-center">
				<LanguageSelect />
				<Link
					href="/tree"
					className="text-white text-decoration-none text-nowrap"
				>
					{t("header.wholeTree")}
				</Link>
				<Link
					href="/changelog"
					className="text-white text-decoration-none text-nowrap"
				>
					{t("header.changes")}
				</Link>
				<div>
					<Link
						href={`/person/${session.user.id}`}
						className="text-white text-decoration-none"
					>
						{t("header.me")}
					</Link>
				</div>
				<SignOut onSuccess={() => session.mutate()} />
			</div>
		);
	}
	// Logged out: the login card (LoginGuard fallback) is the sign-in entry
	// point — no duplicate header button/pane needed. The language switch
	// stays available so the login screen can be read in any language.
	return <LanguageSelect />;
}

function SignInForm(props: { onSuccess: () => void }) {
	const router = useRouter();
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState(false);
	const [token, setToken] = useState<string | null>(null);
	const [pending, setPending] = useState(false);
	const uid = useId().replace(/:/g, "");
	const { locale, t } = useTranslation();

	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			const params = new URLSearchParams(window.location.hash.slice(1));
			const value = params.get("sign-in");
			if (value) {
				window.history.replaceState(
					null,
					"",
					window.location.pathname + window.location.search,
				);
				setToken(value);
			}
		});
		return () => cancelAnimationFrame(frame);
	}, []);

	const signIn = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError(null);
		setPending(true);
		try {
			if (token) {
				await axios.post("/api/auth/verify", { token });
				props.onSuccess();
				router.refresh();
			} else {
				const data = Object.fromEntries(
					new FormData(e.currentTarget).entries(),
				);
				await axios.post("/api/auth/login", { ...data, locale });
				setSent(true);
			}
		} catch (e) {
			const status = axios.isAxiosError(e) ? e.response?.status : undefined;
			setError(
				status === 429
					? t("auth.rateLimited")
					: token && status === 400
						? t("auth.invalidLink")
						: t("auth.genericError"),
			);
		} finally {
			setPending(false);
		}
	};

	return (
		<form onSubmit={signIn}>
			{token ? (
				<p>{t("auth.confirmLinkHint")}</p>
			) : (
				<div className="mb-3">
					<label htmlFor={`${uid}-email`} className="form-label">
						{t("auth.emailAddress")}
					</label>
					<input
						id={`${uid}-email`}
						type="email"
						name="email"
						className="form-control"
						placeholder={t("auth.placeholderEmail")}
						autoComplete="email"
						required
					/>
				</div>
			)}

			<button
				className="btn btn-primary w-100 py-2"
				type="submit"
				disabled={pending}
			>
				{t(token ? "auth.confirmLink" : "auth.sendLink")}
			</button>
			{token && (
				<button
					className="btn btn-link w-100 mt-2"
					type="button"
					onClick={() => {
						setToken(null);
						setError(null);
					}}
				>
					{t("auth.requestNewLink")}
				</button>
			)}
			{sent && !token && (
				<div className="alert alert-info mt-3 mb-0" role="status">
					{t("auth.checkEmail")}
				</div>
			)}

			{error && (
				<div className="alert alert-danger mt-3 mb-0" role="alert">
					{error}
				</div>
			)}
		</form>
	);
}

function SignOut(props: { onSuccess: () => void }) {
	const { t } = useTranslation();
	const signOut = async () => {
		try {
			await axios.post("/api/auth/logout");
		} catch (e) {
			console.error(e);
		}
		props.onSuccess();
		// Hard navigation: clears the SWR session cache so the login
		// screen replaces the protected page instead of stale content.
		// eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard reload on sign-out
		window.location.assign("/");
	};

	return (
		<button onClick={signOut} className="btn btn-outline-secondary text-nowrap">
			{t("header.signOut")}
		</button>
	);
}

export function LoginGuard(props: PropsWithChildren<{ blank?: boolean }>) {
	const session = useClientSession();
	const { t } = useTranslation();
	if (session.user) {
		return props.children;
	}

	if (props.blank) {
		return "";
	}

	return (
		<div
			className="d-flex justify-content-center align-items-center px-3 py-5"
			style={{ minHeight: "calc(100vh - 140px)" }}
		>
			<div
				className="card shadow-sm login-card"
				style={{ maxWidth: 420, width: "100%" }}
			>
				<div className="card-body p-4 p-sm-5">
					<div className="text-center mb-4">
						<div style={{ fontSize: "2.5rem" }} aria-hidden="true">
							🌲
						</div>
						<h4 className="mb-1">Family Tree</h4>
						<p className="text-muted mb-0">{t("auth.signInToContinue")}</p>
					</div>
					<SignInForm onSuccess={() => session.mutate()} />
				</div>
			</div>
		</div>
	);
}
