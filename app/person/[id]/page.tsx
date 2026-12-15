"use server";

import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { cache } from "react";
import { SimpleTable } from "../../../components/simple-table.tsx";
import { ClickableFace } from "../../../components/clickable-face.tsx";
import { AddSpousePane } from "./spouse/add-spouse-pane.tsx";
import { getPeople, getPerson } from "./form-actions";
import ApexTreeClient from "../../apex-tree-client";
import { buildChildrenTreeFrom } from "../../../lib/common/tree-builders";
import { EditPersonPane } from "./edit/edit-person-pane.tsx";
import { AddChildPane } from "./child/add-child-pane.tsx";
import { AddParentPane } from "./add-parent-pane";
import invariant from "tiny-invariant";
import { CommentList } from "./comments/comment-list.tsx";
import { utcDate } from "../../../lib/common/date.ts";
import { SpouseAndChildrenInfo } from "./spouse-and-children-info.tsx";
import { PersonPhotoCarousel } from "./photo/person-photo-carousel.tsx";
import { DropArea } from "./photo/drop-area.tsx";
import { getPageSession } from "../../../lib/auth-session";

const YEAR = 365 * 24 * 60 * 60 * 1000;

const getPersonCached = cache(getPerson);

export async function generateMetadata(props: {
	params: Promise<{ id: string }>;
}): Promise<Metadata> {
	try {
		const id = (await props.params).id;
		const person = await getPersonCached(id);
		if (!person) {
			return { title: "Person not found" };
		}
		const birth = utcDate(person.bfdate);
		const death = utcDate(person.dfdate);
		const lifespan = birth
			? death
				? `${birth} – ${death}`
				: `born ${birth}`
			: death
				? `died ${death}`
				: "";
		const parts = [lifespan, person.pl_full, person.occu].filter(
			Boolean,
		) as string[];
		const description = parts.length
			? `${person.fullname} · ${parts.join(" · ")}`
			: `${person.fullname} — family tree profile`;
		return {
			title: person.fullname,
			description,
			openGraph: {
				title: person.fullname,
				description,
				type: "website",
			},
			twitter: {
				card: "summary",
				title: person.fullname,
				description,
			},
		};
	} catch {
		return { title: { absolute: "Family Tree" } };
	}
}

export default async function PersonPage(props: {
	params: Promise<{ id: string }>;
}) {
	const id = (await props.params).id;
	const person = await getPersonCached(id);
	const session = await getPageSession();
	invariant(person, `person not found by id=[${id}]`);
	// Server component rendered per request, so Date.now() is stable for this render.
	const now = Date.now(); // eslint-disable-line react-hooks/purity
	let age = person.bfdate
		? `[${((now - person.bfdate.getTime()) / YEAR).toFixed(2)} years ago]`
		: "";
	let yearsSinceDeath = person.dfdate
		? `[${((now - person.dfdate.getTime()) / YEAR).toFixed(2)} years ago]`
		: "";
	const personProps: Record<string, any> = {
		"First Name": person.fn,
		"Middle Name": person.mn,
		Surname: person.sn,
		Occupation: person.occu,
		...(person.bfdate
			? { Birthday: `${utcDate(person.bfdate)} ${age}` }
			: {}),
		Location: person.pl_full,
		Email: person.email,
		...(person.dfdate
			? { Deathday: `${utcDate(person.dfdate)} ${yearsSinceDeath}` }
			: {}),
		...(person.dreason ? { "Death reason": person.dreason } : {}),
		Edited: utcDate(person.de),
	};
	const spouseList = person.spouse
		? Array.isArray(person.spouse)
			? person.spouse
			: [person.spouse]
		: [];
	const people = await getPeople();
	const childrenTree = buildChildrenTreeFrom(people, person.id);
	return (
		<div>
			<h4 className="mt-3">Parents</h4>
			<div className="d-flex gap-3 mb-3">
				<div style={{ flex: 1 }}>
					{person.father?.id && <ClickableFace id={person.father.id} />}
					{!person.father?.id && <AddParentPane id={person.id} type="father" />}
				</div>
				<div style={{ flex: 1 }}>
					{person.mother?.id && <ClickableFace id={person.mother.id} />}
					{!person.mother?.id && <AddParentPane id={person.id} type="mother" />}
				</div>
			</div>

			<div className="card mb-3 person-details-card">
				<div className="card-header d-flex justify-content-between align-items-center">
					<h1 className="card-title fs-3 mb-0">
						{person.sex === "1" ? "♂️" : "♀️"} {person?.fullname}
					</h1>
					<div className="d-flex gap-2 align-items-center">
						<Link
							href={`/changelog?person=${person.id}`}
							className="btn btn-outline-secondary btn-sm text-nowrap"
						>
							History
						</Link>
						<EditPersonPane person={person} />
					</div>
				</div>
				<div className="card-body">
					<div className="d-flex gap-3 flex-column flex-md-row align-items-start">
						<div style={{ width: 340, maxWidth: "100%" }}>
							<PersonPhotoCarousel
								person={person}
								width={256}
								canUpload={!!session.user}
							/>
							{session.user && (
								<div className="mt-2">
									<DropArea prefix={person.id} />
								</div>
							)}
						</div>
						<SimpleTable props={personProps} />
					</div>
				</div>
				{person.comment && (
					<div className="card-footer">
						<div className="fw-semibold mb-1">
							About {person.fn || person.fullname}
						</div>
						<div style={{ whiteSpace: "pre-wrap" }}>{person.comment}</div>
					</div>
				)}
			</div>

			<div className="d-flex justify-content-between align-items-center">
				<h4 className="mt-3">Descendants</h4>
				<AddSpousePane to={person.id} />
			</div>
			{spouseList.map((spouse) => (
				<SpouseAndChildrenInfo
					person={person}
					spouseData={spouse}
					key={spouse.id}
				/>
			))}

			<CommentList person={person} className="mb-3" />

			<h4 className="mt-3">Descendants chart</h4>
			<div className="text-muted small mb-2">
				Drag to pan, scroll or use +/− to zoom. Click a person to open their
				page.
			</div>
			<ApexTreeClient
				key={person.id}
				id="descendants"
				data={childrenTree || undefined}
				direction="top"
				highlightId={person.id}
				linkMode="person"
			/>
		</div>
	);
}
