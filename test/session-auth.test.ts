import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getIronSession: vi.fn() }));
vi.mock("iron-session", () => ({ getIronSession: mocks.getIronSession }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

import { getPageSession } from "../lib/auth-session";

describe("session authentication version", () => {
	beforeEach(() => {
		vi.stubEnv("IRON_PASSWORD", "test-password-at-least-32-characters");
		vi.stubEnv("IRON_COOKIE_NAME", "test");
	});
	afterEach(() => vi.unstubAllEnvs());

	it("discards identity from old date-of-birth sessions", async () => {
		mocks.getIronSession.mockResolvedValue({
			user: "old@example.test",
			personId: "p1",
		});
		const session = await getPageSession();
		expect(session.user).toBeUndefined();
		expect(session.personId).toBeUndefined();
	});

	it("retains identity from email-verified sessions", async () => {
		mocks.getIronSession.mockResolvedValue({
			user: "new@example.test",
			personId: "p1",
			authVersion: 2,
		});
		expect(await getPageSession()).toMatchObject({
			user: "new@example.test",
			personId: "p1",
		});
	});

	it("discards incomplete email-verified sessions", async () => {
		mocks.getIronSession.mockResolvedValue({
			user: "new@example.test",
			authVersion: 2,
		});
		expect((await getPageSession()).user).toBeUndefined();
	});
});
