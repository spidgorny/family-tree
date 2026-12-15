import type { Metadata } from "next";
import Link from "next/link";
import { getPeople } from "../person/[id]/form-actions";
import { getPageSession, getSessionPerson } from "../../lib/auth-session";
import { photoUrlForPerson } from "../../lib/common/tree-builders";
import {
	WholeTreeChart,
	type WholeTreeNode,
} from "../../components/whole-tree-chart";

export const metadata: Metadata = {
	title: "Whole tree",
	description:
		"The whole family tree — all people, couples, ancestors and descendants in one chart.",
};

export default async function WholeTreePage() {
	const session = await getPageSession();
	const sessionPerson = await getSessionPerson(session);
	const people = await getPeople();
	const ids = new Set(people.map((p) => p.id));

	// Filter spouse/parent references to people that actually exist
	// (drops legacy phantom spouse placeholders such as "aaa").
	const nodes: WholeTreeNode[] = people.map((p) => {
		const pids = Array.from(
			new Set(
				(p.spouse ?? [])
					.map((s) => s.id)
					.filter((id) => id && id !== p.id && ids.has(id)),
			),
		);
		return {
			id: p.id,
			...(pids.length ? { pids } : {}),
			...(p.father?.id && ids.has(p.father.id) ? { fid: p.father.id } : {}),
			...(p.mother?.id && ids.has(p.mother.id) ? { mid: p.mother.id } : {}),
			name: p.fullname,
			gender: p.sex === "0" || p.sex === "F" ? "female" : "male",
			img: photoUrlForPerson(p),
		};
	});

	return (
		<div>
			<div className="d-flex justify-content-between align-items-center my-3">
				<h4 className="mb-0">Whole family tree</h4>
				<Link href="/" className="btn btn-outline-primary btn-sm">
					Focal chart
				</Link>
			</div>
			<div className="text-muted small mb-2">
				All {people.length} people in one chart, centered on you. Drag to
				pan, scroll to zoom, click a person to open their page. Use the
				expand buttons on cards (or the toolbar) to unfold other branches.
			</div>
			<div className="card">
				<div className="card-body p-0">
					<WholeTreeChart nodes={nodes} centerId={sessionPerson?.id} />
				</div>
			</div>
		</div>
	);
}
