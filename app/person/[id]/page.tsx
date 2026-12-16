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
import { createTranslator } from "../../../lib/i18n";
import { getServerLocale, getTranslator } from "../../../lib/i18n-server";

const YEAR = 365 * 24 * 60 * 60 * 1000;

const getPersonCached = cache(getPerson);

export async function generateMetadata(props: {
	params: Promise<{ id: string }>;
}): Promise<Metadata> {
	const session = await getPageSession();
	if (!session.user) return { title: { absolute: "Family Tree" } };
	try {
		const t = await getTranslator();
		const id = (await props.params).id;
		const person = await getPersonCached(id);
		if (!person) {
			return { title: t("person.notFoundTitle") };
		}
		const birth = utcDate(person.bfdate);
		const death = utcDate(person.dfdate);
		const lifespan = birth
			? death
				? `${birth} – ${death}`
				: t("person.born", { date: birth })
			: death
				? t("person.died", { date: death })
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
	const session = await getPageSession();
	if (!session.user) return null;
	const id = (await props.params).id;
	const person = await getPersonCached(id);
	const locale = await getServerLocale();
	const t = createTranslator(locale);
	invariant(person, `person not found by id=[${id}]`);
	// Server component rendered per request, so Date.now() is stable for this render.
	const now = Date.now(); // eslint-disable-line react-hooks/purity
	let age = person.bfdate
		? t("person.yearsAgo", { value: ((now - person.bfdate.getTime()) / YEAR).toFixed(2) })
		: "";
	let yearsSinceDeath = person.dfdate
		? t("person.yearsAgo", { value: ((now - person.dfdate.getTime()) / YEAR).toFixed(2) })
		: "";
	const personProps: Record<string, any> = {
		[t("person.firstName")]: person.fn,
		[t("person.middleName")]: person.mn,
		[t("person.surname")]: person.sn,
		[t("person.occupation")]: person.occu,
		...(person.bfdate
			? { [t("person.birthday")]: `${utcDate(person.bfdate)} ${age}` }
			: {}),
		[t("person.location")]: person.pl_full,
		[t("person.email")]: person.email,
		...(person.dfdate
			? { [t("person.deathday")]: `${utcDate(person.dfdate)} ${yearsSinceDeath}` }
			: {}),
		...(person.dreason
			? { [t("person.deathReason")]: person.dreason }
			: {}),
		[t("person.edited")]: utcDate(person.de),
	};
	const spouseList = person.spouse
		? Array.isArray(person.spouse)
			? person.spouse
			: [person.spouse]
		: [];
	const people = await getPeople();
	const childrenTree = buildChildrenTreeFrom(people, person.id);
	// Children recorded via father/mother links but grouped under no spouse.
	const groupedChildIds = new Set(
		spouseList.flatMap((s) => (s.child ?? []).map((c) => c.id)),
	);
	const leftoverChildren = people.filter(
		(p) =>
			(p.father?.id === person.id || p.mother?.id === person.id) &&
			!groupedChildIds.has(p.id),
	);
	return (
		<div>
			<h4 className="mt-3">{t("person.parents")}</h4>
			<div className="d-flex gap-3 align-items-center">
				<div style={{ flex: 1 }}>
					{person.father?.id && <ClickableFace id={person.father.id} />}
					{!person.father?.id && <AddParentPane id={person.id} type="father" />}
				</div>
				<div
					className="fs-3 fw-bold text-muted"
					style={{ minWidth: 32, textAlign: "center" }}
					aria-hidden="true"
				>
					+
				</div>
				<div style={{ flex: 1 }}>
					{person.mother?.id && <ClickableFace id={person.mother.id} />}
					{!person.mother?.id && <AddParentPane id={person.id} type="mother" />}
				</div>
			</div>
			<div
				className="text-center fs-3 text-muted mb-3"
				aria-hidden="true"
			>
				↓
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
							{t("person.history")}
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
							{t("person.about", { name: person.fn || person.fullname })}
						</div>
						<div style={{ whiteSpace: "pre-wrap" }}>{person.comment}</div>
					</div>
				)}
			</div>

			<div className="d-flex justify-content-between align-items-center">
				<h4 className="mt-3">{t("person.descendants")}</h4>
				<AddSpousePane to={person.id} />
			</div>
			<div className="d-flex flex-wrap gap-3 mb-3">
				{spouseList.map((spouse) => (
					<SpouseAndChildrenInfo
						person={person}
						spouseData={spouse}
						key={spouse.id}
					/>
				))}
				{leftoverChildren.length > 0 && (
					<div className="card" style={{ flex: "1 1 300px", maxWidth: 420 }}>
						<div className="card-header fw-semibold">
							{t("person.children")}
						</div>
						<div className="card-body d-flex flex-column gap-2">
							{leftoverChildren.map((cp) => (
								<ClickableFace key={cp.id} id={cp.id} />
							))}
						</div>
					</div>
				)}
			</div>

			<CommentList person={person} className="mb-3" />

			<h4 className="mt-3">{t("person.descendantsChart")}</h4>
			<div className="text-muted small mb-2">
				{t("person.chartHint")}
			</div>
			<ApexTreeClient
				key={`${person.id}-${locale}`}
				id="descendants"
				data={childrenTree || undefined}
				direction="top"
				highlightId={person.id}
				linkMode="person"
			/>
		</div>
	);
}
