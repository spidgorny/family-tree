"use client";
import { PersonLink } from "./person-link";
import { useContext } from "react";
import { SearchContext } from "./search-context";
import { usePeople } from "../components/use-people.tsx";
import { PersonRow, PersonRowNormalized } from "../test/types.ts";
import { transliterate as tr } from "transliteration";
import { useState } from "react";
import { useMediaQuery } from "usehooks-ts";
import { useTranslation } from "../lib/i18n-client";

export function PeopleList() {
	const context = useContext(SearchContext);
	const { t } = useTranslation();
	const { people } = usePeople();
	// On mobile the list starts collapsed so the chart/content is visible
	// immediately; the toggle in the card header expands it. Desktop
	// (≥768px) always shows the list.
	const isLargeScreen = useMediaQuery("(min-width: 768px)", {
		defaultValue: true,
	});
	const [mobileOpen, setMobileOpen] = useState(false);
	const open = !!isLargeScreen || mobileOpen;
	let searchString = context.q.toLowerCase();
	const searchResults = context.q
		? people.filter((x: PersonRowNormalized) => {
				let fullName = x.fullname?.toLowerCase() ?? "";
				return (
					fullName.includes(searchString) ||
					tr(fullName).includes(searchString) ||
					fullName.includes(tr(searchString))
				);
			})
		: people;
	return (
		<div className="col-12 col-md-3 py-3 app-sidebar-col">
			<div className="card people-list-card h-100 d-flex flex-column">
				<div className="card-header p-2 d-flex gap-2 align-items-center">
					<input
						type="search"
						className="form-control flex-grow-1"
						placeholder={t("people.searchPeople")}
						aria-label={t("people.searchPeople")}
						value={context.q}
						onChange={(e) => context.onChange(e.target.value)}
					/>
					<button
						type="button"
						className="btn btn-outline-secondary btn-sm d-md-none text-nowrap"
						onClick={() => setMobileOpen((v) => !v)}
						aria-expanded={open}
						aria-label={t("people.togglePeopleList")}
					>
						{open ? "▲" : "▼"}
					</button>
				</div>
				{open && (
					<div
						className="card-body p-0 overflow-y-auto flex-grow-1"
						style={{ minHeight: 0 }}
					>
					<ul className="list-group list-group-flush">
						{searchResults.length === 0 ? (
							<li className="list-group-item text-muted">
								{t("people.noPeopleFound")}
							</li>
						) : (
							searchResults.map((person: PersonRowNormalized) => (
								<li
									key={person.id}
									className="list-group-item text-truncate py-1"
								>
									<PersonLink person={person} />
								</li>
							))
						)}
						</ul>
					</div>
				)}
			</div>
		</div>
	);
}
