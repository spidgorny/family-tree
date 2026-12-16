"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { addChild } from "../form-actions.ts";
import { usePeople } from "../../../../components/use-people.tsx";
import { PersonPicker } from "../../../../components/person-picker.tsx";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function SelectChild(props: {
	to: string;
	spouseId: string;
	onClose: () => void;
}) {
	let { people } = usePeople();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const { t } = useTranslation();
	const { pending } = useFormStatus();
	return (
		<form
			action={async (formData: FormData) => {
				await addChild(props.to, props.spouseId, formData);
				props.onClose();
			}}
		>
			<PersonPicker
				people={people}
				excludeId={props.to}
				selectedId={selectedId}
				onSelect={setSelectedId}
			/>
			<input type="hidden" name="childId" value={selectedId ?? ""} />
			<SaveButton type="submit" disabled={pending || !selectedId}>
				{t("common.submit")}
			</SaveButton>
		</form>
	);
}
