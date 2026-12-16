"use client";

import { useState } from "react";
import { SelectChild } from "./select-child.tsx";
import { AddAnyPerson } from "../spouse/add-spouse-form.tsx";
import { SlidingPaneAutoWidth } from "../../../../components/sliding-page-auto-width.tsx";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { PersonRowNormalized } from "../../../../test/types.ts";
import { useTranslation } from "../../../../lib/i18n-client";

export function AddChildPane(props: {
	id: string;
	person: PersonRowNormalized;
	spouse: PersonRowNormalized;
}) {
	const [state, setState] = useState(false);
	const { t } = useTranslation();
	const firstName = (p: PersonRowNormalized) => p.fn?.trim() || p.fullname;
	const parentsLabel = `${firstName(props.person)} + ${firstName(props.spouse)}`;

	return (
		<div>
			<SaveButton onClick={() => setState(true)}>
				{t("panes.addChildTo", { parents: parentsLabel })}
			</SaveButton>
			<SlidingPaneAutoWidth
				isOpen={state}
				title={t("panes.newChildOf", { parents: parentsLabel })}
				onRequestClose={() => setState(false)}
			>
				<h4>{t("panes.selectChild")}</h4>
				<SelectChild
					to={props.id}
					spouseId={props.spouse.id}
					onClose={() => setState(false)}
				/>

				<hr
					className="my-4"
					style={{ borderTop: "2px dashed #adb5bd", opacity: 1 }}
				/>

				<h4>{t("panes.addPerson")}</h4>
				<AddAnyPerson onClose={() => setState(false)} />
			</SlidingPaneAutoWidth>
		</div>
	);
}
