export function escapeChartText(value: string): string {
	return value.replace(
		/[&<>"']/g,
		(character) =>
			({
				"&": "&amp;",
				"<": "&lt;",
				">": "&gt;",
				'"': "&quot;",
				"'": "&#39;",
			})[character]!,
	);
}

export function chartNodeTemplate({
	content,
	id,
	imageUrl,
	faceLabel,
	moreLabel,
	sex,
	highlighted,
	linkMode,
}: {
	content: string;
	id: string;
	imageUrl?: string;
	faceLabel: string;
	moreLabel: string;
	sex?: string;
	highlighted: boolean;
	linkMode?: "chart" | "person";
}): string {
	const safeId = escapeChartText(id);
	const encodedId = encodeURIComponent(id);
	const personHref = `/person/${encodedId}`;
	const nameHref = linkMode === "person" ? personHref : `?person=${encodedId}`;
	const nodeBorder = highlighted
		? "border: 2px solid #39ff14; box-shadow: 0 0 8px #39ff14, 0 0 18px rgba(57,255,20,.55); background-color: #c1f7c1;"
		: "border: solid 1px silver;";
	const image =
		imageUrl?.startsWith("/") && !imageUrl.startsWith("//")
			? `<img src="${escapeChartText(imageUrl)}" width="32" height="32" class="rounded-circle d-block mx-auto bg-dark" alt="${escapeChartText(faceLabel)}"/>`
			: `<div class="d-block border rounded-circle mx-auto" style="width:32px; height:32px"></div>`;

	return `<div xmlns="http://www.w3.org/1999/xhtml" style="display:contents; width: 100%; height: 100%;">
<div class="person-card" data-person-id="${safeId}" style='display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 100%; padding-top: 3px; cursor: pointer; ${nodeBorder} border-radius:5px'>
<div style="flex-grow: 1;">
${image}
<a href="${nameHref}" style="display: block; font-size: 9pt; text-decoration: none; line-height: 0.9em" class="CleverLink">${escapeChartText(content)}</a>
</div>
<div style="min-height: 0.5em; width: 100%; background-color: ${sex === "1" ? "#8dd7fe" : "#e0b9fe"}; font-size: 8pt">
<a href="${personHref}" style="text-decoration: none" class="CleverLink">${escapeChartText(moreLabel)}</a>
</div>
</div>
</div>`;
}
