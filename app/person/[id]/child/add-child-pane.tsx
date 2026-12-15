"use client";

import { useState } from "react";
import { SelectChild } from "./select-child.tsx";
import { AddAnyPerson } from "../spouse/add-spouse-form.tsx";
import { SlidingPaneAutoWidth } from "../../../../components/sliding-page-auto-width.tsx";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { PersonRowNormalized } from "../../../../test/types.ts";

export function AddChildPane(props: {
	id: string;
	person: PersonRowNormalized;
	spouse: PersonRowNormalized;
}) {
	const [state, setState] = useState(false);
	const firstName = (p: PersonRowNormalized) => p.fn?.trim() || p.fullname;
	const parentsLabel = `${firstName(props.person)} + ${firstName(props.spouse)}`;

	return (
		<div>
			<SaveButton onClick={() => setState(true)}>
				Add child to {parentsLabel}
			</SaveButton>
			<SlidingPaneAutoWidth
				isOpen={state}
				title={`New child of ${parentsLabel}`}
				onRequestClose={() => setState(false)}
			>
				<h4>Select Child</h4>
				<SelectChild
					to={props.id}
					spouseId={props.spouse.id}
					onClose={() => setState(false)}
				/>

				<hr
					className="my-4"
					style={{ borderTop: "2px dashed #adb5bd", opacity: 1 }}
				/>

				<h4>Add Person</h4>
				<AddAnyPerson onClose={() => setState(false)} />
			</SlidingPaneAutoWidth>
		</div>
	);
}
