import invariant from "tiny-invariant";
import { PersonRowNormalized } from "../../test/types";

function birthTime(person: PersonRowNormalized): number {
	if (!person.bfdate) return Infinity;
	const t = new Date(person.bfdate as unknown as string).getTime();
	return isNaN(t) ? Infinity : t;
}

function photoUrl(person: PersonRowNormalized): string | null {
	// Serve photos via routes instead of embedding data URLs in the RSC
	// payload. The chosen default S3 upload wins over the DB preview.
	if (person.doc?.defaultS3File) {
		return `/api/s3/${person.id}/${encodeURIComponent(person.doc.defaultS3File)}`;
	}
	return person.doc?.preview ? `/api/photo/${person.id}` : null;
}

export function buildParentsTreeFrom(
	people: PersonRowNormalized[],
	rootId: string,
	seen: ReadonlySet<string> = new Set(),
) {
	// Cycle guard: a person already on this path would recurse forever.
	if (seen.has(rootId)) {
		return null;
	}
	const nextSeen = new Set(seen);
	nextSeen.add(rootId);

	// Find the person with the id that matches rootId
	let rootPerson = people.find((person) => person.id === rootId);

	// If no person is found, return null
	if (!rootPerson) {
		return null;
	}
	invariant(rootPerson, "root person not found");

	let motherPerson = people.find((smb) => smb.id === rootPerson.mother?.id);
	let fatherPerson = people.find((smb) => smb.id === rootPerson.father?.id);

	let mother = motherPerson
		? buildParentsTreeFrom(people, motherPerson.id, nextSeen)
		: null;
	let father = fatherPerson
		? buildParentsTreeFrom(people, fatherPerson.id, nextSeen)
		: null;

	const rootNode = {
		id: rootPerson.id,
		name: rootPerson.fullname,
		sex: rootPerson.sex,
		imageUrl: photoUrl(rootPerson),
		children: [mother, father].filter(Boolean),
	};

	// Return the root node
	return rootNode;
}

export function buildChildrenTreeFrom(
	people: PersonRowNormalized[],
	rootId: string,
	seen: ReadonlySet<string> = new Set(),
) {
	// Cycle guard: a person already on this path would recurse forever.
	if (seen.has(rootId)) {
		return null;
	}
	const nextSeen = new Set(seen);
	nextSeen.add(rootId);

	// Find the person with the id that matches rootId
	let rootPerson = people.find((person) => person.id === rootId);

	// If no person is found, return null
	if (!rootPerson) {
		return null;
	}
	invariant(rootPerson, "root person not found");

	const children = people
		.filter((x) => x.father?.id === rootId || x.mother?.id === rootId)
		.sort((a, b) => birthTime(a) - birthTime(b))
		.map((x) => buildChildrenTreeFrom(people, x.id, nextSeen))
		.filter(Boolean);
	const rootNode = {
		id: rootPerson.id,
		name: rootPerson.fullname,
		sex: rootPerson.sex,
		imageUrl: photoUrl(rootPerson),
		children,
	};

	// Return the root node
	return rootNode;
}
