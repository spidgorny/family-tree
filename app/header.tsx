"use client";
import axios from "axios";
import {
	PropsWithChildren,
	useContext,
	useEffect,
	useId,
	useState,
} from "react";
import Link from "next/link";
import { useClientSession } from "../lib/use-client-session";
import { SearchContext } from "./search-context";
import { SlidingPaneAutoWidth } from "../components/sliding-page-auto-width.tsx";
import { useMediaQuery } from "usehooks-ts";

export function MainHeader() {
	const isSSR = typeof window === "undefined";
	const isLargeScreen = useMediaQuery("(min-width: 768px)") || isSSR;
	return (
		<header className="bg-dark p-2 d-flex justify-content-between gap-2 pe-2">
			{!isLargeScreen && (
				<h4 className="fs-6">
					<Link href="/" className="text-decoration-none text-white">
						🌲 Family Tree
					</Link>
				</h4>
			)}
			{isLargeScreen && (
				<h4 className="fs-4">
					<Link href="/" className="text-decoration-none text-white">
						🌲 Family Tree
					</Link>
				</h4>
			)}
			<LoginGuard blank={true}>
				<SearchForm />
			</LoginGuard>
			<SignInOrOut />
		</header>
	);
}

function SignInOrOut() {
	const session = useClientSession();
	// console.log("session.user", session.user);

	if (session.user) {
		return (
			<div className="d-flex gap-3 align-items-center">
				<div>
					<Link href={`/person/${session.user.id}`}>Me</Link>
				</div>
				<SignOut onSuccess={() => session.mutate()} />
			</div>
		);
	}
	return <SignIn onSuccess={() => session.mutate()} />;
}

function SignIn(props: { onSuccess: () => void }) {
	const [openPanel, setOpenPanel] = useState(false);
	return (
		<div>
			<button
				onClick={() => setOpenPanel(true)}
				className="btn btn-outline-primary"
			>
				Sign In
			</button>
			<SlidingPaneAutoWidth
				title="Sign-in with email + date of birth"
				isOpen={openPanel}
				onRequestClose={() => setOpenPanel(false)}
			>
				<SignInForm
					onSuccess={() => {
						setOpenPanel(false);
						props.onSuccess();
					}}
				/>
				<div className="py-5 my-5 text-end">
					<button
						onClick={() => setOpenPanel(false)}
						className="btn btn-outline-secondary"
					>
						close
					</button>
				</div>
			</SlidingPaneAutoWidth>
		</div>
	);
}

function SignInForm(props: { onSuccess: () => void }) {
	const [error, setError] = useState<Error | null>(null);
	const uid = useId().replace(/:/g, "");

	const signIn = async (e: any) => {
		e.preventDefault();
		setError(null);
		const data = Object.fromEntries(new FormData(e.target).entries());
		try {
			await axios.post("/api/auth/login", data);
			props.onSuccess();
		} catch (e) {
			console.error(e);
			setError(
				e?.response?.data?.status ? new Error(e?.response?.data?.status) : e,
			);
		}
	};

	return (
		<form onSubmit={signIn}>
			<div className="mb-3">
				<label htmlFor={`${uid}-email`} className="form-label">
					Email address
				</label>
				<input
					id={`${uid}-email`}
					type="email"
					name="email"
					className="form-control"
					placeholder="name@example.com"
					autoComplete="email"
					required
				/>
			</div>
			<div className="mb-3">
				<label htmlFor={`${uid}-dob`} className="form-label">
					Date of birth
				</label>
				<input
					id={`${uid}-dob`}
					type="date"
					name="dateOfBirth"
					className="form-control"
					autoComplete="bday"
					required
				/>
			</div>

			<button className="btn btn-primary w-100 py-2" type="submit">
				Sign in
			</button>

			{error && (
				<div className="alert alert-danger mt-3 mb-0" role="alert">
					{error.message}
				</div>
			)}
		</form>
	);
}

function SignOut(props: { onSuccess: () => void }) {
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
		<button onClick={signOut} className="btn btn-outline-secondary">
			Sign Out
		</button>
	);
}

function SearchForm() {
	const context = useContext(SearchContext);
	return (
		<form onSubmit={(e) => e.preventDefault()}>
			<input
				type="search"
				className="form-control"
				value={context.q}
				onChange={(e) => context.onChange(e.target.value)}
				placeholder="search by name"
			/>
		</form>
	);
}

export function LoginGuard(props: PropsWithChildren<{ blank?: boolean }>) {
	const session = useClientSession();
	if (session.user) {
		return props.children;
	}

	if (props.blank) {
		return "";
	}

	return (
		<div className="d-flex justify-content-center px-3 py-5">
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
						<p className="text-muted mb-0">
							Sign in to continue to the Pidgornyy/Sigayeva family tree
						</p>
					</div>
					<SignInForm onSuccess={() => session.mutate()} />
				</div>
			</div>
		</div>
	);
}
