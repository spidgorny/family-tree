import { G, Path } from "@svgdotjs/svg.js";
import { flextree, FlextreeNode } from "d3-flextree";
import { ExpandCollapseButtonSize, getEdge } from "../utils";
import {
	generateStyles,
	getTooltip,
	getTooltipStyles,
	highlightToPath,
	updateTooltip,
} from "../utils";
import { Paper } from "../models/Paper";
import {
	curvedEdgesVertical,
	DirectionConfig,
} from "../settings/DirectionConfig";
import {
	FontOptions,
	NodeOptions,
	TooltipOptions,
	TreeDirection,
	TreeOptions,
} from "../settings/Options";
import addSvg from "../icons/add-circle.svg";
import minusSvg from "../icons/minus-circle.svg";

export interface GraphPoint {
	readonly x: number;
	readonly y: number;
}

export interface Node {
	readonly id: string;
	readonly name: string;
	readonly children: Array<Node>;
	readonly expanded: boolean;
	readonly options?: NodeOptions & TooltipOptions & FontOptions;
	readonly email?: string;
}

export interface TreeNode<N> extends FlextreeNode<N> {
	hiddenChildren: Array<TreeNode<N>> | undefined;
	edge?: Path;
	readonly data: any;
	readonly parent: this | null;
	readonly nodes: this[];
	children?: this[];
	descendants: () => this[];
}

export class Graph extends Paper {
	public options: TreeOptions;
	public rootNode: TreeNode<Node>;
	/** Bidirectional ("both") layout roots: parents grow up, children grow down. */
	public parentsRootNode?: TreeNode<Node>;
	public childrenRootNode?: TreeNode<Node>;
	public element: HTMLElement;
	constructor(element: HTMLElement, options: TreeOptions) {
		super(element, options.width, options.height, options.canvasStyle);
		this.element = element;
		this.options = options;
	}

	public construct(data: Node): void {
		const { nodeWidth, nodeHeight, siblingSpacing, childrenSpacing } =
			this.options;
		const flexLayout = flextree({
			nodeSize: () => {
				return DirectionConfig[this.options.direction].nodeFlexSize({
					nodeWidth,
					nodeHeight,
					siblingSpacing,
					childrenSpacing,
				});
			},
			spacing: 0,
		});
		const tree = flexLayout.hierarchy(data);
		this.rootNode = flexLayout(tree) as any;
	}

	private layoutTree(data: Node): TreeNode<Node> {
		const { nodeWidth, nodeHeight, siblingSpacing, childrenSpacing } =
			this.options;
		const flexLayout = flextree({
			nodeSize: () =>
				[
					nodeWidth + siblingSpacing,
					nodeHeight + childrenSpacing,
				] as [number, number],
			spacing: 0,
		});
		const tree = flexLayout.hierarchy(data);
		return flexLayout(tree) as any;
	}

	/**
	 * Bidirectional layout: `parentsData` renders upward from the shared
	 * root, `childrenData` renders downward. Both trees are normalized so
	 * the root node's box sits at (0, 0); parents get negative Y.
	 */
	public constructBoth(
		parentsData: Node | null,
		childrenData: Node | null,
	): void {
		this.parentsRootNode = parentsData
			? this.layoutTree(parentsData)
			: undefined;
		this.childrenRootNode = childrenData
			? this.layoutTree(childrenData)
			: undefined;
		this.rootNode = (this.parentsRootNode ??
			this.childrenRootNode) as TreeNode<Node>;
	}

	private upBox(node: TreeNode<Node>): { x: number; y: number } {
		const root = this.parentsRootNode!;
		return {
			x: node.left - root.left,
			y: root.bottom - node.bottom,
		};
	}

	private downBox(node: TreeNode<Node>): { x: number; y: number } {
		const root = this.childrenRootNode!;
		return {
			x: node.left - root.left,
			y: node.top - root.top,
		};
	}

	private combinedEdge(
		node: TreeNode<Node>,
		boxOf: (n: TreeNode<Node>) => { x: number; y: number },
		direction: "up" | "down",
	): string | null {
		if (!node.parent) return null;
		const { nodeWidth, nodeHeight } = this.options;
		const nodeBox = boxOf(node);
		const parentBox = boxOf(node.parent);
		const upper = direction === "down" ? parentBox : nodeBox;
		const lower = direction === "down" ? nodeBox : parentBox;
		const target = {
			x: upper.x + nodeWidth / 2,
			y: upper.y + nodeHeight,
		};
		const source = { x: lower.x + nodeWidth / 2, y: lower.y };
		return curvedEdgesVertical(source, target, source, { sy: 0 });
	}

