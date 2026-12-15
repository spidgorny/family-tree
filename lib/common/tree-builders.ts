import invariant from "tiny-invariant";
import { PersonRowNormalized } from "../../test/types";

export function buildParentsTreeFrom(
	people: PersonRowNormalized[],
	rootId: string,
) {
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
		? buildParentsTreeFrom(people, motherPerson.id)
		: null;
	let father = fatherPerson
		? buildParentsTreeFrom(people, fatherPerson.id)
		: null;

	const rootNode = {
		id: rootPerson.id,
		name: rootPerson.fullname,
		sex: rootPerson.sex,
		imageUrl: rootPerson.doc?.preview
			? `data:image/png;base64,${rootPerson.doc?.preview}`
			: null,
		children: [mother, father].filter(Boolean),
	};

	// Return the root node
	return rootNode;
}

export function buildChildrenTreeFrom(
	people: PersonRowNormalized[],
	rootId: string,
) {
	// Find the person with the id that matches rootId
	let rootPerson = people.find((person) => person.id === rootId);

	// If no person is found, return null
	if (!rootPerson) {
		return null;
	}
	invariant(rootPerson, "root person not found");

	const children = people
		.filter((x) => x.father?.id === rootId || x.mother?.id === rootId)
		.map((x) => buildChildrenTreeFrom(people, x.id));
	const rootNode = {
		id: rootPerson.id,
		name: rootPerson.fullname,
		sex: rootPerson.sex,
		imageUrl: rootPerson.doc?.preview
			? `data:image/png;base64,${rootPerson.doc?.preview}`
			: null,
		children,
	};

	// Return the root node
	return rootNode;
}
