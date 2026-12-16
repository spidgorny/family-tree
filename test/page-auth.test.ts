import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	getPageSession: vi.fn(),
	getSessionPerson: vi.fn(),
	getPerson: vi.fn(),
	getPeople: vi.fn(),
	getDb: vi.fn(),
}));

vi.mock("../lib/auth-session", () => ({
	getPageSession: mocks.getPageSession,
	getSessionPerson: mocks.getSessionPerson,
}));
vi.mock("../app/person/[id]/form-actions", () => ({
	getPerson: mocks.getPerson,
	getPeople: mocks.getPeople,
}));
vi.mock("../lib/pg-sql/db-config", () => ({ getDb: mocks.getDb }));
vi.mock("../lib/i18n-server", () => ({
	getServerLocale: vi.fn().mockResolvedValue("en"),
	getTranslator: vi.fn().mockResolvedValue((key: string) => key),
}));

import Home from "../app/page";
import WholeTreePage from "../app/tree/page";
import PersonPage, { generateMetadata } from "../app/person/[id]/page";
import ChangeLogPage from "../app/changelog/page";

describe("protected server pages", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.getPageSession.mockResolvedValue({});
	});

	it("does not fetch family data for unauthenticated page requests", async () => {
		expect(
			await Home({
				params: Promise.resolve(undefined as never),
				searchParams: Promise.resolve({ person: "private" }),
			}),
		).toBeNull();
		expect(await WholeTreePage()).toBeNull();
		expect(
			await PersonPage({ params: Promise.resolve({ id: "private" }) }),
		).toBeNull();
		expect(
			await ChangeLogPage({
				searchParams: Promise.resolve({ person: "private" }),
			}),
		).toBeNull();
		expect(mocks.getPerson).not.toHaveBeenCalled();
		expect(mocks.getPeople).not.toHaveBeenCalled();
		expect(mocks.getSessionPerson).not.toHaveBeenCalled();
		expect(mocks.getDb).not.toHaveBeenCalled();
	});

	it("does not expose person details in unauthenticated metadata", async () => {
		expect(
			await generateMetadata({ params: Promise.resolve({ id: "private" }) }),
		).toEqual({ title: { absolute: "Family Tree" } });
		expect(mocks.getPerson).not.toHaveBeenCalled();
	});

	it("loads the homepage for a signed-in user", async () => {
		mocks.getPageSession.mockResolvedValue({ user: "member@example.test" });
		mocks.getSessionPerson.mockResolvedValue(null);
		mocks.getPerson.mockResolvedValue({
			id: "p1",
			fullname: "Example",
			fn: "Example",
		});
		mocks.getPeople.mockResolvedValue([]);

		expect(
			await Home({
				params: Promise.resolve(undefined as never),
				searchParams: Promise.resolve({ person: "p1" }),
			}),
		).not.toBeNull();
		expect(mocks.getPerson).toHaveBeenCalledWith("p1");
		expect(mocks.getPeople).toHaveBeenCalled();
	});
});
