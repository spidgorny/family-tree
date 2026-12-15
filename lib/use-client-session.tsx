"use client";
import useSWR from "swr";
import { useEffect, useState } from "react";
import { Node } from "../components/apextree/models";

export interface ServerSession {
	user?: string; // email (kept for compatibility with existing cookies)
	personId?: string; // stable identity, preferred over email
}

export interface ClientSession {
	user?: Node;
}

async function sessionFetcher(url: string) {
	const res = await fetch(url);
	// 401 = logged out: resolve to null so SWR clears any stale user instead
	// of retaining it on a thrown error. Other failures throw.
	if (res.status === 401) {
		return null;
	}
	if (!res.ok) {
		throw new Error(`HTTP ${res.status}`);
	}
	return res.json();
}

export function useClientSession() {
	const { isLoading, data, mutate } = useSWR<ClientSession | null>(
		"/api/auth/me",
		sessionFetcher,
	);
	// console.log("useClientSession", data);
	return { isLoading, ...data, mutate } as ClientSession & {
		isLoading: boolean;
		mutate: () => void;
	};
}
