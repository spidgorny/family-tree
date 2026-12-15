import { describe, expect, it } from "vitest";
import {
	buildChildrenTreeFrom,
	buildParentsTreeFrom,
} from "../lib/common/tree-builders";
import { PersonRowNormalized } from "./types";

function person(
	partial: Partial<PersonRowNormalized> & { id: string },
): PersonRowNormalized {
	return {
		email: "",
		fn: "",
		fullname: "",
		mn: "",
		msn: "",
		occu: "",
		sn: "",
		comment: "",
		bfdate: new Date("1950-01-01"),
		dfdate: new Date(""),
		dreason: "",
		bplace: "",
		bfplace: "",
		pl_full: "",
		...partial,
	} as PersonRowNormalized;
}

const root = person({
	id: "root",
	fn: "Root",
	fullname: "Root Person",
	mother: { id: "mom" } as never,
	father: { id: "dad" } as never,
});
const mom = person({
	id: "mom",
	fn: "Mom",
	fullname: "Mom Person",
	mother: { id: "gm" } as never,
	father: { id: "gf" } as never,
});
const dad = person({ id: "dad", fn: "Dad", fullname: "Dad Person" });
const gm = person({ id: "gm", fn: "Gran", fullname: "Gran Person" });
const gf = person({ id: "gf", fn: "Grandad", fullname: "Grandad Person" });
// Deliberately out of birth order in the array.
const childNewer = person({
	id: "c2",
	fn: "Second",
	fullname: "Second Child",
	bfdate: new Date("2000-06-01"),
	mother: { id: "root" } as never,
});
const childOlder = person({
	id: "c1",
	fn: "First",
	fullname: "First Child",
	bfdate: new Date("1990-06-01"),
	father: { id: "root" } as never,
	doc: { preview: "aGVsbG8=" } as never,
});
const grandChild = person({
	id: "gc",
	fn: "Grandchild",
	fullname: "Grand Child",
	bfdate: new Date("2020-01-01"),
	father: { id: "c1" } as never,
});

const people = [root, mom, dad, gm, gf, childNewer, childOlder, grandChild];

describe("buildParentsTreeFrom", () => {
	it("builds mother/father recursion with nulls filtered", () => {
		const tree = buildParentsTreeFrom(people, "root");
		expect(tree?.id).toBe("root");
		expect(tree?.children.map((c) => c.id)).toEqual(["mom", "dad"]);
		const momNode = tree?.children.find((c) => c.id === "mom");
		expect(momNode?.children.map((c) => c.id)).toEqual(["gm", "gf"]);
	});

	it("returns null for a missing person", () => {
		expect(buildParentsTreeFrom(people, "missing")).toBeNull();
	});

	it("terminates on a parent cycle", () => {
		const a = person({ id: "a", mother: { id: "b" } as never });
		const b = person({ id: "b", mother: { id: "a" } as never });
		const tree = buildParentsTreeFrom([a, b], "a");
		expect(tree?.id).toBe("a");
		expect(tree?.children.map((c) => c.id)).toEqual(["b"]);
		expect(tree?.children[0].children).toEqual([]);
	});
});

describe("buildChildrenTreeFrom", () => {
	it("sorts children by birth date and recurses", () => {
		const tree = buildChildrenTreeFrom(people, "root");
		expect(tree?.children.map((c) => c.id)).toEqual(["c1", "c2"]);
		const c1 = tree?.children.find((c) => c.id === "c1");
		expect(c1?.children.map((c) => c.id)).toEqual(["gc"]);
	});

	it("serves photos via /api/photo/<id> instead of embedding base64", () => {
		const tree = buildChildrenTreeFrom(people, "root");
		const withPhoto = tree?.children.find((c) => c.id === "c1");
		const withoutPhoto = tree?.children.find((c) => c.id === "c2");
		expect(withPhoto?.imageUrl).toBe("/api/photo/c1");
		// No photo at all -> sex-matched silhouette placeholder (fixture sex unset -> male).
		expect(withoutPhoto?.imageUrl).toBe("/noface-male.png");
	});

	it("terminates on a children cycle", () => {
		const a = person({ id: "a", father: { id: "b" } as never });
		const b = person({ id: "b", father: { id: "a" } as never });
		const tree = buildChildrenTreeFrom([a, b], "a");
		expect(tree?.id).toBe("a");
		expect(tree?.children.map((c) => c.id)).toEqual(["b"]);
		expect(tree?.children[0].children).toEqual([]);
	});
});
