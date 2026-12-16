import type { Metadata } from "next";
import { createTranslator } from "../lib/i18n";
import { getServerLocale } from "../lib/i18n-server";
import { getPeople, getPerson } from "./person/[id]/form-actions";

export async function generateMetadata(): Promise<Metadata> {
	const t = createTranslator(await getServerLocale());
	return {
		title: { absolute: `${t("metadata.homeTitle")} | Family Tree` },
		description: t("metadata.homeDescription"),
	};
}
import ApexTreeClient from "./apex-tree-client";
import {
	buildChildrenTreeFrom,
	buildParentsTreeFrom,
} from "../lib/common/tree-builders";
import invariant from "tiny-invariant";
import {
	getPageSession,
	getSessionPerson,
} from "../lib/auth-session";
import Link from "next/link";
import { PersonImage } from "./person-image.tsx";

export default async function Home(props: {
	params: Promise<never>;
	searchParams: Promise<{ person: string }>;
}) {
	const searchParams = await props.searchParams;
	const session = await getPageSession();
	if (!session.user) return null;
	const sessionPerson = await getSessionPerson(session);
	const locale = await getServerLocale();
	const t = createTranslator(locale);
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
					<Link className="btn btn-outline-primary me-2" href="/tree">
						{t("header.wholeTree")}
					</Link>
					<Link className="btn btn-outline-info" href={`/person/${person.id}`}>
						{t("home.more")}
					</Link>
				</div>
			</div>
			<h5>{t("home.familyChart")}</h5>
			<div className="text-muted small mb-2">
				{t("home.caption", { name: person.fn || person.fullname })}
			</div>
			<ApexTreeClient
				key={`${rootId}-${locale}`}
				id="combined"
				parentsData={parentsTree}
				childrenData={childrenTree}
				highlightId={rootId}
			/>
		</div>
	);
}


