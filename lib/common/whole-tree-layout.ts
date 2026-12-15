import dagre from "@dagrejs/dagre";
import { PersonRowNormalized } from "../../test/types";
import { photoUrlForPerson } from "./tree-builders";

export interface TreeUnitPerson {
	id: string;
	fullname: string;
	sex?: string;
	img: string;
}

export interface TreeUnit {
	id: string;
	personIds: string[];
	persons: TreeUnitPerson[];
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface WholeTreeLayout {
	units: TreeUnit[];
	edges: Array<{ from: string; to: string }>;
	width: number;
	height: number;
}

const SINGLE_WIDTH = 168;
const COUPLE_WIDTH = 308;
const UNIT_HEIGHT = 96;

interface RawUnit {
	id: string;
	personIds: string[];
}

/**
 * Lays out the whole family graph (all people) as generational rows:
 * couples (with children together) become one wide unit, their children
 * link below them; everyone else is a single unit. Spouse references to
 * nonexistent people (legacy placeholders) are ignored.
 */
export function layoutWholeTree(
	people: PersonRowNormalized[],
): WholeTreeLayout {
	const byId = new Map(people.map((p) => [p.id, p]));
	const inSet = (id?: string | null): id is string =>
		!!id && byId.has(id);

	// Unions derived from children who have both parents in the data.
	const unions = new Map<
		string,
		{ fatherId: string; motherId: string; childrenIds: string[] }
	>();
	for (const p of people) {
		const f = inSet(p.father?.id) ? p.father!.id : null;
		const m = inSet(p.mother?.id) ? p.mother!.id : null;
		if (f && m) {
			const key = `${f}|${m}`;
			const union = unions.get(key) ?? {
				fatherId: f,
				motherId: m,
				childrenIds: [],
			};
			union.childrenIds.push(p.id);
			unions.set(key, union);
		}
	}

	const units: RawUnit[] = [];
	const covered = new Set<string>();

	// 1. Couple units for unions with children.
	for (const key of [...unions.keys()].sort()) {
		const u = unions.get(key)!;
		units.push({
			id: `couple:${u.fatherId}+${u.motherId}`,
			personIds: [u.fatherId, u.motherId],
		});
		covered.add(u.fatherId);
		covered.add(u.motherId);
	}

	// 2. Couple units for married pairs without children together
	//    (only when neither partner is already in a couple unit).
	const spousePairs = new Set<string>();
	for (const p of people) {
		for (const s of p.spouse ?? []) {
			if (inSet(s.id) && s.id !== p.id) {
				spousePairs.add([p.id, s.id].sort().join("|"));
			}
		}
	}
	for (const key of [...spousePairs].sort()) {
		const [a, b] = key.split("|");
		if (!covered.has(a) && !covered.has(b)) {
			units.push({ id: `couple:${a}+${b}`, personIds: [a, b] });
			covered.add(a);
			covered.add(b);
		}
	}

	// 3. Singles for everyone else.
	for (const p of people) {
		if (!covered.has(p.id)) {
			units.push({ id: `person:${p.id}`, personIds: [p.id] });
			covered.add(p.id);
		}
	}

	const primaryUnitByPerson = new Map<string, string>();
	for (const u of units) {
		for (const pid of u.personIds) {
			if (!primaryUnitByPerson.has(pid)) {
				primaryUnitByPerson.set(pid, u.id);
			}
		}
	}

	const edgeSet = new Set<string>();
	const addEdge = (from: string, to: string) => {
		if (from !== to) edgeSet.add(`${from}->${to}`);
	};
	for (const u of unions.values()) {
		const fromUnit = `couple:${u.fatherId}+${u.motherId}`;
		for (const childId of u.childrenIds) {
			const toUnit = primaryUnitByPerson.get(childId);
			if (toUnit) addEdge(fromUnit, toUnit);
		}
	}
	// Children with a single known parent link from that parent's unit.
	for (const p of people) {
		const parents = [p.father?.id, p.mother?.id].filter(inSet) as string[];
		if (parents.length === 1) {
			const fromUnit = primaryUnitByPerson.get(parents[0]);
			const toUnit = primaryUnitByPerson.get(p.id);
			if (fromUnit && toUnit) addEdge(fromUnit, toUnit);
		}
	}
	const edges = [...edgeSet].map((s) => {
		const [from, to] = s.split("->");
		return { from, to };
	});

	const graph = new dagre.graphlib.Graph();
	graph.setGraph({
		rankdir: "TB",
		nodesep: 32,
		edgesep: 20,
		ranksep: 76,
		marginx: 24,
		marginy: 24,
	});
	graph.setDefaultEdgeLabel(() => ({}));
	const widthOf = (u: RawUnit) =>
		u.personIds.length > 1 ? COUPLE_WIDTH : SINGLE_WIDTH;
	for (const u of units) {
		graph.setNode(u.id, { width: widthOf(u), height: UNIT_HEIGHT });
	}
	for (const e of edges) {
		graph.setEdge(e.from, e.to);
	}
	dagre.layout(graph);

	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	const laidOut: TreeUnit[] = units.map((u) => {
		const node = graph.node(u.id);
		const w = widthOf(u);
		const x = node.x - w / 2;
		const y = node.y - UNIT_HEIGHT / 2;
		minX = Math.min(minX, x);
		minY = Math.min(minY, y);
		maxX = Math.max(maxX, x + w);
		maxY = Math.max(maxY, y + UNIT_HEIGHT);
		return {
			id: u.id,
			personIds: u.personIds,
			persons: u.personIds.map((pid) => {
				const p = byId.get(pid)!;
				return {
					id: p.id,
					fullname: p.fullname,
					sex: p.sex,
					img: photoUrlForPerson(p),
				};
			}),
			x,
			y,
			width: w,
			height: UNIT_HEIGHT,
		};
	});

	if (laidOut.length === 0) {
		return { units: [], edges: [], width: 0, height: 0 };
	}
	for (const u of laidOut) {
		u.x -= minX;
		u.y -= minY;
	}
	return { units: laidOut, edges, width: maxX - minX, height: maxY - minY };
}
