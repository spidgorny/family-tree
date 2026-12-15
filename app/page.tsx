import type { Metadata } from "next";
import { getPeople, getPerson } from "./person/[id]/form-actions";

export const metadata: Metadata = {
	title: { absolute: "Family chart | Family Tree" },
	description:
		"Combined family chart — ancestors above and descendants below the selected person.",
};
import ApexTreeClient from "./apex-tree-client";
import {
	buildChildrenTreeFrom,
	buildParentsTreeFrom,
} from "../lib/common/tree-builders";
import invariant from "tiny-invariant";
import {
	getPageSession,
	getPersonByEmail,
	getPersonById,
} from "../lib/auth-session";
import Link from "next/link";
import { PersonImage } from "./person-image.tsx";

export default async function Home(props: {
	params: Promise<never>;
	searchParams: Promise<{ person: string }>;
}) {
	const searchParams = await props.searchParams;
	const session = await getPageSession();
	const sessionPerson = session.personId
		? await getPersonById(session.personId)
		: session.user
			? await getPersonByEmail(session.user)
			: null;
	let rootId = searchParams.person ?? sessionPerson?.id ?? "HhMd8ezTTI";
	const person = await getPerson(rootId);
	invariant(person, "Person not found");

	const people = await getPeople();
	const parentsTree = buildParentsTreeFrom(people, rootId);
	const childrenTree = buildChildrenTreeFrom(people, rootId);
	return (
		<div className="my-3">
			<div className="d-flex justify-content-between my-3">
				<div className="d-flex gap-3">
					<Link href={`/person/${person.id}`}>
						<PersonImage person={person} />
					</Link>
					<h4>{person.fullname}</h4>
				</div>
				<div>
					<Link className="btn btn-outline-info" href={`/person/${person.id}`}>
						more
					</Link>
				</div>
			</div>
			<h5>Family chart:</h5>
			<div className="text-muted small mb-2">
				Ancestors above · {person.fn || "person"} in the
				middle · descendants below. Drag to pan, scroll or use +/− to zoom.
				Click a person to recenter the chart on them.
			</div>
			<ApexTreeClient
				key={rootId}
				id="combined"
				parentsData={parentsTree}
				childrenData={childrenTree}
				highlightId={rootId}
			/>
		</div>
	);
}


