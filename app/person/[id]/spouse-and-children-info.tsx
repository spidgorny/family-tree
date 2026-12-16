import Link from "next/link";
import { ClickableFace } from "../../../components/clickable-face.tsx";
import { AddChildPane } from "./child/add-child-pane.tsx";
import { getPerson } from "./form-actions.ts";
import { PersonRowNormalized, Spouse } from "../../../test/types.ts";
import { getTranslator } from "../../../lib/i18n-server";
import { PersonImage } from "../../person-image.tsx";
import { utcDate } from "../../../lib/common/date.ts";

/**
 * One partner's card in the Descendants section: partner in the card
 * header, their children beneath them in the body, add-child in the
 * footer. Partners render side by side (flex-wrap in the parent page).
 * Legacy phantom spouse ids (no such person) still show their children
 * under an "Unknown partner" header.
 */
export async function SpouseAndChildrenInfo(props: {
	person: PersonRowNormalized;
	spouseData: Spouse;
}) {
	const t = await getTranslator();
	const spousePerson = props.spouseData.id
		? await getPerson(props.spouseData.id)
		: null;
	const children = props.spouseData.child ?? [];
	const lifespan = spousePerson
		? [utcDate(spousePerson.bfdate), utcDate(spousePerson.dfdate)]
				.filter(Boolean)
				.join(" – ")
		: "";

	return (
		<div className="card" style={{ flex: "1 1 300px", maxWidth: 420 }}>
			<div className="card-header d-flex align-items-center gap-2">
				{spousePerson ? (
					<>
						<PersonImage person={spousePerson} width={48} />
						<div>
							<Link
								href={`/person/${spousePerson.id}`}
								className="fw-semibold text-decoration-none"
							>
								{spousePerson.fullname}
							</Link>
							{lifespan && (
								<div className="small text-muted">{lifespan}</div>
							)}
						</div>
					</>
				) : (
					<span className="fw-semibold">{t("panes.unknownPartner")}</span>
				)}
			</div>
			<div className="card-body d-flex flex-column gap-2">
				{children.length > 0 ? (
					children.map((child) => (
						<ClickableFace key={child.id} id={child.id} />
					))
				) : (
					<span className="text-muted small">{t("person.noChildren")}</span>
				)}
			</div>
			{spousePerson && (
				<div className="card-footer">
					<AddChildPane
						id={props.person.id}
						person={props.person}
						spouse={spousePerson}
					/>
				</div>
			)}
		</div>
	);
}
