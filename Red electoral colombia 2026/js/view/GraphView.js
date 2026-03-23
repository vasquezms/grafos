export class GraphView {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.network = null;
    this.visNodes = null;
    this.visEdges = null;
    this.originalColors = new Map();
  }

  static COLORS = {
    candidato: '#e94560',
    departamento: '#0f3460',
    franja_demografica: '#64ffda',
    medio: '#f5a623',
    highlight: '#ffff00',
    pathEdge: '#e94560'
  };

  static SHAPES = {
    candidato: 'star',
    departamento: 'dot',
    franja_demografica: 'diamond',
    medio: 'triangle'
  };

  render(graphModel) {
    const nodes = [];
    const edges = [];

    for (const [id, node] of graphModel.nodes) {
      const color = GraphView.COLORS[node.tipo] || '#888';
      const size = node.tipo === 'candidato' ? 30 : node.tipo === 'medio' ? 22 : 15;
      nodes.push({
        id,
        label: node.nombre,
        color: { background: color, border: color, highlight: { background: '#ffff00', border: '#ffff00' } },
        shape: GraphView.SHAPES[node.tipo] || 'dot',
        size,
        font: { color: '#ccd6f6', size: node.tipo === 'candidato' ? 14 : 10 },
        title: `${node.nombre} (${node.tipo})\n${node.atributo_1_label}: ${node.atributo_1}\n${node.atributo_2_label}: ${node.atributo_2}`
      });
      this.originalColors.set(id, color);
    }

    for (const e of graphModel.edges) {
      edges.push({
        id: e.id,
        from: e.origen,
        to: e.destino,
        value: e.peso,
        color: { color: 'rgba(255,255,255,0.08)', highlight: '#e94560' },
        title: e.nota,
        arrows: 'to',
        smooth: { type: 'continuous' }
      });
    }

    this.visNodes = new vis.DataSet(nodes);
    this.visEdges = new vis.DataSet(edges);

    this.network = new vis.Network(this.container, {
      nodes: this.visNodes,
      edges: this.visEdges
    }, {
      physics: {
        solver: 'forceAtlas2Based',
        forceAtlas2Based: { gravitationalConstant: -80, centralGravity: 0.015, springLength: 150 },
        stabilization: { iterations: 200 }
      },
      interaction: { hover: true, tooltipDelay: 100 },
      edges: { scaling: { min: 0.5, max: 3 } }
    });

    this._renderLegend();
  }

  _renderLegend() {
    const legend = document.getElementById('graph-legend');
    legend.innerHTML = Object.entries(GraphView.COLORS)
      .filter(([k]) => k !== 'highlight' && k !== 'pathEdge')
      .map(([tipo, color]) => `
        <div class="legend-item">
          <span class="legend-dot" style="background:${color}"></span>
          <span>${tipo.replace('_', ' ')}</span>
        </div>
      `).join('');
  }

  highlightPath(path, edgeIds) {
    this.resetHighlight();

    // Highlight nodos del camino
    const updates = path.map((id, i) => ({
      id,
      color: {
        background: i === 0 || i === path.length - 1 ? '#64ffda' : '#ffff00',
        border: '#ffffff'
      },
      size: 35,
      font: { color: '#ffffff', size: 16, bold: true }
    }));
    this.visNodes.update(updates);

    // Highlight aristas del camino
    if (edgeIds?.length) {
      this.visEdges.update(edgeIds.map(id => ({
        id,
        color: { color: '#e94560' },
        width: 4
      })));
    }

    this.network.fit({ nodes: path, animation: true });
  }

  highlightTree(treeEdges, sourceId) {
    this.resetHighlight();
    const nodesInTree = new Set([sourceId]);
    const edgeUpdates = [];

    for (const { from, to } of treeEdges) {
      nodesInTree.add(from);
      nodesInTree.add(to);
      // Buscar arista en visEdges
      const matching = this.visEdges.get({
        filter: e => (e.from === from && e.to === to) || (e.from === to && e.to === from)
      });
      for (const e of matching) {
        edgeUpdates.push({ id: e.id, color: { color: '#64ffda' }, width: 3 });
      }
    }

    const nodeUpdates = [...nodesInTree].map(id => ({
      id,
      color: { background: id === sourceId ? '#f5a623' : '#64ffda', border: '#ffffff' },
      size: id === sourceId ? 40 : 25
    }));
    this.visNodes.update(nodeUpdates);
    this.visEdges.update(edgeUpdates);
    this.network.fit({ nodes: [...nodesInTree], animation: true });
  }

  resetHighlight() {
    const resets = [];
    for (const [id, color] of this.originalColors) {
      const node = this.visNodes.get(id);
      if (!node) continue;
      const tipo = id.startsWith('CAN') ? 'candidato' : id.startsWith('DEP') ? 'departamento' : id.startsWith('FRA') ? 'franja_demografica' : 'medio';
      resets.push({
        id,
        color: { background: color, border: color },
        size: tipo === 'candidato' ? 30 : tipo === 'medio' ? 22 : 15,
        font: { color: '#ccd6f6', size: tipo === 'candidato' ? 14 : 10, bold: false }
      });
    }
    this.visNodes.update(resets);

    const edgeResets = this.visEdges.getIds().map(id => ({
      id,
      color: { color: 'rgba(255,255,255,0.08)' },
      width: undefined
    }));
    this.visEdges.update(edgeResets);
  }
}
