"use client";
import { useState } from "react";
import { SaveButton } from "spidgorny-react-helpers/save-button.tsx";
import SlidingPane from "react-sliding-pane";
import { PersonRowNormalized } from "../../../../test/types.ts";
import { addComment, addPerson } from "../form-actions.ts";
import { useFormStatus } from "react-dom";
import { useClientSession } from "../../../../lib/use-client-session.tsx";
import { useStateObj } from "spidgorny-react-helpers/use-state-obj.tsx";
import { Alert } from "react-bootstrap";
import { SlidingPaneAutoWidth } from "../../../../components/sliding-page-auto-width.tsx";
import { useTranslation } from "../../../../lib/i18n-client";

export function AddCommentPane(props: { person: PersonRowNormalized }) {
	const [state, setState] = useState(false);
	const { t } = useTranslation();

	return (
		<div>
			<SaveButton onClick={() => setState(true)}>{t("panes.addComment")}</SaveButton>
			<SlidingPaneAutoWidth
				isOpen={state}
				title={t("panes.addComment")}
				onRequestClose={() => setState(false)}
			>
				<AddCommentForm person={props.person} onClose={() => setState(false)} />
			</SlidingPaneAutoWidth>
		</div>
	);
}

function AddCommentForm(props: {
	person: PersonRowNormalized;
	onClose: () => void;
}) {
	const session = useClientSession();
	const { t } = useTranslation();
	const error = useStateObj<Error | null>(null);
	const { pending } = useFormStatus();
	let user = session.user;
	return (
		<form
			action={async (formData: FormData) => {
				error.set(null);
				try {
					await addComment(props.person.id, formData);
					props.onClose();
				} catch (e) {
					console.error(e);
					error.set(e);
				}
			}}
		>
			<label className="form-label d-block mb-3">
				{t("panes.commentBy")} <output>{user?.email ?? t("panes.nobody")}</output>
			</label>
			<label className="form-label d-block mb-3">
				<textarea
					name="bodytext"
					className="form-control"
					style={{ height: "30em" }}
				/>
			</label>

			<SaveButton type="submit" className="btn btn-primary" disabled={pending}>
				{t("common.submit")}
			</SaveButton>

			<ErrorAlert error={error.value} />
		</form>
	);
}

export function ErrorAlert(props: { error?: Error | null }) {
	if (!props.error) {
		return null;
	}

	return (
		<Alert variant="danger" className="my-3">
			{props.error.message}
		</Alert>
	);
}