	public fitBothScreen(): void {
		const { nodeWidth, nodeHeight, siblingSpacing, childrenSpacing } =
			this.options;
		let minX = Infinity;
		let minY = Infinity;
		let maxX = -Infinity;
		let maxY = -Infinity;
		const visit = (
			root: TreeNode<Node> | undefined,
			boxOf: (n: TreeNode<Node>) => { x: number; y: number },
		) => {
			if (!root) return;
			root.nodes.forEach((node) => {
				const box = boxOf(node);
				minX = Math.min(minX, box.x);
				minY = Math.min(minY, box.y);
				maxX = Math.max(maxX, box.x + nodeWidth);
				maxY = Math.max(maxY, box.y + nodeHeight);
			});
		};
		visit(this.parentsRootNode, (n) => this.upBox(n));
		visit(this.childrenRootNode, (n) => this.downBox(n));
		if (!isFinite(minX)) return;
		const padX = siblingSpacing / 2;
		const padY = childrenSpacing / 2;
		this.updateViewBox(
			minX - padX,
			minY - padY,
			maxX - minX + padX * 2,
			maxY - minY + padY * 2,
		);
	}

	public renderBoth(): void {
		this.clear();
		const {
			containerClassName,
			enableTooltip,
			tooltipId,
			fontSize,
			fontWeight,
			fontFamily,
			fontColor,
		} = this.options;
		const globalStyle = generateStyles({
			fontSize,
			fontWeight,
			fontFamily,
			fontColor,
		});
		const mainGroup = Paper.drawGroup(0, 0, containerClassName);
		mainGroup.attr("style", globalStyle);
		mainGroup.id(containerClassName);

		const drawEdges = (
			root: TreeNode<Node> | undefined,
			boxOf: (n: TreeNode<Node>) => { x: number; y: number },
			direction: "up" | "down",
		) => {
			if (!root) return;
			root.nodes.forEach((node) => {
				const edge = this.combinedEdge(node, boxOf, direction);
				if (!edge) return;
				const path = Paper.drawPath(edge, {
					id: `${node.data.id}-${node.parent?.data.id}`,
				});
				node.edge = path;
				mainGroup.add(path);
			});
		};
		const drawNodes = (
			root: TreeNode<Node> | undefined,
			boxOf: (n: TreeNode<Node>) => { x: number; y: number },
			skipRoot: boolean,
		) => {
			if (!root) return;
			root.nodes.forEach((node) => {
				if (skipRoot && node === root) return;
				this.renderNode(node, mainGroup, boxOf(node));
			});
		};

		drawEdges(this.parentsRootNode, (n) => this.upBox(n), "up");
		drawEdges(this.childrenRootNode, (n) => this.downBox(n), "down");
		drawNodes(this.parentsRootNode, (n) => this.upBox(n), false);
		// Skip the duplicated focal node from the children tree.
		drawNodes(
			this.childrenRootNode,
			(n) => this.downBox(n),
			!!this.parentsRootNode,
		);

		this.add(mainGroup);
		this.fitBothScreen();
		this.enablePanZoom();

		if (enableTooltip) {
			const tooltipElement = getTooltip(tooltipId);
			const body = document.body || document.getElementsByTagName("body")[0];
			body.append(tooltipElement);
		}
	}

	public renderNode(
		node: TreeNode<Node>,
		mainGroup: G,
		pos?: { x: number; y: number },
	) {
		const options = this.options;
		const {
			nodeWidth,
			nodeHeight,
			nodeTemplate,
			highlightOnHover,
			borderRadius,
			enableTooltip,
			tooltipTemplate,
			enableExpandCollapse,
		} = options;
		const {
			tooltipId,
			tooltipMaxWidth,
			tooltipBGColor,
			tooltipBorderColor,
			fontSize,
			fontWeight,
			fontFamily,
			fontColor,
			borderWidth,
			borderStyle,
			borderColor,
			nodeBGColor,
			nodeStyle,
			nodeClassName,
		} = { ...options, ...node.data.options } as TreeOptions;
		const { x, y } = pos ?? DirectionConfig[options.direction].swap(node);

		const graphInstance = this;

		const group = Paper.drawGroup(x, y, node.data.id, node.parent?.data.id);
		// console.log("contentKey", node.data.id, "=>", options.contentKey);
		const nodeContent = nodeTemplate(
			node.data[options.contentKey as keyof Node],
			node.data,
		);
		const object = Paper.drawTemplate(nodeContent, { nodeWidth, nodeHeight });
		const groupStyle = generateStyles({
			fontSize,
			fontWeight,
			fontFamily,
			fontColor,
		});
		const borderStyles = generateStyles({
			borderColor,
			borderStyle,
			borderWidth: `${borderWidth}px`,
			borderRadius,
			backgroundColor: nodeBGColor,
		});
		object.attr("style", borderStyles.concat(nodeStyle));
		object.attr("class", nodeClassName);
		group.attr("style", groupStyle);
		group.add(object);
		const nodes = this.rootNode.nodes;

		if (highlightOnHover) {
			group.on("mouseover", function () {
				const self = this.node.dataset.self;
				const selfNode = nodes.find((n) => n.data.id === self);
				selfNode && highlightToPath(nodes, selfNode, true, options);
			});
			group.on("mouseout", function () {
				const self = this.node.dataset.self;
				const selfNode = nodes.find((n) => n.data.id === self);
				selfNode && highlightToPath(nodes, selfNode, false, options);
			});
		}

		if (enableTooltip) {
			const tooltipContent = tooltipTemplate
				? tooltipTemplate(node.data[this.options.contentKey as keyof Node])
				: nodeContent;
			group.on("mousemove", function (e: MouseEvent) {
				const styles = getTooltipStyles(
					e.pageX,
					e.pageY,
					tooltipMaxWidth,
					tooltipBorderColor,
					tooltipBGColor,
					!tooltipTemplate,
				);
				updateTooltip(tooltipId, styles.join(" "), tooltipContent);
			});
			group.on("mouseout", function (e: MouseEvent) {
				if ((e.relatedTarget as HTMLElement).tagName === "svg") {
					updateTooltip(tooltipId);
				}
			});
		}
		mainGroup.add(group);

		if (!node.children && !node.hiddenChildren) {
			return;
		}

		if (enableExpandCollapse) {
			//add expand/collapse buttons
			const expandButtonRadius = ExpandCollapseButtonSize / 2;
			const buttonGroup = Paper.drawGroup(
				x + nodeWidth / 2 - expandButtonRadius,
				y + nodeHeight - expandButtonRadius,
				node.data.id,
			);
			const buttonClickArea = Paper.drawCircle({
				cx: expandButtonRadius,
				cy: expandButtonRadius,
				r: expandButtonRadius,
				style: "fill: #FFF; cursor: pointer;",
			});
			buttonGroup.data("expanded", false);
			buttonGroup.add(buttonClickArea);
			if (node.hiddenChildren) {
				buttonGroup.add(addSvg as any);
			} else {
				buttonGroup.add(minusSvg as any);
			}
			buttonGroup.on("click", function () {
				if (node.hiddenChildren) {
					graphInstance.expand(this.node.dataset.self);
				} else {
					graphInstance.collapse(this.node.dataset.self);
				}
			});
			mainGroup.add(buttonGroup);
		}
	}

