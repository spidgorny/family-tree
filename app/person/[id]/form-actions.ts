"use server";

import { getDb } from "../../../lib/pg-sql/db-config";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import {
	CommentRow,
	PersonRow,
	PersonRowNormalized,
} from "../../../test/types";
import invariant from "tiny-invariant";
import { getMySession, getPageSession } from "../../../lib/auth-session";
import { getS3Storage } from "../../../lib/S3Storage.ts";

export async function savePerson(id: string, formData: FormData) {
	const data = Object.fromEntries(formData.entries()) as Record<string, any>;
	const db = await getDb();
	let payload = {
		...data,
		bfdate: data.bfdate || null,
		dfdate: data.dfdate || null,
		de: new Date(),
	};
	await db.people.update(payload, { id });
	revalidatePath(`/person/${id}`);
	return "ok";
}

/**
 * Sets (or clears, with null) the person's default photo among their
 * S3 uploads. Stored as doc.defaultS3File (basename).
 */
export async function setDefaultPhoto(
	personId: string,
	fileName: string | null,
) {
	const session = await getPageSession();
	invariant(session.user, "Access denied. No user.");
	const db = await getDb();
	const person = await db.people.selectOne({ id: personId });
	invariant(person, "person not found");
	if (fileName !== null) {
		const storageFolder = process.env.STORAGE_FOLDER;
		const s3 = getS3Storage();
		const files = await s3.list(`${storageFolder}/${personId}/`);
		const exists = files.some(
			(f) => f.key === `${storageFolder}/${personId}/${fileName}`,
		);
		invariant(exists, "photo not found");
	}
	await db.people.update(
		{ doc: { ...person.doc, defaultS3File: fileName ?? undefined } },
		{ id: personId },
	);
	revalidatePath(`/person/${personId}`);
	revalidatePath("/");
	return "ok";
}

export async function getPeople(): Promise<PersonRowNormalized[]> {
	const db = await getDb();
	const peopleList = (await db.people.select(
		{},
		{ sort: { de: -1 } },
	)) as PersonRow[];
	return peopleList.map(normalizePerson);
}

let normalizePerson = (person: PersonRow): PersonRowNormalized => ({
	...person,
	fullname: person.fullname ?? `${person.fn} ${person.mn} ${person.sn}`,
	spouse: person.spouse
		? Array.isArray(person.spouse)
			? person.spouse
			: [person.spouse]
		: [],
});

export async function getPerson(id: string) {
	const db = await getDb();
	const person = (await db.people.selectOne({ id })) as PersonRow;
	return person ? (normalizePerson(person) as PersonRowNormalized) : null;
}

export async function appendSpouse(to: string, formData: FormData) {
	const data = Object.fromEntries(formData.entries()) as Record<string, any>;
	invariant(data.spouseId, "data.spouseId missing");
	const person = await getPerson(to);
	invariant(person, "person missing");
	const spouse = await getPerson(data.spouseId);
	invariant(spouse, "spouse missing");

	const db = await getDb();
	await db.people.update(
		{
			spouse: [
				...person.spouse,
				{
					id: spouse.id,
					// @ts-ignore
					sex: spouse.sex,
					de: new Date(),
				},
			],
		},
		{ id: to },
	);
	await db.people.update(
		{
			spouse: [
				...person.spouse,
				{
					id: person.id,
					// @ts-ignore
					sex: person.sex,
				},
			],
			de: new Date(),
		},
		{ id: data.spouseId },
	);
	revalidatePath(`/person/${to}`);
	return "ok";
}

export async function addSpouse(to: string, formData: FormData) {
	const data = Object.fromEntries(formData.entries());
	const db = await getDb();
	const person = await getPerson(to);
	invariant(person, "person missing");
	let newPerson = {
		id: nanoid(10),
		...data,
		spouse: JSON.stringify([
			{
				id: person.id,
				sex: person.sex,
			},
		]),
		di: new Date(),
	};
	const res = await db.people.insert(newPerson);
	const lastId = await db.people.query("SELECT LAST_INSERT_ID();");
	await db.people.update(
		{
			spouse: [
				...person.spouse,
				{
					id: newPerson.id,
					// @ts-ignore
					sex: newPerson.sex,
					de: new Date(),
				},
			],
		},
		{ id: to },
	);
	revalidatePath(`/person/${to}`);
	return "ok";
}

export async function addChild(
	to: string,
	spouseId: string,
	formData: FormData,
) {
	const data = Object.fromEntries(formData.entries()) as { childId: string };
	invariant(data.childId, "data.childId missing");
	const person = await getPerson(to);
	invariant(person, "person missing");
	const child = await getPerson(data.childId);
	invariant(child, "child missing");

	const db = await getDb();
	let spouseList = person.spouse.map((spouse) => {
		if (spouse.id === spouseId) {
			return {
				...spouse,
				child: [...(spouse.child ?? []), { id: child.id }],
			};
		}
		return spouse;
	});
	console.dir(spouseList, { depth: null });
	await db.people.update(
		{
			spouse: JSON.stringify(spouseList, null, 2),
			de: new Date(),
		},
		{ id: to },
	);

	const fatherOrMother = person.sex === "1" ? "father" : "mother";
	let updateChild = {
		[fatherOrMother]: {
			id: person.id,
		},
		de: new Date(),
	};
	await db.people.update(updateChild, { id: data.childId });
	revalidatePath(`/person/${to}`);
	return "ok";
}

export async function addParent(id: string, type: string, formData: FormData) {
	const data = Object.fromEntries(formData.entries()) as { parentId: string };
	const db = await getDb();
	const person = await getPerson(data.parentId);
	invariant(person, "person missing");

	const fatherOrMother = person.sex === "1" ? "father" : "mother";
	let updateChild = {
		[fatherOrMother]: {
			id: person.id,
		},
		de: new Date(),
	};
	await db.people.update(updateChild, { id });
	revalidatePath(`/person/${id}`);
	return "ok";
}

export async function addPerson(formData: FormData) {
	const data = Object.fromEntries(
		formData.entries(),
	) as Partial<PersonRowNormalized>;
	const db = await getDb();
	let newPerson = {
		id: nanoid(10),
		...data,
		di: new Date(),
	};
	await db.people.insert(newPerson);
	revalidatePath(`/person/[id]`);
	return "ok";
}

export async function addComment(personId: string, formData: FormData) {
	const session = await getPageSession();
	const data = Object.fromEntries(formData.entries()) as Partial<CommentRow>;
	invariant(personId, "empty personId");
	invariant(data.bodytext, "empty comment?");
	const db = await getDb();
	let newComment = {
		id: nanoid(10),
		id_person: personId,
		created_by: session.user,
		created_at: new Date(),
		...data,
	};
	await db.comments.insert(newComment);
	revalidatePath(`/person/[id]`);
	return "ok";
}
