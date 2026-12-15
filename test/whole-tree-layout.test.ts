import { describe, expect, it } from "vitest";
import { layoutWholeTree } from "../lib/common/whole-tree-layout";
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
		spouse: [],
		...partial,
	} as PersonRowNormalized;
}

describe("layoutWholeTree", () => {
	it("lays out couples above children in generational rows", () => {
		const gf = person({ id: "gf", sex: "1", fullname: "Grand Father" });
		const gm = person({ id: "gm", sex: "0", fullname: "Grand Mother" });
		const dad = person({
			id: "dad",
			sex: "1",
			fullname: "Dad",
			father: { id: "gf" } as never,
			mother: { id: "gm" } as never,
			spouse: [{ id: "mom", sex: "0" } as never],
		});
		const mom = person({
			id: "mom",
			sex: "0",
			fullname: "Mom",
			spouse: [{ id: "dad", sex: "1" } as never],
		});
		const kid = person({
			id: "kid",
			sex: "1",
			fullname: "Kid",
			father: { id: "dad" } as never,
			mother: { id: "mom" } as never,
		});

		const layout = layoutWholeTree([gf, gm, dad, mom, kid]);
		const covered = layout.units.flatMap((u) => u.personIds);
		expect(new Set(covered)).toEqual(new Set(["gf", "gm", "dad", "mom", "kid"]));

		const grandCouple = layout.units.find((u) =>
			u.personIds.includes("gf"),
		)!;
		const parentCouple = layout.units.find((u) =>
			u.personIds.includes("dad"),
		)!;
		const kidUnit = layout.units.find((u) => u.personIds.includes("kid"))!;
		expect(grandCouple.width).toBeGreaterThan(kidUnit.width);
		expect(grandCouple.y).toBeLessThan(parentCouple.y);
		expect(parentCouple.y).toBeLessThan(kidUnit.y);
		expect(layout.width).toBeGreaterThan(0);
		expect(layout.height).toBeGreaterThan(0);
		expect(layout.edges.length).toBeGreaterThanOrEqual(2);
	});

	it("ignores phantom spouse references and links single-parent children", () => {
		const mom = person({
			id: "mom",
			sex: "0",
			fullname: "Mom",
			spouse: [{ id: "aaa", sex: "1" } as never],
		});
		const kid = person({
			id: "kid",
			sex: "1",
			fullname: "Kid",
			mother: { id: "mom" } as never,
		});
		const layout = layoutWholeTree([mom, kid]);
		const covered = layout.units.flatMap((u) => u.personIds);
		expect(covered).not.toContain("aaa");
		expect(new Set(covered)).toEqual(new Set(["mom", "kid"]));
		expect(
			layout.edges.some(
				(e) => e.from.includes("mom") && e.to.includes("kid"),
			),
		).toBe(true);
	});

	it("handles empty input", () => {
		const layout = layoutWholeTree([]);
		expect(layout.units).toEqual([]);
		expect(layout.width).toBe(0);
	});
});
