import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	getPageSession: vi.fn(),
	getDb: vi.fn(),
}));

vi.mock("../lib/auth-session", () => ({
	getPageSession: mocks.getPageSession,
	getMySession: vi.fn(),
}));
vi.mock("../lib/pg-sql/db-config", () => ({ getDb: mocks.getDb }));

import {
	addComment,
	addPerson,
	getPeople,
	getPerson,
	savePerson,
} from "../app/person/[id]/form-actions";

describe("person server actions", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.getPageSession.mockResolvedValue({});
	});

	it("rejects unauthenticated reads and writes before accessing the database", async () => {
		const formData = new FormData();
		await expect(getPeople()).rejects.toThrow("Access denied");
		await expect(getPerson("private")).rejects.toThrow("Access denied");
		await expect(savePerson("private", formData)).rejects.toThrow(
			"Access denied",
		);
		await expect(addPerson(formData)).rejects.toThrow("Access denied");
		await expect(addComment("private", formData)).rejects.toThrow(
			"Access denied",
		);
		expect(mocks.getDb).not.toHaveBeenCalled();
	});

	it("allows an authenticated user to read people", async () => {
		mocks.getPageSession.mockResolvedValue({ user: "member@example.test" });
		mocks.getDb.mockResolvedValue({
			people: {
				select: vi.fn().mockResolvedValue([{ id: "p1", fullname: "Example" }]),
			},
		});
		await expect(getPeople()).resolves.toEqual([
			{ id: "p1", fullname: "Example", spouse: [] },
		]);
	});
});
