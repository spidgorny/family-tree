"use client";

import { useFormStatus } from "react-dom";
import { addPerson, addSpouse } from "../form-actions.ts";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function AddSpouseForm(props: { to: string; onClose: () => void }) {
	return (
		<form
			action={async (formData: FormData) => {
				await addSpouse(props.to, formData);
				props.onClose();
			}}
		>
			<NewPersonForm />
		</form>
	);
}

export function AddAnyPerson(props: { onClose: () => void }) {
	return (
		<form
			action={async (formData: FormData) => {
				await addPerson(formData);
				props.onClose();
			}}
		>
			<NewPersonForm />
		</form>
	);
}

export function NewPersonForm(props: {}) {
	const { pending } = useFormStatus();
	const { t } = useTranslation();
	return (
		<div>
			<label className="form-label d-block mb-3">
				{t("forms.emailAddress")}
				<input
					name="email"
					type="email"
					className="form-control"
					placeholder="name@example.com"
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.firstName")}
				<input name="fn" className="form-control" />
			</label>
			<label className="form-label d-block mb-3">
				{t("person.middleName")}
				<input name="mn" className="form-control" />
			</label>
			<label className="form-label d-block mb-3">
				{t("person.surname")}
				<input name="sn" className="form-control" />
			</label>
			<SaveButton type="submit" disabled={pending}>
				{t("common.submit")}
			</SaveButton>
		</div>
	);
}
