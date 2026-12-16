"use client";

import { useFormStatus } from "react-dom";
import { savePerson } from "../form-actions.ts";
import { PersonRowNormalized } from "../../../../test/types.ts";
import { utcDate } from "../../../../lib/common/date.ts";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function EditPersonForm(props: {
	person: PersonRowNormalized;
	onClose: () => void;
}) {
	const { pending } = useFormStatus();
	const { t } = useTranslation();
	return (
		<form
			action={async (formData: FormData) => {
				await savePerson(props.person.id, formData);
				props.onClose();
			}}
		>
			<label className="form-label d-block mb-3">
				{t("forms.emailAddress")}
				<input
					name="email"
					type="email"
					className="form-control"
					placeholder="name@example.com"
					defaultValue={props.person.email}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.firstName")}
				<input
					name="fn"
					className="form-control"
					defaultValue={props.person.fn}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.middleName")}
				<input
					name="mn"
					className="form-control"
					defaultValue={props.person.mn}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.surname")}
				<input
					name="sn"
					className="form-control"
					defaultValue={props.person.sn}
				/>
			</label>
			<div>
				{t("forms.sexAssignedAtBirth")}
				<label className="form-label d-block">
					<input
						name="sex"
						type="radio"
						className="form-check-inline"
						value={1}
						defaultChecked={props.person.sex === "1"}
					/>{" "}
					{t("person.male")}
				</label>
				<label className="form-label d-block">
					<input
						name="sex"
						type="radio"
						className="form-check-inline"
						value={0}
						defaultChecked={props.person.sex === "0"}
					/>{" "}
					{t("person.female")}
				</label>
			</div>
			<label className="form-label d-block mb-3">
				{t("person.location")}
				<input
					name="pl_full"
					className="form-control"
					defaultValue={props.person.pl_full}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.occupation")}
				<input
					name="occu"
					className="form-control"
					defaultValue={props.person.occu}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("forms.dateOfBirth", { date: utcDate(props.person.bfdate) ?? "" })}
				<input
					name="bfdate"
					type="date"
					className="form-control"
					defaultValue={utcDate(props.person.bfdate) ?? ""}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.birthPlace")}
				<input
					name="bplace"
					className="form-control"
					defaultValue={props.person.bplace}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("forms.dateOfDeath")}
				<input
					name="dfdate"
					type="date"
					className="form-control"
					defaultValue={props.person.dfdate?.toISOString() ?? ""}
				/>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.comment")}
				<textarea
					name="comment"
					className="form-control"
					defaultValue={props.person.comment}
				></textarea>
			</label>
			<label className="form-label d-block mb-3">
				{t("person.deathReason")}
				<textarea
					name="dreason"
					className="form-control"
					defaultValue={props.person.dreason}
				></textarea>
			</label>
			<SaveButton type="submit" disabled={pending}>
				{t("common.submit")}
			</SaveButton>
		</form>
	);
}
