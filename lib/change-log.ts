import { nanoid } from "nanoid";
import { getDb } from "./pg-sql/db-config";
import { getPageSession } from "./auth-session";

/**
 * Audit trail for person edits: one row per field change (or structural
 * action) with old/new values, actor and timestamp. Logging never throws:
 * a failed insert is reported to the server log but must not break the
 * underlying mutation.
 */
export interface ChangeLogInput {
	personId?: string | null;
	personName?: string | null;
	action: string;
	field?: string | null;
	oldValue?: string | null;
	newValue?: string | null;
}

export const TRACKED_PERSON_FIELDS = [
	"fn",
	"mn",
	"sn",
	"msn",
	"email",
	"sex",
	"occu",
	"bfdate",
	"dfdate",
	"dreason",
	"pl_full",
	"pl_short",
	"bplace",
	"bfplace",
	"comment",
	"alive",
] as const;

function normalizeValue(value: unknown): string | null {
	if (value === null || value === undefined || value === "") {
		return null;
	}
	if (value instanceof Date) {
		if (isNaN(value.getTime())) return null;
		// pg parses DATE columns as local-midnight Dates; use local
		// calendar components (toISOString would shift the day in
		// positive-offset timezones and cause false diffs vs form input).
		const y = value.getFullYear();
		const m = String(value.getMonth() + 1).padStart(2, "0");
		const d = String(value.getDate()).padStart(2, "0");
		return `${y}-${m}-${d}`;
	}
	if (typeof value === "object") {
		return JSON.stringify(value);
	}
	return String(value);
}

export async function logChange(input: ChangeLogInput): Promise<void> {
	try {
		const session = await getPageSession().catch(() => null);
		const db = await getDb();
		await db.query(
			`insert into "family-tree".change_log
				(id, person_id, person_name, actor_email, actor_person_id, action, field, old_value, new_value)
			 values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
			[
				nanoid(10),
				input.personId ?? null,
				input.personName ?? null,
				session?.user ?? null,
				session?.personId ?? null,
				input.action,
				input.field ?? null,
				input.oldValue ?? null,
				input.newValue ?? null,
			],
		);
	} catch (e) {
		console.error("change log insert failed", e);
	}
}

/** Logs one row per changed tracked field between two person records. */
export async function logFieldChanges(input: {
	personId: string;
	personName?: string | null;
	before: Record<string, unknown>;
	after: Record<string, unknown>;
}): Promise<void> {
	for (const field of TRACKED_PERSON_FIELDS) {
		if (!(field in input.after)) continue;
		const oldValue = normalizeValue(input.before[field]);
		const newValue = normalizeValue(input.after[field]);
		if (oldValue === newValue) continue;
		await logChange({
			personId: input.personId,
			personName: input.personName,
			action: "update",
			field,
			oldValue,
			newValue,
		});
	}
}
