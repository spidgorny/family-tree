"use client";

import { PersonRowNormalized } from "../test/types";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslation } from "../lib/i18n-client";

export function PersonLink(props: { person: PersonRowNormalized }) {
	const { t } = useTranslation();
	const pathname = usePathname();
	const queryString = useSearchParams();
	const isActive =
		pathname?.includes(props.person.id) ||
		queryString?.get("person") === props.person.id;
	return (
		<Link
			href={`/person/${props.person.id}`}
			className={
				isActive ? "fw-bold text-decoration-underline" : "text-decoration-none"
			}
		>
			<span className="me-1" aria-hidden="true">
				{props.person.sex === "1" ? (
					<span className="text-danger">♂️</span>
				) : (
					<span className="text-info">♀️</span>
				)}
			</span>
			<span className="visually-hidden">
				{props.person.sex === "1" ? t("person.male") : t("person.female")}:
			</span>
			{props.person.fullname}
		</Link>
	);
}
