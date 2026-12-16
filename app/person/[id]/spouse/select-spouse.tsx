"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { appendSpouse } from "../form-actions.ts";
import { usePeople } from "../../../../components/use-people.tsx";
import { PersonPicker } from "../../../../components/person-picker.tsx";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function SelectSpouse(props: { to: string; onClose: () => void }) {
	let { people } = usePeople();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const { t } = useTranslation();
	const { pending } = useFormStatus();
	const addSpouseWithTo = appendSpouse.bind(null, props.to);
	return (
		<form
			action={async (formData: FormData) => {
				addSpouseWithTo(formData);
				props.onClose();
			}}
		>
			<PersonPicker
				people={people}
				excludeId={props.to}
				selectedId={selectedId}
				onSelect={setSelectedId}
			/>
			<input type="hidden" name="spouseId" value={selectedId ?? ""} />
			<SaveButton type="submit" disabled={pending || !selectedId}>
				{t("common.submit")}
			</SaveButton>
		</form>
	);
}
