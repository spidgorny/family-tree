import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "../../lib/pg-sql/db-config";
import { getTranslator } from "../../lib/i18n-server";
import { getPageSession } from "../../lib/auth-session";

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslator();
	return { title: t("changelog.title") };
}

interface ChangeRow {
	id: string;
	person_id: string | null;
	person_name: string | null;
	actor_email: string | null;
	action: string;
	field: string | null;
	old_value: string | null;
	new_value: string | null;
	created_at: string;
}

const FIELD_LABELS: Record<string, string> = {
	fn: "person.firstName",
	mn: "person.middleName",
	sn: "person.surname",
	msn: "person.maidenName",
	email: "person.email",
	sex: "person.sex",
	occu: "person.occupation",
	bfdate: "person.birthday",
	dfdate: "person.deathday",
	dreason: "person.deathReason",
	pl_full: "person.location",
	pl_short: "person.shortLocation",
	bplace: "person.birthPlace",
	bfplace: "person.deathPlace",
	comment: "person.comment",
	alive: "person.alive",
	father: "person.father",
	mother: "person.mother",
	"default photo": "photo.defaultPhoto",
	photo: "photo.photoField",
};

const ACTION_KEYS: Record<string, string> = {
	update: "changelog.actions.update",
	add_person: "changelog.actions.add_person",
	add_spouse: "changelog.actions.add_spouse",
	add_child: "changelog.actions.add_child",
	add_parent: "changelog.actions.add_parent",
	add_comment: "changelog.actions.add_comment",
	set_default_photo: "changelog.actions.set_default_photo",
	photo_upload: "changelog.actions.photo_upload",
};

const COLUMNS =
	"id, person_id, person_name, actor_email, action, field, old_value, new_value, created_at::text as created_at";

export default async function ChangeLogPage(props: {
	searchParams: Promise<{ person?: string }>;
}) {
	const session = await getPageSession();
	if (!session.user) return null;
	const { person: personId } = await props.searchParams;
	const t = await getTranslator();
	const db = await getDb();
	const rows = (await db.query(
		personId
			? `select ${COLUMNS} from "family-tree".change_log where person_id = $1 order by created_at desc limit 200`
			: `select ${COLUMNS} from "family-tree".change_log order by created_at desc limit 200`,
		personId ? [personId] : [],
	)) as unknown as ChangeRow[];

	const headingPerson = personId
		? (rows.find((r) => r.person_name)?.person_name ?? "Person")
		: null;

	return (
		<div>
			<div className="d-flex justify-content-between align-items-center my-3">
				<h4 className="mb-0">
					{headingPerson ? t("changelog.headingForPerson", { name: headingPerson }) : t("changelog.title")}
				</h4>
				{personId && (
					<Link href="/changelog" className="btn btn-outline-primary btn-sm">
						{t("changelog.allChanges")}
					</Link>
				)}
			</div>
			<div className="text-muted small mb-2">
				{t("changelog.latest", { count: rows.length })}
			</div>
			<div className="card">
				<div className="table-responsive">
					<table className="table table-striped table-hover mb-0">
						<thead>
							<tr>
								<th>{t("changelog.when")}</th>
								<th>{t("changelog.who")}</th>
								<th>{t("changelog.person")}</th>
								<th>{t("changelog.change")}</th>
								<th>{t("changelog.oldToNew")}</th>
							</tr>
						</thead>
						<tbody>
							{rows.length === 0 ? (
								<tr>
									<td colSpan={5} className="text-muted">
										{t("changelog.noChanges")}
									</td>
								</tr>
							) : (
								rows.map((row) => (
									<tr key={row.id}>
										<td className="text-nowrap">
											{row.created_at?.substring(0, 16).replace("T", " ")}
										</td>
										<td>{row.actor_email ?? t("changelog.unknown")}</td>
										<td>
											{row.person_id ? (
												<Link href={`/person/${row.person_id}`}>
													{row.person_name ?? row.person_id}
												</Link>
											) : (
												"—"
											)}
										</td>
										<td>
											{ACTION_KEYS[row.action]
												? t(ACTION_KEYS[row.action])
												: row.action.replaceAll("_", " ")}
											{row.field &&
												` · ${FIELD_LABELS[row.field] ? t(FIELD_LABELS[row.field]) : row.field}`}
										</td>
										<td>
											<span
												className="text-danger text-decoration-line-through"
												title={row.old_value ?? ""}
											>
												{row.old_value || "—"}
											</span>{" "}
											→{" "}
											<span className="text-success" title={row.new_value ?? ""}>
												{row.new_value || "—"}
											</span>
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>
				</div>
			</div>
		</div>
	);
}
