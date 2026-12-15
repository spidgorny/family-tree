"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import FamilyTree from "@balkangraph/familytree.js";

export interface WholeTreeNode {
	id: string;
	pids?: string[];
	fid?: string;
	mid?: string;
	name: string;
	gender: "male" | "female";
	img?: string;
}

/**
 * Whole-family chart (all people, couples + parents + children) rendered
 * by Balkan FamilyTree.js. Clicking a node opens that person's page.
 */
export function WholeTreeChart(props: {
	nodes: WholeTreeNode[];
	centerId?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const router = useRouter();
	const { nodes, centerId } = props;

	useEffect(() => {
		const element = ref.current;
		if (!element || nodes.length === 0) return;
		element.innerHTML = "";
		const family = new FamilyTree(element, {
			nodes,
			nodeBinding: {
				field_0: "name",
				img_0: "img",
			},
			searchFields: ["name"],
			toolbar: {
				layout: true,
				zoom: true,
				fit: true,
				expandAll: true,
				fullScreen: true,
			},
			...(centerId ? { keyNavigation: { focusId: centerId } } : {}),
		});
		family.on("click", (_sender, nodeId) => {
			const raw = nodeId as unknown;
			const id =
				typeof raw === "object" && raw !== null
					? (raw as { id?: string }).id
					: (raw as string | undefined);
			if (id) {
				router.push(`/person/${id}`);
			}
			return false;
		});
		if (centerId) {
			// Expand all branches shortly after first render, then fit
			// the whole tree into view. Guarded to run once: expanding
			// re-fires "ready". (expand() corrupted the viewBox with NaN
			// values in testing; maximize() is the library's own
			// expand-all path used by its toolbar button.)
			let expanded = false;
			family.on("ready", () => {
				if (expanded) return;
				expanded = true;
				window.setTimeout(() => {
					try {
						// Two passes: the first unfolds the main family,
						// the second reaches branches revealed by it.
						family.maximize(undefined, true, true, () => {
							family.maximize(undefined, true, true, () => {
								try {
									family.fit();
								} catch {
									// ignore fit failures; chart remains usable
								}
							});
						});
					} catch (e) {
						console.error("Failed to expand whole tree", e);
					}
				}, 600);
			});
		}
		return () => {
			element.replaceChildren();
		};
	}, [nodes, centerId, router]);

	return (
		<div
			ref={ref}
			style={{ width: "100%", height: "calc(100vh - 240px)", minHeight: 480 }}
		/>
	);
}
