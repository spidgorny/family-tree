"use client";
import { CommentRow } from "../../../../test/types.ts";
import { usePeople } from "../../../../components/use-people.tsx";
import { utcDate } from "../../../../lib/common/date.ts";
import Image from "next/image";
import { useTranslation } from "../../../../lib/i18n-client";
import { placeholderAvatar } from "../../../../lib/common/placeholder-avatar.ts";

export function RenderComment(props: { el: CommentRow }) {
	const { people } = usePeople();
	const { t } = useTranslation();
	const commenter = people.find((x) => x.email === props.el.created_by);
	return (
		<div className="d-flex gap-3">
			<div>
				{commenter?.doc?.preview ? (
					<Image
						src={`data:image/png;base64,${commenter.doc.preview}`}
						width={64}
						height={64}
						alt={t("photo.face")}
						className="rounded-circle"
					/>
				) : (
					<Image
						src={placeholderAvatar(commenter?.sex)}
						width={64}
						height={64}
						alt={t("photo.noPhoto")}
					/>
				)}
			</div>
			<div>
				<div className="fw-bold">{commenter?.fullname}</div>
				{utcDate(props.el.created_at)}
				<pre className="my-3">{props.el.bodytext}</pre>
			</div>
			<hr className="bg-black" />
		</div>
	);
}
