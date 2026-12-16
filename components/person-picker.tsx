"use client";

import { useEffect, useMemo, useState } from "react";
import { transliterate as tr } from "transliteration";
import { PersonRowNormalized } from "../test/types.ts";
import { useTranslation } from "../lib/i18n-client";

/**
 * Filterable list of people for picking one (spouse/parent/child selects).
 * The filter input sits on top; clicking a row selects it (controlled via
 * selectedId/onSelect). The surrounding form submits selectedId, usually
 * through a hidden input.
 */
export function PersonPicker(props: {
	people: PersonRowNormalized[];
	excludeId?: string;
	selectedId: string | null;
	onSelect: (id: string | null) => void;
}) {
	const [query, setQuery] = useState("");
	const { t } = useTranslation();

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return props.people.filter((person) => {
			if (person.id === props.excludeId) return false;
			if (!q) return true;
			const fullName = person.fullname?.toLowerCase() ?? "";
			return (
				fullName.includes(q) ||
				tr(fullName).includes(q) ||
				fullName.includes(tr(q))
			);
		});
	}, [props.people, props.excludeId, query]);

	// Keep the selection pointing at a visible person.
	useEffect(() => {
		if (
			filtered.length > 0 &&
			!filtered.some((p) => p.id === props.selectedId)
		) {
			props.onSelect(filtered[0].id);
		}
		if (filtered.length === 0 && props.selectedId !== null) {
			props.onSelect(null);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [filtered]);

	return (
		<div>
			<input
				type="search"
				className="form-control mb-2"
				placeholder={t("people.searchPeople")}
				aria-label={t("people.searchPeople")}
				value={query}
				onChange={(e) => setQuery(e.target.value)}
			/>
			<div
				className="list-group overflow-y-auto border rounded mb-3"
				style={{ maxHeight: 260 }}
			>
				{filtered.length === 0 ? (
					<div className="list-group-item text-muted">
						{t("people.noPeopleFound")}
					</div>
				) : (
					filtered.map((person) => (
						// Rows are divs (not <button>) and flex-shrink-0:
						// in the height-constrained slide pane the flex
						// column otherwise shrinks rows to padding height,
						// clipping the text (invisible names on mobile).
						<div
							key={person.id}
							role="button"
							tabIndex={0}
							className={`list-group-item list-group-item-action text-start py-1 text-truncate flex-shrink-0${
								person.id === props.selectedId ? " active" : ""
							}`}
							aria-pressed={person.id === props.selectedId}
							onClick={() => props.onSelect(person.id)}
							onKeyDown={(e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									props.onSelect(person.id);
								}
							}}
						>
							{person.fullname}
						</div>
					))
				)}
			</div>
		</div>
	);
}
