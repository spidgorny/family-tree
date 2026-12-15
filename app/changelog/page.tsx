import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "../../lib/pg-sql/db-config";

export const metadata: Metadata = {
	title: "Change log",
	description: "Who changed what in the family tree, with old and new values.",
};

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
	fn: "First name",
	mn: "Middle name",
	sn: "Surname",
	msn: "Maiden name",
	email: "Email",
	sex: "Sex",
	occu: "Occupation",
	bfdate: "Birthday",
	dfdate: "Death day",
	dreason: "Death reason",
	pl_full: "Location",
	pl_short: "Short location",
	bplace: "Birth place",
	bfplace: "Death place",
	comment: "Comment",
	alive: "Alive",
	father: "Father",
	mother: "Mother",
	"default photo": "Default photo",
	photo: "Photo",
};

const ACTION_LABELS: Record<string, string> = {
	update: "Edited",
	add_person: "Added person",
	add_spouse: "Added spouse",
	add_child: "Added child",
	add_parent: "Added parent",
	add_comment: "Added comment",
	set_default_photo: "Changed default photo",
	photo_upload: "Uploaded photo",
};

const COLUMNS =
	"id, person_id, person_name, actor_email, action, field, old_value, new_value, created_at::text as created_at";

export default async function ChangeLogPage(props: {
	searchParams: Promise<{ person?: string }>;
}) {
	const { person: personId } = await props.searchParams;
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
					{headingPerson ? `Changes for ${headingPerson}` : "Change log"}
				</h4>
				{personId && (
					<Link href="/changelog" className="btn btn-outline-primary btn-sm">
						All changes
					</Link>
				)}
			</div>
			<div className="text-muted small mb-2">
				Latest {rows.length} recorded changes, newest first.
			</div>
			<div className="card">
				<div className="table-responsive">
					<table className="table table-striped table-hover mb-0">
						<thead>
							<tr>
								<th>When</th>
								<th>Who</th>
								<th>Person</th>
								<th>Change</th>
								<th>Old → New</th>
							</tr>
						</thead>
						<tbody>
							{rows.length === 0 ? (
								<tr>
									<td colSpan={5} className="text-muted">
										No changes recorded yet.
									</td>
								</tr>
							) : (
								rows.map((row) => (
									<tr key={row.id}>
										<td className="text-nowrap">
											{row.created_at?.substring(0, 16).replace("T", " ")}
										</td>
										<td>{row.actor_email ?? "unknown"}</td>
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
											{ACTION_LABELS[row.action] ??
												row.action.replaceAll("_", " ")}
											{row.field &&
												` · ${FIELD_LABELS[row.field] ?? row.field}`}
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
