"use client";
import { ApexTree } from "../components/apextree/ApexTree";
import { useEffect, useRef } from "react";
import { Node } from "../components/apextree/models";
import {
	TreeDirection,
	TreeOptions,
} from "../components/apextree/settings/Options";
import { PersonRowNormalized } from "../test/types";
import { useRouter } from "next/navigation";
import { useTranslation } from "../lib/i18n-client";

export default function ApexTreeClient(props: {
	id: string;
	data?: Node;
	parentsData?: Node | null;
	childrenData?: Node | null;
	direction?: TreeDirection;
	highlightId?: string;
	/** "chart": clicking a node recenters via ?person= (home). "person": clicking navigates to /person/<id>. */
	linkMode?: "chart" | "person";
}) {
	const router = useRouter();
	const { t } = useTranslation();
	const ref = useRef<HTMLDivElement>(null);
	const graphRef = useRef<any>(null);

	const zoomBy = (factor: number) => {
		const canvas = graphRef.current?.canvas;
		if (!canvas) return;
		const current = canvas.zoom() as number;
		const next = Math.min(5, Math.max(0.05, current * factor));
		canvas.zoom(next);
	};

	useEffect(() => {
		// @ts-ignore
		window.nextRouter = router;
		const options = {
			width: ref.current?.offsetWidth ?? 800,
			height: 1024,
			nodeWidth: 120,
			nodeHeight: 80,
			childrenSpacing: 100,
			siblingSpacing: 30,
			direction: props.direction ?? ("bottom" as TreeDirection),
			canvasStyle: "border: 1px solid black; background: #f6f6f6;",
			enableToolbar: false,
			nodeTemplate: (
				content: string,
				node: Node & PersonRowNormalized & { imageUrl?: string },
			) => {
				const isHighlighted =
					props.highlightId !== undefined &&
					node?.id === props.highlightId;
				const nodeBorder = isHighlighted
					? "border: 2px solid #39ff14; box-shadow: 0 0 8px #39ff14, 0 0 18px rgba(57,255,20,.55); background-color: #c1f7c1;"
					: "border: solid 1px silver;";
				const nameHref =
					props.linkMode === "person"
						? `/person/${node?.id}`
						: `?person=${node?.id}`;
				return `<div xmlns="http://www.w3.org/1999/xhtml" style="display:contents; width: 100%; height: 100%;">
<div class="person-card" data-person-id="${node?.id}" style='display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 100%; padding-top: 3px; cursor: pointer; ${nodeBorder} border-radius:5px'>
<div style="flex-grow: 1;">
${node.imageUrl ? `<img src="${node.imageUrl}" width="32" height="32" class="rounded-circle d-block mx-auto bg-dark" alt="${t("photo.face")}"/>` : `<div class="d-block border rounded-circle mx-auto" style="width:32px; height:32px"></div>`}
<a href="${nameHref}" style="display: block; font-size: 9pt; text-decoration: none; line-height: 0.9em" class="CleverLink">${content}</a>
</div>
<div style="min-height: 0.5em; width: 100%; background-color: ${node?.sex === "1" ? "#8dd7fe" : "#e0b9fe"}; font-size: 8pt">
<a href="/person/${node?.id}" style="text-decoration: none" class="CleverLink">${t("chart.more")}</a>
</div>
</div>
</div>`;
			},
			borderColor: "",
			borderStyle: "",
			borderWidth: 0,
			borderRadius: "0",
			nodeBGColor: "#ffffff",
			nodeBGColorHover: "#eee",
			edgeColor: "#BCBCBC",
			edgeColorHover: "#BCBCBC",
			enableTooltip: false,
			tooltipId: "apextree-tooltip-container",
			tooltipTemplate: (content: string) => {
				return `<div style='display: flex; justify-content: center; align-items: center; text-align: center; height: 100%;'>${content}</div>`;
			},
			tooltipMaxWidth: 100,
			tooltipBorderColor: "#BCBCBC",
			tooltipBGColor: "#ffffff",
			fontSize: "10pt",
			highlightOnHover: false,
			// contentKey: props.id,
			containerClassName: "root",
			nodeStyle: "",
			nodeClassName: "",
			borderColorHover: "",
			enableExpandCollapse: false,
		} as TreeOptions;

		let svgTreeDiv = ref.current;
		if (!svgTreeDiv) {
			return;
		}
		svgTreeDiv.innerHTML = "";
		const tree = new ApexTree(svgTreeDiv, options);
		if (props.parentsData !== undefined || props.childrenData !== undefined) {
			graphRef.current = tree.renderBoth(
				props.parentsData ?? null,
				props.childrenData ?? null,
			);
		} else if (props.data) {
			graphRef.current = tree.render(props.data);
		}
		let listener = (e: Event) => {
			e.preventDefault();
			e.stopPropagation();
			let target = e.target as HTMLAnchorElement;
			let href = target.getAttribute("href");
			if (!href) {
				return;
			}
			// @ts-ignore
			window.nextRouter.push(href);
		};
		[...document.querySelectorAll("a.CleverLink")].map((aHref) => {
			aHref.addEventListener("click", listener);
		});
		// Clicking anywhere else on a node card recenters the chart on that person (updates ?person= in URL).
		let cardListener = (e: Event) => {
			const target = e.target as HTMLElement;
			if (target.closest("a")) {
				return;
			}
			const id = (e.currentTarget as HTMLElement).dataset.personId;
			if (!id) {
				return;
			}
			// @ts-ignore
			window.nextRouter.push(
				props.linkMode === "person" ? `/person/${id}` : `?person=${id}`,
			);
		};
		[...document.querySelectorAll<HTMLElement>(".person-card")].forEach(
			(el) => {
				el.addEventListener("click", cardListener);
			},
		);
		return () => {
			[...document.querySelectorAll("a.CleverLink")].map((aHref) => {
				aHref.removeEventListener("click", listener);
			});
			[...document.querySelectorAll<HTMLElement>(".person-card")].forEach(
				(el) => {
					el.removeEventListener("click", cardListener);
				},
			);
		};
	}, []);

	return (
		<div
			className="user-select-none"
			style={{ position: "relative", maxWidth: "100%" }}
		>
			<div
				className="position-absolute top-0 end-0 d-flex flex-column gap-1 p-2"
				style={{ zIndex: 5 }}
			>
				<button
					type="button"
					className="btn btn-light border btn-sm px-2"
					aria-label={t("chart.zoomIn")}
					onClick={() => zoomBy(1.3)}
				>
					+
				</button>
				<button
					type="button"
					className="btn btn-light border btn-sm px-2"
					aria-label={t("chart.zoomOut")}
					onClick={() => zoomBy(1 / 1.3)}
				>
					−
				</button>
			</div>
			<div
				id={`svg-tree-${props.id}`}
				ref={ref}
				style={{ maxWidth: "100%" }}
			></div>
		</div>
	);
}
