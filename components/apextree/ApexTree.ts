import { Node, Graph, Toolbar } from './models';
import { DefaultOptions, TreeOptions } from './settings/Options';

export class ApexTree {
  public element: HTMLElement;
  public options: TreeOptions;
  public graph: Graph;

  constructor(element: HTMLElement, options: TreeOptions) {
    this.element = element;
    this.options = { ...DefaultOptions, ...options };
    const treeWrapper = document.createElement('div');
    treeWrapper.id = 'apexTreeWrapper';
    treeWrapper.style.position = 'relative';
    this.graph = new Graph(treeWrapper, this.options);
    this.element.append(treeWrapper);
  }

  public render(data: Node) {
    if (!this.element) {
      throw new Error('Element not found');
    }
    this.graph.construct(data);
    this.graph.render();
    if (this.options.enableToolbar) {
      const toolbar = new Toolbar(
        document.getElementById('apexTreeWrapper'),
        this.graph,
      );
      toolbar.render();
    }
    return this.graph;
  }

  /** Render one combined chart: parents grow up, children grow down, shared focal root in the middle. */
  public renderBoth(parentsData: Node | null, childrenData: Node | null) {
    if (!this.element) {
      throw new Error('Element not found');
    }
    if (!parentsData && !childrenData) {
      return this.graph;
    }
    this.graph.constructBoth(parentsData, childrenData);
    this.graph.renderBoth();
    if (this.options.enableToolbar) {
      const toolbar = new Toolbar(
        document.getElementById('apexTreeWrapper'),
        this.graph,
      );
      toolbar.render();
    }
    return this.graph;
  }
}
