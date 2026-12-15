"use client";
import { PersonLink } from "./person-link";
import { useContext } from "react";
import { SearchContext } from "./search-context";
import { usePeople } from "../components/use-people.tsx";
import { PersonRow, PersonRowNormalized } from "../test/types.ts";
import { transliterate as tr } from "transliteration";

export function PeopleList() {
	const context = useContext(SearchContext);
	const { people } = usePeople();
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
		<div className="col-12 col-md-3 py-3">
			<div className="card people-list-card">
				<div className="card-header p-2">
					<input
						type="search"
						className="form-control"
						placeholder="Search people…"
						aria-label="Search people"
						value={context.q}
						onChange={(e) => context.onChange(e.target.value)}
					/>
				</div>
				<div
					className="card-body p-0 overflow-y-auto"
					style={{ maxHeight: "70vh" }}
				>
					<ul className="list-group list-group-flush">
						{searchResults.length === 0 ? (
							<li className="list-group-item text-muted">No people found</li>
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
			</div>
		</div>
	);
}
