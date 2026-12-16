"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { WholeTreeLayout } from "../lib/common/whole-tree-layout";
import { useTranslation } from "../lib/i18n-client";

interface View {
	x: number;
	y: number;
	k: number;
}

const MIN_SCALE = 0.05;
const MAX_SCALE = 3;

/**
 * Whole family graph: every person laid out in generational rows
 * (see layoutWholeTree). Initial view fits the entire tree; drag to pan,
 * wheel/pinch to zoom (gently, proportional to delta), click a person
 * to open their page.
 */
export function WholeTreeGraph(props: {
	layout: WholeTreeLayout;
	focusPersonId?: string;
}) {
	const { layout, focusPersonId } = props;
	const { t } = useTranslation();
	const containerRef = useRef<HTMLDivElement>(null);
	const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
	const viewRef = useRef(view);
	useEffect(() => {
		viewRef.current = view;
	}, [view]);
	const dragRef = useRef<{
		startX: number;
		startY: number;
		viewX: number;
		viewY: number;
		moved: boolean;
	} | null>(null);
	const interactedRef = useRef(false);

	const fit = (focusId?: string) => {
		const el = containerRef.current;
		if (!el || layout.width === 0) return;
		const w = el.clientWidth;
		const h = el.clientHeight;
		const pad = 24;
		const fitK = Math.min(
			(w - pad * 2) / layout.width,
			(h - pad * 2) / layout.height,
		);
		if (focusId) {
			const unit = layout.units.find((u) =>
				u.personIds.includes(focusId),
			);
			if (unit) {
				const k = Math.min(MAX_SCALE, Math.max(fitK * 2.5, 0.9));
				setView({
					k,
					x: w / 2 - (unit.x + unit.width / 2) * k,
					y: h / 2 - (unit.y + unit.height / 2) * k,
				});
				return;
			}
		}
		setView({
			k: fitK,
			x: (w - layout.width * fitK) / 2,
			y: (h - layout.height * fitK) / 2,
		});
	};

	// Fit the whole tree on first mount (and on resize until the user
	// starts interacting).
	useEffect(() => {
		fit();
		const onResize = () => {
			if (!interactedRef.current) fit();
		};
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Gentle wheel zoom around the cursor (proportional to deltaY).
	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;
		const onWheel = (e: WheelEvent) => {
			e.preventDefault();
			interactedRef.current = true;
			const rect = el.getBoundingClientRect();
			const mx = e.clientX - rect.left;
			const my = e.clientY - rect.top;
			const kFactor = e.deltaMode === 1 ? 0.026 : 0.0008;
			const scale = Math.min(
				1.18,
				Math.max(0.85, Math.exp(-e.deltaY * kFactor)),
			);
			setView((v) => {
				const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.k * scale));
				const wx = (mx - v.x) / v.k;
				const wy = (my - v.y) / v.k;
				return { k, x: mx - wx * k, y: my - wy * k };
			});
		};
		el.addEventListener("wheel", onWheel, { passive: false });
		return () => el.removeEventListener("wheel", onWheel);
	}, []);

	const zoomBy = (factor: number) => {
		interactedRef.current = true;
		const el = containerRef.current;
		if (!el) return;
		const mx = el.clientWidth / 2;
		const my = el.clientHeight / 2;
		setView((v) => {
			const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.k * factor));
			const wx = (mx - v.x) / v.k;
			const wy = (my - v.y) / v.k;
			return { k, x: mx - wx * k, y: my - wy * k };
		});
	};

	return (
		<div
			ref={containerRef}
			className="position-relative overflow-hidden bg-light user-select-none"
			style={{
				width: "100%",
				height: "calc(100vh - 240px)",
				minHeight: 480,
				touchAction: "none",
				cursor: "grab",
			}}
			onPointerDown={(e) => {
				if ((e.target as HTMLElement).closest("a,button")) return;
				interactedRef.current = true;
				dragRef.current = {
					startX: e.clientX,
					startY: e.clientY,
					viewX: viewRef.current.x,
					viewY: viewRef.current.y,
					moved: false,
				};
				(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			}}
			onPointerMove={(e) => {
				const drag = dragRef.current;
				if (!drag) return;
				const dx = e.clientX - drag.startX;
				const dy = e.clientY - drag.startY;
				if (Math.hypot(dx, dy) > 4) drag.moved = true;
				setView((v) => ({ ...v, x: drag.viewX + dx, y: drag.viewY + dy }));
			}}
			onPointerUp={() => {
				dragRef.current = null;
			}}
			onClickCapture={(e) => {
				// Suppress link navigation right after a pan drag.
				if (dragRef.current?.moved) {
					e.preventDefault();
					e.stopPropagation();
				}
			}}
		>
			<div className="position-absolute top-0 end-0 d-flex gap-1 p-2" style={{ zIndex: 6 }}>
				<button
					type="button"
					className="btn btn-light border btn-sm"
					onClick={() => {
						interactedRef.current = false;
						fit();
					}}
				>
					{t("tree.fitAll")}
				</button>
				{focusPersonId && (
					<button
						type="button"
						className="btn btn-light border btn-sm"
						onClick={() => fit(focusPersonId)}
					>
						{t("tree.centerOnMe")}
					</button>
				)}
				<button
					type="button"
					className="btn btn-light border btn-sm px-2"
					aria-label={t("chart.zoomIn")}
					onClick={() => zoomBy(1.25)}
				>
					+
				</button>
				<button
					type="button"
					className="btn btn-light border btn-sm px-2"
					aria-label={t("chart.zoomOut")}
					onClick={() => zoomBy(1 / 1.25)}
				>
					−
				</button>
			</div>

			<div
				className="position-absolute top-0 start-0"
				style={{
					width: layout.width,
					height: layout.height,
					transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
					transformOrigin: "0 0",
				}}
			>
				<svg
					width={layout.width}
					height={layout.height}
					className="position-absolute top-0 start-0"
					style={{ overflow: "visible" }}
				>
					{layout.edges.map((e, i) => {
						const from = layout.units.find((u) => u.id === e.from)!;
						const to = layout.units.find((u) => u.id === e.to)!;
						const x1 = from.x + from.width / 2;
						const y1 = from.y + from.height;
						const x2 = to.x + to.width / 2;
						const y2 = to.y;
						const dy = Math.max(20, (y2 - y1) / 2);
						return (
							<path
								key={i}
								d={`M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`}
								fill="none"
								stroke="#adb5bd"
								strokeWidth={2 / view.k}
							/>
						);
					})}
				</svg>

				{layout.units.map((unit) => {
					const isFocus = focusPersonId
						? unit.personIds.includes(focusPersonId)
						: false;
					return (
						<div
							key={unit.id}
							className="card position-absolute text-center overflow-hidden"
							style={{
								left: unit.x,
								top: unit.y,
								width: unit.width,
								height: unit.height,
								borderColor: isFocus ? "#39ff14" : undefined,
								borderWidth: isFocus ? 3 : undefined,
								boxShadow: isFocus
									? "0 0 10px #39ff14, 0 0 22px rgba(57,255,20,.55)"
									: undefined,
								backgroundColor: isFocus ? "#c1f7c1" : undefined,
							}}
						>
							<div className="d-flex h-100">
								{unit.persons.map((p, i) => (
									<div
										key={p.id}
										className={`flex-fill d-flex flex-column${
											i > 0 ? " border-start" : ""
										}`}
									>
										<Link
											href={`/person/${p.id}`}
											className="flex-grow-1 d-flex flex-column align-items-center justify-content-center text-decoration-none pt-1 px-1"
										>
											{/* eslint-disable-next-line @next/next/no-img-element -- photos come from auth-gated routes; object-fit avoids aspect distortion */}
											<img
												src={p.img}
												alt={p.fullname}
												width={40}
												height={40}
												className="rounded-circle border"
												style={{ objectFit: "cover" }}
											/>
											<span
												className="text-body"
												style={{
													fontSize: 10,
													lineHeight: 1.15,
													display: "-webkit-box",
													WebkitLineClamp: 2,
													WebkitBoxOrient: "vertical",
													overflow: "hidden",
												}}
											>
												{p.fullname}
											</span>
										</Link>
										<div
											style={{
												backgroundColor:
													p.sex === "0" || p.sex === "F"
														? "#e0b9fe"
														: "#8dd7fe",
											}}
										>
											<Link
												href={`/person/${p.id}`}
												style={{ fontSize: 9 }}
												className="text-decoration-none"
											>
												› more
											</Link>
										</div>
									</div>
								))}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
