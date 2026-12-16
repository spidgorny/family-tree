import { PersonRow } from "../test/types.ts";
import Link from "next/link";
import Image from "next/image";
import { getPerson } from "../app/person/[id]/form-actions.ts";
import { placeholderAvatar } from "../lib/common/placeholder-avatar.ts";
import { getTranslator } from "../lib/i18n-server";

export async function ClickableFace(props: { id: string }) {
	const person = (await getPerson(props.id)) as PersonRow;
	const t = await getTranslator();
	if (!person) return <div>No Person with id=[{props.id}]</div>;
	return (
		<div className="border rounded-3 p-1 d-flex gap-2">
			<Link href={`/person/${person.id}`}>
				{person.doc?.preview ? (
					// eslint-disable-next-line @next/next/no-img-element -- data URL; object-fit avoids aspect distortion
					<img
						src={`data:image/png;base64,${person.doc.preview}`}
						width={64}
						height={64}
						alt={t("photo.face")}
						className="rounded-circle"
						style={{ objectFit: "cover" }}
					/>
				) : (
					<Image
						src={placeholderAvatar(person.sex)}
						width={64}
						height={64}
						alt={t("photo.noPhoto")}
					/>
				)}
			</Link>
			<div>
				<h6>
					<Link href={`/person/${person.id}`}>{person.fullname}</Link>
				</h6>
				<div style={{ fontSize: "8pt" }}>
					{person.bfdate?.toISOString().substring(0, 10)}
				</div>
			</div>
		</div>
	);
}
