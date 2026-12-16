import { readFile } from "node:fs/promises";
import { Client } from "pg";
import type { NextApiRequest, NextApiResponse } from "next";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	getDb: vi.fn(),
	session: { save: vi.fn(), user: "", personId: "", authVersion: 0 },
}));
vi.mock("../lib/pg-sql/db-config", () => ({ getDb: mocks.getDb }));
vi.mock("../lib/auth-session", () => ({
	EMAIL_AUTH_VERSION: 2,
	getMySession: async () => mocks.session,
}));

import login from "../pages/api/auth/login";
import verify from "../pages/api/auth/verify";

const databaseUrl = process.env.AUTH_TEST_DATABASE_URL;

function request(body: unknown, browser?: string): NextApiRequest {
	return {
		method: "POST",
		body,
		headers: { "content-type": "application/json" },
		cookies: browser ? { "__Host-family-tree-auth": browser } : {},
		socket: { remoteAddress: "127.0.0.1" },
	} as NextApiRequest;
}

function response() {
	const result = {
		statusCode: 0,
		setHeader: vi.fn(),
		status(code: number) {
			result.statusCode = code;
			return result;
		},
		json() {
			return result;
		},
	};
	return result;
}

describe.skipIf(!databaseUrl)("email sign-in with PostgreSQL", () => {
	let client: Client;
	const sentMessages: string[] = [];

	beforeAll(async () => {
		const url = new URL(databaseUrl!);
		if (
			!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
			!/^\/family_tree_auth_test_[a-z0-9_]+$/.test(url.pathname)
		) {
			throw new Error(
				"AUTH_TEST_DATABASE_URL must point to a dedicated local family_tree_auth_test_* database",
			);
		}
		client = new Client({ connectionString: databaseUrl });
		await client.connect();
		await client.query(`CREATE SCHEMA "family-tree";
			CREATE TABLE "family-tree".people (id varchar(100) PRIMARY KEY, email text, alive integer);
			INSERT INTO "family-tree".people VALUES ('p1', 'Member@Example.Test', 1);`);
		await client.query(await readFile("sql/email_auth.sql", "utf8"));
		mocks.getDb.mockResolvedValue({
			query: async (sql: string, args: unknown[] = []) =>
				(await client.query(sql, args)).rows,
		});
		vi.stubEnv("RESEND_API_KEY", "test-key");
		vi.stubEnv("AUTH_FROM_EMAIL", "Family Tree <test@example.test>");
		vi.stubEnv("AUTH_APP_URL", "https://family.example.test");
		vi.stubEnv("VERCEL", "0");
		vi.stubGlobal(
			"fetch",
			vi.fn(async (_url: string, init: RequestInit) => {
				sentMessages.push(JSON.parse(String(init.body)).text);
				return { ok: true };
			}),
		);
	});

	afterAll(async () => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
		await client?.end();
	});

	it("seeds accounts, consumes a token only once, and rejects expired or reassigned links", async () => {
		const seeded = await client.query(
			`SELECT email FROM "family-tree".auth_accounts WHERE person_id = 'p1'`,
		);
		expect(seeded.rows).toEqual([{ email: "member@example.test" }]);

		const send = async () => {
			const res = response();
			await login(
				request({ email: "member@example.test" }),
				res as unknown as NextApiResponse,
			);
			expect(res.statusCode).toBe(202);
			const header = res.setHeader.mock.calls.find(
				([name]) => name === "Set-Cookie",
			)?.[1];
			const browser = String(header).match(
				/^__Host-family-tree-auth=([A-Za-z0-9_-]{43});/,
			)![1];
			const token = sentMessages
				.at(-1)!
				.match(/#sign-in=([A-Za-z0-9_-]{43})/)![1];
			return { token, browser };
		};
		const consume = async (token: string, browser: string) => {
			const res = response();
			await verify(
				request({ token }, browser),
				res as unknown as NextApiResponse,
			);
			return res.statusCode;
		};

		const link = await send();
		expect(await consume(link.token, "z".repeat(43))).toBe(400);
		expect(
			(
				await Promise.all([
					consume(link.token, link.browser),
					consume(link.token, link.browser),
				])
			).sort(),
		).toEqual([200, 400]);
		expect(mocks.session).toMatchObject({ personId: "p1", authVersion: 2 });

		const expired = await send();
		await client.query(
			`UPDATE "family-tree".auth_tokens SET expires_at = now() - interval '1 second'`,
		);
		expect(await consume(expired.token, expired.browser)).toBe(400);

		const reassigned = await send();
		await client.query(
			`UPDATE "family-tree".auth_accounts SET email = 'other@example.test' WHERE person_id = 'p1'`,
		);
		expect(await consume(reassigned.token, reassigned.browser)).toBe(400);
	});
});
