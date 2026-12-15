/**
 * Placeholder portrait for people without a photo.
 * DB sex encoding: "1" (legacy "M") = male, "0" (legacy "F") = female.
 */
export function placeholderAvatar(sex?: string | null): string {
	return sex === "0" || sex === "F"
		? "/noface-female.png"
		: "/noface-male.png";
}
