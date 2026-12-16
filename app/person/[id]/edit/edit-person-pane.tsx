"use client";

import { useState } from "react";
import { EditPersonForm } from "./edit-person-form.tsx";
import { PersonRowNormalized } from "../../../../test/types.ts";
import { SlidingPaneAutoWidth } from "../../../../components/sliding-page-auto-width.tsx";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function EditPersonPane(props: { person: PersonRowNormalized }) {
	const [state, setState] = useState(false);
	const { t } = useTranslation();

	return (
		<div>
			<SaveButton onClick={() => setState(true)}>{t("person.editPerson")}</SaveButton>
			<SlidingPaneAutoWidth
				isOpen={state}
				title={t("person.editPerson")}
				onRequestClose={() => setState(false)}
			>
				<EditPersonForm person={props.person} onClose={() => setState(false)} />
			</SlidingPaneAutoWidth>
		</div>
	);
}
