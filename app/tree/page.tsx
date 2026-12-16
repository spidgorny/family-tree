import type { Metadata } from "next";
import Link from "next/link";
import { getPeople } from "../person/[id]/form-actions";
import { getPageSession, getSessionPerson } from "../../lib/auth-session";
import { getTranslator } from "../../lib/i18n-server";
import { layoutWholeTree } from "../../lib/common/whole-tree-layout";
import { WholeTreeGraph } from "../../components/whole-tree-graph";

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslator();
	return {
		title: { absolute: `${t("tree.metaTitle")} | Family Tree` },
		description: t("tree.metaDescription"),
	};
}

export default async function WholeTreePage() {
	const session = await getPageSession();
	if (!session.user) return null;
	const t = await getTranslator();
	const sessionPerson = await getSessionPerson(session);
	const people = await getPeople();
	const layout = layoutWholeTree(people);

	return (
		<div>
			<div className="d-flex justify-content-between align-items-center my-3">
				<h4 className="mb-0">{t("tree.heading")}</h4>
				<Link href="/" className="btn btn-outline-primary btn-sm">
					{t("tree.focalChart")}
				</Link>
			</div>
			<div className="text-muted small mb-2">
				{t("tree.hint", { count: people.length })}
			</div>
			<div className="card">
				<div className="card-body p-0">
					<WholeTreeGraph
						layout={layout}
						focusPersonId={sessionPerson?.id}
					/>
				</div>
			</div>
		</div>
	);
}
