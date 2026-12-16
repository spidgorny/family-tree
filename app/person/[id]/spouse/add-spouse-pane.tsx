"use client";

import { useState } from "react";
import { SelectSpouse } from "./select-spouse.tsx";
import { AddSpouseForm } from "./add-spouse-form.tsx";
import { SlidingPaneAutoWidth } from "../../../../components/sliding-page-auto-width.tsx";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function AddSpousePane(props: { to: string }) {
	const [state, setState] = useState(false);
	const { t } = useTranslation();

	return (
		<div>
			<SaveButton onClick={() => setState(true)}>{t("panes.addSpouse")}</SaveButton>
			<SlidingPaneAutoWidth
				isOpen={state}
				title={t("panes.newSpouse")}
				onRequestClose={() => setState(false)}
			>
				<h4>{t("panes.selectSpouse")}</h4>
				<SelectSpouse to={props.to} onClose={() => setState(false)} />

				<hr
					className="my-4"
					style={{ borderTop: "2px dashed #adb5bd", opacity: 1 }}
				/>

				<h4>{t("panes.newPersonAddSpouse")}</h4>
				<AddSpouseForm to={props.to} onClose={() => setState(false)} />
			</SlidingPaneAutoWidth>
		</div>
	);
}
