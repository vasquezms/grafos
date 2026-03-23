import { GraphModel } from '../model/GraphModel.js';
import { Algorithms } from '../model/Algorithms.js';
import { GraphView } from '../view/GraphView.js';
import { UIView } from '../view/UIView.js';

export class AppController {
  constructor() {
    this.model = new GraphModel();
    this.graphView = new GraphView('network');
    this.bcCache = null;
  }

  async init() {
    await this.model.load();
    this.graphView.render(this.model);
    UIView.populateSelectors(this.model);
    UIView.setupTabs();
    UIView.renderGraphInfo(this.model);
    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById('btn-find-path').addEventListener('click', () => this._onFindPath());
    document.getElementById('btn-compare').addEventListener('click', () => this._onCompare());
    document.getElementById('btn-tree').addEventListener('click', () => this._onTree());
    document.getElementById('btn-resilience').addEventListener('click', () => this._onResilience());
    document.getElementById('btn-reset-resilience').addEventListener('click', () => this._onResetResilience());

    document.querySelectorAll('.btn-close-results').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.target).classList.add('hidden');
        this.graphView.resetHighlight();
      });
    });
  }

  _getBetweenness(costType) {
    if (!this.bcCache) {
      this.bcCache = Algorithms.betweennessCentrality(this.model, costType);
    }
    return this.bcCache;
  }

  _onFindPath() {
    const origin = document.getElementById('sel-origin').value;
    const dest = document.getElementById('sel-dest').value;
    const costType = document.getElementById('sel-cost').value;

    const result = Algorithms.dijkstra(this.model, origin, dest, costType);
    UIView.show('path-results');
    UIView.renderPathResult(result, this.model, 'path-detail');

    const bc = this._getBetweenness(costType);
    UIView.renderIntermediaries(result, this.model, 'path-intermediaries', bc);

    if (result) {
      const edgeIds = this._findEdgeIds(result.path);
      this.graphView.highlightPath(result.path, edgeIds);
    }
  }

  _onCompare() {
    const origin = document.getElementById('cmp-origin').value;
    const dest = document.getElementById('cmp-dest').value;

    const res1 = Algorithms.dijkstra(this.model, origin, dest, 'resistance');
    const res2 = Algorithms.dijkstra(this.model, origin, dest, 'inverse');

    UIView.show('comparison-results');
    UIView.renderComparison(res1, res2, this.model);

    // Highlight el primer camino en el grafo
    if (res1) {
      const edgeIds = this._findEdgeIds(res1.path);
      this.graphView.highlightPath(res1.path, edgeIds);
    }
  }

  _onTree() {
    const source = document.getElementById('tree-medio').value;
    const { dist, prev } = Algorithms.dijkstraAll(this.model, source, 'resistance');

    const departments = [];
    const ampCount = new Map();
    const treeEdges = [];

    for (const node of this.model.getNodesByType('departamento')) {
      const cost = dist.get(node.id);
      if (cost === Infinity) continue;

      const path = Algorithms.reconstructPath(prev, node.id);
      const intermediaries = path.slice(1, -1);

      departments.push({ id: node.id, cost, intermediaries });

      for (const inter of intermediaries) {
        ampCount.set(inter, (ampCount.get(inter) || 0) + 1);
      }

      // Aristas del árbol
      for (let i = 0; i < path.length - 1; i++) {
        treeEdges.push({ from: path[i], to: path[i + 1] });
      }
    }

    const amplifiers = [...ampCount.entries()]
      .filter(([id]) => this.model.getNode(id)?.tipo === 'candidato')
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({ id, count }));

    const treeData = { source, departments, amplifiers };

    UIView.show('tree-results');
    UIView.renderTree(treeData, this.model);
    this.graphView.highlightTree(treeEdges, source);
  }

  _onResilience() {
    const steps = Algorithms.resilienceAnalysis(this.model, 'resistance', 8);
    UIView.show('resilience-results');
    UIView.renderResilience(steps, this.model);
    this.graphView.resetHighlight();
    document.getElementById('btn-reset-resilience').style.display = '';
  }

  _onResetResilience() {
    document.getElementById('resilience-results').classList.add('hidden');
    document.getElementById('resilience-detail').innerHTML = '';
    document.getElementById('btn-reset-resilience').style.display = 'none';
    this.graphView.resetHighlight();
  }

  _findEdgeIds(path) {
    const ids = [];
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i], to = path[i + 1];
      const edge = this.model.edges.find(e =>
        (e.origen === from && e.destino === to) || (e.origen === to && e.destino === from)
      );
      if (edge) ids.push(edge.id);
    }
    return ids;
  }
}
