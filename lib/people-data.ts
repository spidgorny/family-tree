import { getDb } from "./pg-sql/db-config";
import { PersonRow, PersonRowNormalized } from "../test/types";

export function normalizePerson(person: PersonRow): PersonRowNormalized {
	return {
		...person,
		fullname: person.fullname ?? `${person.fn} ${person.mn} ${person.sn}`,
		spouse: person.spouse
			? Array.isArray(person.spouse)
				? person.spouse
				: [person.spouse]
			: [],
	};
}

export async function getPeopleData(): Promise<PersonRowNormalized[]> {
	const db = await getDb();
	const peopleList = (await db.people.select(
		{},
		{ sort: { de: -1 } },
	)) as PersonRow[];
	return peopleList.map(normalizePerson);
}
