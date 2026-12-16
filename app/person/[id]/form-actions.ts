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
import { logChange, logFieldChanges } from "../../../lib/change-log";
import { getPeopleData, normalizePerson } from "../../../lib/people-data";

export async function savePerson(id: string, formData: FormData) {
	const session = await getPageSession();
	invariant(session.user, "Access denied. No user.");
	const data = Object.fromEntries(formData.entries()) as Record<string, any>;
	const db = await getDb();
	const before = (await db.people.selectOne({ id })) as PersonRow | undefined;
	let payload = {
		...data,
		bfdate: data.bfdate || null,
		dfdate: data.dfdate || null,
		de: new Date(),
	};
	await db.people.update(payload, { id });
	await logFieldChanges({
		personId: id,
		personName: before?.fullname,
		before: (before ?? {}) as Record<string, unknown>,
		after: payload as Record<string, unknown>,
	});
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
	await logChange({
		personId,
		personName: person.fullname,
		action: "set_default_photo",
		field: "default photo",
		oldValue: person.doc?.defaultS3File ?? "(main preview)",
		newValue: fileName ?? "(main preview)",
	});
	revalidatePath(`/person/${personId}`);
	revalidatePath("/");
	return "ok";
}

export async function getPeople(): Promise<PersonRowNormalized[]> {
	const session = await getPageSession();
	invariant(session.user, "Access denied. No user.");
	return getPeopleData();
}

export async function getPerson(id: string) {
	const session = await getPageSession();
	invariant(session.user, "Access denied. No user.");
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
	await logChange({
		personId: to,
		personName: person.fullname,
		action: "add_spouse",
		newValue: spouse.fullname,
	});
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
	const newPersonName =
		(data.fullname as string) ||
		[data.fn, data.mn, data.sn].filter(Boolean).join(" ");
	await logChange({
		personId: newPerson.id,
		personName: newPersonName,
		action: "add_person",
		newValue: "created",
	});
	await logChange({
		personId: to,
		personName: person.fullname,
		action: "add_spouse",
		newValue: newPersonName,
	});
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
	await logChange({
		personId: to,
		personName: person.fullname,
		action: "add_child",
		newValue: child.fullname,
	});
	await logChange({
		personId: child.id,
		personName: child.fullname,
		action: "update",
		field: fatherOrMother,
		oldValue: child[fatherOrMother]?.id ?? null,
		newValue: person.id,
	});
	revalidatePath(`/person/${to}`);
	return "ok";
}

export async function addParent(id: string, type: string, formData: FormData) {
	const data = Object.fromEntries(formData.entries()) as { parentId: string };
	const db = await getDb();
	const person = await getPerson(data.parentId);
	invariant(person, "person missing");
	const childPerson = await getPerson(id);

	const fatherOrMother = person.sex === "1" ? "father" : "mother";
	let updateChild = {
		[fatherOrMother]: {
			id: person.id,
		},
		de: new Date(),
	};
	await db.people.update(updateChild, { id });
	await logChange({
		personId: id,
		personName: childPerson?.fullname,
		action: "add_parent",
		field: fatherOrMother,
		oldValue: childPerson?.[fatherOrMother]?.id ?? null,
		newValue: person.fullname,
	});
	revalidatePath(`/person/${id}`);
	return "ok";
}

export async function addPerson(formData: FormData) {
	const session = await getPageSession();
	invariant(session.user, "Access denied. No user.");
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
	await logChange({
		personId: newPerson.id,
		personName:
			data.fullname ||
			[data.fn, data.mn, data.sn].filter(Boolean).join(" "),
		action: "add_person",
		newValue: "created",
	});
	revalidatePath(`/person/[id]`);
	return "ok";
}

export async function addComment(personId: string, formData: FormData) {
	const session = await getPageSession();
	invariant(session.user, "Access denied. No user.");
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
	await logChange({
		personId,
		action: "add_comment",
		newValue: data.bodytext ?? null,
	});
	revalidatePath(`/person/[id]`);
	return "ok";
}