	public renderEdge(node: TreeNode<Node>, group: G) {
		const { nodeWidth, nodeHeight } = this.options;
		const edge = getEdge(node, nodeWidth, nodeHeight, this.options.direction);
		if (!edge) return;
		const path = Paper.drawPath(edge, {
			id: `${node.data.id}-${node.parent?.data.id}`,
		});
		node.edge = path;
		group.add(path);
	}

	public collapse(nodeId: string) {
		const nodes = this.rootNode.descendants();
		const node = nodes.find((n: TreeNode<Node>) => n.data.id === nodeId);
		if (node?.children) {
			node.hiddenChildren = node.children;
			node.hiddenChildren.forEach((child: any) => this.collapse(child));
			node.children = undefined;
			this.render({ keepOldPosition: true });
		}
	}

	public expand(nodeId: string) {
		const nodes = this.rootNode.descendants();
		const node = nodes.find((n: any) => n.data.id === nodeId);
		if (node?.hiddenChildren) {
			node.children = node.hiddenChildren;
			node.children.forEach((child: any) => this.expand(child));
			node.hiddenChildren = undefined;
			this.render({ keepOldPosition: true });
		}
	}

	public changeLayout(direction: TreeDirection = "top") {
		this.options = { ...this.options, direction };
		this.render({ keepOldPosition: false });
	}

	/** Let users pan/zoom instead of only fit-to-screen (re-calling replaces listeners). */
	public enablePanZoom(): void {
		(this.canvas as any).panZoom({
			zoomFactor: 0.2,
			zoomMin: 0.05,
			zoomMax: 5,
		});
	}

	public fitScreen() {
		const { childrenSpacing, siblingSpacing } = this.options;
		const { viewBoxDimensions } = DirectionConfig[this.options.direction];
		const {
			x,
			y,
			width: vWidth,
			height: vHeight,
		} = viewBoxDimensions({
			rootNode: this.rootNode,
			childrenSpacing,
			siblingSpacing,
		});
		this.updateViewBox(x, y, vWidth, vHeight);
	}

	public render({ keepOldPosition = false } = {}): void {
		const oldViewbox = this.canvas.viewbox();
		this.clear();
		const {
			containerClassName,
			enableTooltip,
			tooltipId,
			fontSize,
			fontWeight,
			fontFamily,
			fontColor,
		} = this.options;
		const globalStyle = generateStyles({
			fontSize,
			fontWeight,
			fontFamily,
			fontColor,
		});
		const mainGroup = Paper.drawGroup(0, 0, containerClassName);
		mainGroup.attr("style", globalStyle);
		mainGroup.id(containerClassName);

		const nodes = this.rootNode.nodes;
		nodes.forEach((node: any) => {
			this.renderEdge(node, mainGroup);
		});
		nodes.forEach((node: any) => {
			this.renderNode(node, mainGroup);
		});
		this.add(mainGroup);
		this.fitScreen();

		if (keepOldPosition) {
			this.updateViewBox(
				oldViewbox.x,
				oldViewbox.y,
				oldViewbox.width,
				oldViewbox.height,
			);
		}
		this.enablePanZoom();

		if (enableTooltip) {
			const tooltipElement = getTooltip(tooltipId);
			const body = document.body || document.getElementsByTagName("body")[0];
			body.append(tooltipElement);
		}
	}
}
