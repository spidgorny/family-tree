"use client";

import { useState } from "react";
import { SelectParent } from "./edit/select-person.tsx";
import { SlidingPaneAutoWidth } from "../../../components/sliding-page-auto-width.tsx";
import { Button } from "react-bootstrap";
import { useTranslation } from "../../../lib/i18n-client";

export function AddParentPane(props: {
	id: string;
	type: "father" | "mother";
}) {
	const [state, setState] = useState(false);
	const { t } = useTranslation();

	return (
		<div>
			<Button onClick={() => setState(true)}>
				{t(props.type === "father" ? "person.addFather" : "person.addMother")}
			</Button>
			<SlidingPaneAutoWidth
				isOpen={state}
				title={t("panes.newParent")}
				onRequestClose={() => setState(false)}
			>
				<h4>{t("panes.selectParent")}</h4>
				<SelectParent
					to={props.id}
					type={props.type}
					onClose={() => setState(false)}
				/>
			</SlidingPaneAutoWidth>
		</div>
	);
}
