import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type { NextApiRequest, NextApiResponse } from "next";
import { createHash } from "node:crypto";

const mocks = vi.hoisted(() => ({
	query: vi.fn(),
	session: { save: vi.fn(), user: "", personId: "", authVersion: 0 },
}));
vi.mock("../lib/pg-sql/db-config", () => ({
	getDb: vi.fn(async () => ({ query: mocks.query })),
}));
vi.mock("../lib/auth-session", () => ({
	EMAIL_AUTH_VERSION: 2,
	getMySession: vi.fn(async () => mocks.session),
}));

import login from "../pages/api/auth/login";
import verify from "../pages/api/auth/verify";

function request(body: unknown, method = "POST"): NextApiRequest {
	return {
		method,
		body,
		headers: { "content-type": "application/json" },
		cookies: { "__Host-family-tree-auth": "b".repeat(43) },
		socket: { remoteAddress: "127.0.0.1" },
	} as unknown as NextApiRequest;
}

function response() {
	const result = {
		statusCode: 0,
		body: undefined as unknown,
		setHeader: vi.fn(),
		status(code: number) {
			result.statusCode = code;
			return result;
		},
		json(body: unknown) {
			result.body = body;
			return result;
		},
	};
	return result;
}

describe("email sign-in", () => {
	beforeEach(() => {
		vi.resetAllMocks();
		vi.stubEnv("RESEND_API_KEY", "test-key");
		vi.stubEnv("AUTH_FROM_EMAIL", "Family Tree <test@example.test>");
		vi.stubEnv("AUTH_APP_URL", "https://family.example.test");
		vi.stubEnv("VERCEL", "0");
		mocks.session.user = "";
		mocks.session.personId = "";
		mocks.session.authVersion = 0;
		mocks.query.mockImplementation(async (sql: string) => {
			if (sql.includes("auth_request_limits") && sql.includes("RETURNING"))
				return [{ attempts: 1 }];
			if (sql.includes("SELECT a.person_id"))
				return [{ person_id: "p1", email: "member@example.test" }];
			return [];
		});
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	it("emails a random link and stores only its hash without creating a session", async () => {
		const res = response();
		await login(
			request({ email: " Member@Example.Test ", dateOfBirth: "2000-01-01" }),
			res as unknown as NextApiResponse,
		);
		expect(res.statusCode).toBe(202);
		expect(mocks.session.save).not.toHaveBeenCalled();
		const sent = vi.mocked(fetch).mock.calls[0];
		const message = JSON.parse(String(sent[1]?.body));
		const token = message.text.match(/#sign-in=([A-Za-z0-9_-]{43})/)[1];
		expect(message.to).toEqual(["member@example.test"]);
		const insert = mocks.query.mock.calls.find(([sql]) =>
			sql.includes('INSERT INTO "family-tree".auth_tokens'),
		);
		expect(insert?.[1][0]).toBe(
			createHash("sha256").update(token).digest("hex"),
		);
		expect(insert?.[1][3]).toBe(
			createHash("sha256").update("b".repeat(43)).digest("hex"),
		);
		expect(JSON.stringify(insert)).not.toContain(token);
	});

	it("gives the same response for unknown addresses and throttled addresses", async () => {
		mocks.query.mockImplementation(async (sql: string) => {
			if (sql.includes("auth_request_limits") && sql.includes("RETURNING"))
				return [{ attempts: 1 }];
			return [];
		});
		const res = response();
		await login(
			request({ email: "unknown@example.test" }),
			res as unknown as NextApiResponse,
		);
		expect(res.statusCode).toBe(202);
		expect(res.body).toEqual({ status: "accepted" });
		expect(fetch).not.toHaveBeenCalled();

		let calls = 0;
		mocks.query.mockImplementation(async (sql: string) => {
			if (sql.includes("auth_request_limits") && sql.includes("RETURNING"))
				return [{ attempts: ++calls === 1 ? 1 : 4 }];
			return [];
		});
		const limited = response();
		await login(
			request({ email: "member@example.test" }),
			limited as unknown as NextApiResponse,
		);
		expect(limited.statusCode).toBe(202);
		expect(limited.body).toEqual(res.body);
		expect(fetch).not.toHaveBeenCalled();
	});

	it("requires an unexpired, single-use token before establishing a session", async () => {
		const token = "a".repeat(43);
		mocks.query
			.mockResolvedValueOnce([
				{ person_id: "p1", email: "member@example.test" },
			])
			.mockResolvedValueOnce([]);
		const accepted = response();
		await verify(request({ token }), accepted as unknown as NextApiResponse);
		expect(accepted.statusCode).toBe(200);
		expect(mocks.session).toMatchObject({
			user: "member@example.test",
			personId: "p1",
			authVersion: 2,
		});
		expect(mocks.session.save).toHaveBeenCalledOnce();
		const replay = response();
		await verify(request({ token }), replay as unknown as NextApiResponse);
		expect(replay.statusCode).toBe(400);
		expect(mocks.session.save).toHaveBeenCalledOnce();
	});

	it("rejects malformed or non-JSON verification requests before database access", async () => {
		const req = request({ token: "a".repeat(43) });
		req.headers["content-type"] = "text/plain";
		const res = response();
		await verify(req, res as unknown as NextApiResponse);
		expect(res.statusCode).toBe(400);
		expect(mocks.query).not.toHaveBeenCalled();
	});

	it("rejects a link without its requesting browser cookie", async () => {
		const req = request({ token: "a".repeat(43) });
		req.cookies = {};
		const res = response();
		await verify(req, res as unknown as NextApiResponse);
		expect(res.statusCode).toBe(400);
		expect(mocks.query).not.toHaveBeenCalled();
	});

	it("rejects cross-origin link requests", async () => {
		const req = request({ email: "member@example.test" });
		req.headers.origin = "https://other.example.test";
		const res = response();
		await login(req, res as unknown as NextApiResponse);
		expect(res.statusCode).toBe(403);
		expect(mocks.query).not.toHaveBeenCalled();
	});
});
